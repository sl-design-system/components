import { faListCheck } from '@fortawesome/pro-regular-svg-icons';
import { faListCheck as fasListCheck } from '@fortawesome/pro-solid-svg-icons';
import { msg, str } from '@lit/localize';
import { announce } from '@sl-design-system/announcer';
import { Checkbox } from '@sl-design-system/checkbox';
import { type IconDefinition } from '@sl-design-system/icon';
import { wrappingInputRule } from 'prosemirror-inputrules';
import {
  type DOMOutputSpec,
  type NodeSpec,
  type NodeType,
  type Node as PMNode,
  type ResolvedPos
} from 'prosemirror-model';
import { liftListItem, sinkListItem, splitListItem } from 'prosemirror-schema-list';
import { type Command, Plugin } from 'prosemirror-state';
import { type EditorView, type NodeView } from 'prosemirror-view';
import { SLOT } from '../schema.js';
import { createListItem } from '../toolbar.js';
import { type EditorFeature } from './feature.js';

/** A checklist. Represented as `<ul data-type="task-list">`; it only holds task items. */
const taskList: NodeSpec = {
  content: 'taskItem+',
  group: 'block',
  parseDOM: [{ tag: 'ul[data-type="task-list"]', priority: 60 }],
  toDOM: (): DOMOutputSpec => ['ul', { 'data-type': 'task-list' }, SLOT]
};

/**
 * A checklist item with a `checked` state and a stable `id`. The id survives edits, so anything
 * keyed on it stays attached to the right item. Represented as `<li data-task="id"
 * data-checked="true|false">`.
 */
const taskItem: NodeSpec = {
  attrs: { checked: { default: false }, id: { default: null } },
  content: 'paragraph block*',
  defining: true,
  parseDOM: [
    {
      tag: 'li[data-task]',
      priority: 60,
      getAttrs: (dom: HTMLElement) => ({
        checked: dom.getAttribute('data-checked') === 'true',
        id: dom.getAttribute('data-task') || null
      })
    }
  ],
  toDOM: (node: PMNode): DOMOutputSpec => [
    'li',
    {
      'data-checked': String(node.attrs.checked),
      'data-task': (node.attrs.id as string | null) ?? ''
    },
    SLOT
  ]
};

let nextTaskId = 0;

/** Creates a unique id for a checklist item. */
const createTaskId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `task-${Date.now().toString(36)}-${nextTaskId++}`;

/**
 * Gives every checklist item a stable id and re-ids duplicates. Duplicates appear when Enter splits
 * an item or when an item is pasted; the first item keeps its id, so a ticked item keeps its tick.
 */
export const taskIdsPlugin = (taskItem: NodeType): Plugin =>
  new Plugin({
    appendTransaction(_transactions, _oldState, state) {
      const seen = new Set<string>(),
        tr = state.tr;

      state.doc.descendants((node, pos) => {
        if (node.type !== taskItem) {
          return;
        }

        let id = node.attrs.id as string | null;
        if (!id || seen.has(id)) {
          id = createTaskId();
          tr.setNodeAttribute(pos, 'id', id);
        }

        seen.add(id);
      });

      return tr.docChanged ? tr.setMeta('addToHistory', false) : null;
    }
  });

/** Ticks or unticks the checklist item at the given position. This is one undoable step. */
export const toggleTaskAt =
  (taskItem: NodeType, pos: number): Command =>
  (state, dispatch) => {
    const node = state.doc.nodeAt(pos);

    if (node?.type !== taskItem) {
      return false;
    }

    dispatch?.(state.tr.setNodeAttribute(pos, 'checked', !node.attrs.checked));

    return true;
  };

/** Ticks or unticks the checklist item the caret is in. */
export const toggleTaskAtCaret =
  (taskItem: NodeType): Command =>
  (state, dispatch) => {
    const { $from } = state.selection;

    for (let depth = $from.depth; depth > 0; depth--) {
      if ($from.node(depth).type === taskItem) {
        return toggleTaskAt(taskItem, $from.before(depth))(state, dispatch);
      }
    }

    return false;
  };

/** Keyboard shortcuts for checklists. Each one returns `false` outside a checklist item. */
export const buildChecklistKeymap = (
  taskItem: NodeType,
  onToggle?: (checked: boolean, text: string) => void
): Record<string, Command> => ({
  Enter: splitListItem(taskItem, { checked: false, id: null }),
  Tab: sinkListItem(taskItem),
  'Shift-Tab': liftListItem(taskItem),
  // The checkbox that changes doesn't have focus, so report the new state for screen readers.
  'Mod-Enter': (state, dispatch) =>
    toggleTaskAtCaret(taskItem)(
      state,
      dispatch &&
        (tr => {
          dispatch(tr);

          const item = findTaskItem(tr.doc.resolve(tr.selection.from), taskItem);
          if (item) {
            onToggle?.(!!item.attrs.checked, itemText(item));
          }
        })
    )
});

/** Returns the closest checklist item around a position. */
const findTaskItem = ($pos: ResolvedPos, taskItem: NodeType): PMNode | undefined => {
  for (let depth = $pos.depth; depth > 0; depth--) {
    if ($pos.node(depth).type === taskItem) {
      return $pos.node(depth);
    }
  }

  return undefined;
};

/** The text of an item's own first paragraph, without the text of nested items. */
const itemText = (node: PMNode): string => node.firstChild?.textContent.trim() ?? '';

/** Form events `sl-checkbox` emits that must not leave the editor. */
const CHECKBOX_EVENTS = [
  'sl-blur',
  'sl-change',
  'sl-focus',
  'sl-form-control',
  'sl-update-state',
  'sl-update-validity',
  'sl-validate'
];

export interface TaskItemViewOptions {
  /** Whether the checkboxes can be toggled. */
  canToggle(): boolean;
  /** Creates the checkbox, with the editor's own registry. */
  createCheckbox(): Checkbox;
  /** The checkbox's accessible name when its item has no text yet. */
  emptyLabel: string;
}

/**
 * Renders a checklist item with an `<sl-checkbox>`. The checkbox sits outside the editable content
 * in a non-editable wrapper, so the editor never treats it as text, and it is labelled by the
 * item's text rather than wrapping it: a checkbox toggles on any click inside it, which would make
 * the text impossible to edit.
 *
 * The checkbox's own form events stay inside the editor, so a surrounding `<sl-form>` only sees the
 * editor. After a pointer toggle the editor takes focus back, so the caret (and a phone's keyboard)
 * stay where they were; a keyboard toggle leaves focus on the checkbox.
 */
export class TaskItemView implements NodeView {
  /** The non-editable wrapper around the checkbox; also the 44 × 44 px tap area. */
  #boxWrapper: HTMLElement;

  /** Whether the current toggle started with a pointer. */
  #pointerToggle = false;

  box: Checkbox;

  contentDOM: HTMLElement;

  dom: HTMLLIElement;

  node: PMNode;

  constructor(
    node: PMNode,
    view: EditorView,
    getPos: () => number | undefined,
    readonly options: TaskItemViewOptions
  ) {
    this.node = node;

    this.dom = document.createElement('li');
    this.dom.className = 'task-item';

    this.#boxWrapper = document.createElement('span');
    this.#boxWrapper.contentEditable = 'false';
    this.#boxWrapper.className = 'task-box';
    this.#boxWrapper.addEventListener('pointerdown', () => (this.#pointerToggle = true));
    this.#boxWrapper.addEventListener('mousedown', event => event.preventDefault());

    // Clicks on the tap area around the checkbox toggle it too.
    this.#boxWrapper.addEventListener('click', event => {
      if (event.target === this.#boxWrapper && !this.box.disabled) {
        this.box.click();
      }
    });

    this.box = this.options.createCheckbox();
    this.box.addEventListener('sl-change', () => {
      const pos = getPos();

      if (pos !== undefined) {
        toggleTaskAt(this.node.type, pos)(view.state, view.dispatch);
      }

      if (this.#pointerToggle) {
        view.focus();
      }
      this.#pointerToggle = false;
    });
    CHECKBOX_EVENTS.forEach(type =>
      this.#boxWrapper.addEventListener(type, event => event.stopPropagation())
    );
    this.#boxWrapper.append(this.box);

    this.contentDOM = document.createElement('div');
    this.contentDOM.className = 'task-content';

    this.dom.append(this.#boxWrapper, this.contentDOM);
    this.#render();

    // The checkbox creates its input once it is connected
    void this.box.updateComplete.then(() => this.#syncTabIndex());
  }

  ignoreMutation(mutation: MutationRecord | { type: 'selection'; target: Node }): boolean {
    return mutation.type !== 'selection' && !this.contentDOM.contains(mutation.target);
  }

  stopEvent(event: Event): boolean {
    return event.target instanceof Node && this.#boxWrapper.contains(event.target);
  }

  update(node: PMNode): boolean {
    if (node.type !== this.node.type) {
      return false;
    }

    this.node = node;
    this.#render();

    return true;
  }

  #render(): void {
    const checked = !!this.node.attrs.checked;

    this.box.checked = checked;
    this.box.disabled = !this.options.canToggle();
    this.dom.dataset.checked = String(checked);

    // Name the checkbox after its item's own text, so it reads "Read chapter 4.2, checkbox, not
    // checked", without the text of any nested items.
    this.box.setAttribute('aria-label', itemText(this.node) || this.options.emptyLabel);

    this.#syncTabIndex();
  }

  /**
   * While editing, the checkboxes are not Tab stops: Tab indents items or leaves the editor, and
   * Ctrl/⌘+Enter ticks the item the caret is in. They can still be clicked or tapped.
   */
  #syncTabIndex(): void {
    const input = this.box.querySelector('input');

    if (input) {
      input.tabIndex = -1;
    }
  }
}

/** Tells screen reader users the new state of an item ticked with Ctrl/⌘+Enter. */
const announceToggle = (checked: boolean, text: string): void => {
  announce(
    checked
      ? msg(str`${text}, checked`, { id: 'sl.richTextEditor.taskChecked' })
      : msg(str`${text}, not checked`, { id: 'sl.richTextEditor.taskUnchecked' }),
    'polite'
  );
};

/** Lists with a checkbox per item. This feature is loaded on demand; see `loadFeatures()`. */
export const checklistFeature: EditorFeature = {
  name: 'checklist',
  icons: [faListCheck, fasListCheck] as IconDefinition[],
  nodes: { taskList, taskItem },
  scopedElements: { 'sl-checkbox': Checkbox },
  // `[] ` starts a checklist.
  inputRules: ({ schema }) => [wrappingInputRule(/^\s*\[ ?\]\s$/, schema.nodes.taskList)],
  keymap: ({ schema }) => buildChecklistKeymap(schema.nodes.taskItem, announceToggle),
  nodeViews: ({ createElement, isEditable }) => ({
    taskItem: (node, view, getPos) =>
      new TaskItemView(node, view, getPos, {
        canToggle: isEditable,
        createCheckbox: () => createElement('sl-checkbox'),
        emptyLabel: msg('Checklist item', { id: 'sl.richTextEditor.checklistItem' })
      })
  }),
  plugins: ({ schema }) => [taskIdsPlugin(schema.nodes.taskItem)],
  toolbarItems: ({ schema }) => [
    createListItem({
      id: 'checklist',
      icon: 'list-check',
      itemType: schema.nodes.taskItem,
      label: msg('Checklist', { id: 'sl.richTextEditor.checklist' }),
      listType: schema.nodes.taskList,
      schema
    })
  ]
};
