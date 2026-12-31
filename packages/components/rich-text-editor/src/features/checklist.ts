import { faListCheck } from '@fortawesome/pro-regular-svg-icons';
import { faListCheck as fasListCheck } from '@fortawesome/pro-solid-svg-icons';
import { msg, str } from '@lit/localize';
import { Checkbox } from '@sl-design-system/checkbox';
import { type IconDefinition } from '@sl-design-system/icon';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { wrappingInputRule } from 'prosemirror-inputrules';
import {
  type DOMOutputSpec,
  type NodeSpec,
  type NodeType,
  type Node as PMNode,
  type ResolvedPos
} from 'prosemirror-model';
import { liftListItem, sinkListItem, splitListItem } from 'prosemirror-schema-list';
import { type Command, Plugin, PluginKey } from 'prosemirror-state';
import { Decoration, DecorationSet, type EditorView, type NodeView } from 'prosemirror-view';
import { SET_HTML_META } from '../commands.js';
import { type RichTextEditor } from '../rich-text-editor.js';
import { SLOT } from '../schema.js';
import { createListItem } from '../toolbar.js';
import styles from './checklist.css' with { type: 'css' };
import { type EditorFeatureContext, defineFeature } from './feature.js';

/** Which items are ticked, by the id of the item (`data-task` in the value). */
export type ChecklistTicks = Record<string, boolean>;

/**
 * Loads and saves the ticks of a reader. These are separate from the ticks of the author, which are
 * part of the value.
 */
export interface ChecklistProgress {
  /**
   * Returns the ticks of the reader. An item that is not in here has the tick of the author. Return
   * nothing when the reader can't tick the items of this editor. The signal aborts when the answer
   * is no longer needed.
   */
  load(options: {
    editor: RichTextEditor;
    signal: AbortSignal;
  }): ChecklistTicks | null | undefined | Promise<ChecklistTicks | null | undefined>;
  /**
   * Saves one tick. This is called right away for each tick, so calls can overlap. When it fails,
   * the item goes back to the last state that was saved.
   */
  save(options: {
    checked: boolean;
    editor: RichTextEditor;
    /** The id of the item. */
    id: string;
    /** The text of the item. */
    text: string;
  }): unknown;
}

export interface ChecklistOptions {
  /** Lets readers tick the items while the editor is read-only. */
  progress?: ChecklistProgress;
}

interface ProgressState {
  decorations: DecorationSet;
  /** Changes when the value is set from code, since that can be another document. */
  document: symbol;
  /** The ticks of the reader. Without these, the reader can't tick anything. */
  ticks?: ReadonlyMap<string, boolean>;
}

type ProgressMeta = { ticks: ReadonlyMap<string, boolean> | undefined };

/** The ticks of one item that are being saved. */
interface PendingSave {
  /** The number of ticks so far. */
  count: number;
  /** The number of ticks that are not saved yet. */
  pending: number;
  /** The last state that was saved. */
  saved: boolean;
  /** Which tick that was. An earlier one can finish later. */
  savedBy: number;
}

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
      // Text that was not written in the editor can have items without an id.
      tag: 'li[data-task], ul[data-type="task-list"] > li',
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

/** Gives the items in HTML an id, so that they have the same one each time the HTML is read. */
const completeTaskIds = (content: DocumentFragment): void => {
  const seen = new Set<string>();

  content.querySelectorAll<HTMLElement>('ul[data-type="task-list"] > li').forEach(item => {
    if (!item.dataset.task || seen.has(item.dataset.task)) {
      item.dataset.task = createTaskId();
    }

    seen.add(item.dataset.task);
  });
};

/**
 * Gives every checklist item a stable id and re-ids duplicates. Duplicates appear when an item is
 * pasted; the item that was already there keeps its id, also when the copy comes before it. This
 * only happens while editing: for a reader the new ids would be different every time.
 */
export const taskIdsPlugin = (taskItem: NodeType, isEditable: () => boolean): Plugin =>
  new Plugin({
    appendTransaction(transactions, oldState, state) {
      if (!isEditable()) {
        return null;
      }

      const tr = state.tr,
        items = new Map<string, number[]>();

      state.doc.descendants((node, pos) => {
        if (node.type !== taskItem) {
          return;
        }

        const id = node.attrs.id as string | null;
        if (id) {
          items.set(id, [...(items.get(id) ?? []), pos]);
        } else {
          tr.setNodeAttribute(pos, 'id', createTaskId());
        }
      });

      const duplicates = [...items].filter(([, positions]) => positions.length > 1);

      if (duplicates.length) {
        // Where the items that were already there are now.
        const existing = new Map<string, number>();

        oldState.doc.descendants((node, pos) => {
          if (node.type === taskItem && node.attrs.id) {
            existing.set(
              node.attrs.id as string,
              transactions.reduce((mapped, { mapping }) => mapping.map(mapped), pos)
            );
          }
        });

        duplicates.forEach(([id, positions]) => {
          const original = positions.find(pos => pos === existing.get(id)) ?? positions[0];

          positions
            .filter(pos => pos !== original)
            .forEach(pos => tr.setNodeAttribute(pos, 'id', createTaskId()));
        });
      }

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

/**
 * Splits the checklist item the caret is in. The new item is not ticked and gets its own id. With
 * the caret at the start of the text the new item comes first, so the text keeps its tick and id.
 */
const splitTaskItem =
  (taskItem: NodeType): Command =>
  (state, dispatch) =>
    splitListItem(taskItem)(
      state,
      dispatch &&
        (tr => {
          const { $from, $to } = state.selection,
            { content } = $from.parent;

          // At the end of a nested list, Enter in an empty item moves it out instead.
          if (!content.size && $from.node(-1).childCount === $from.indexAfter(-1)) {
            dispatch(tr);

            return;
          }

          const pos = $from.before(-1),
            atStart =
              $from.index(-1) === 0 && $from.parentOffset === 0 && $to.parentOffset < content.size,
            added = atStart ? pos : pos + tr.doc.nodeAt(pos)!.nodeSize;

          dispatch(
            tr.setNodeAttribute(added, 'checked', false).setNodeAttribute(added, 'id', null)
          );
        })
    );

/** Keyboard shortcuts for checklists. Each one returns `false` outside a checklist item. */
export const buildChecklistKeymap = (
  taskItem: NodeType,
  onToggle?: (checked: boolean, text: string) => void
): Record<string, Command> => ({
  Enter: splitTaskItem(taskItem),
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
  /** Whether the user can change the text, and with that the ticks of the author. */
  isEditable(): boolean;
  /** Called when a reader ticks or unticks the item. */
  onReaderToggle?(node: PMNode, checked: boolean): void;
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
 *
 * For a reader, the state comes from a decoration instead of the document; see `progressPlugin()`.
 */
export class TaskItemView implements NodeView {
  /** The non-editable wrapper around the checkbox; also the 44 × 44 px tap area. */
  #boxWrapper: HTMLElement;

  /** Whether the current toggle started with a pointer. */
  #pointerToggle = false;

  /** The tick of the reader, when the reader can tick this item. */
  #readerTick?: boolean;

  box: Checkbox;

  contentDOM: HTMLElement;

  dom: HTMLLIElement;

  node: PMNode;

  constructor(
    node: PMNode,
    view: EditorView,
    getPos: () => number | undefined,
    decorations: readonly Decoration[],
    readonly options: TaskItemViewOptions
  ) {
    this.node = node;
    this.#readerTick = getReaderTick(decorations);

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

      if (this.#readerTick !== undefined) {
        this.options.onReaderToggle?.(this.node, !this.#readerTick);
      } else if (pos !== undefined) {
        toggleTaskAt(this.node.type, pos)(view.state, view.dispatch);

        if (this.#pointerToggle) {
          view.focus();
        }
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

  update(node: PMNode, decorations: readonly Decoration[]): boolean {
    if (node.type !== this.node.type) {
      return false;
    }

    this.node = node;
    this.#readerTick = getReaderTick(decorations);
    this.#render();

    return true;
  }

  #render(): void {
    const checked = this.#readerTick ?? !!this.node.attrs.checked;

    this.box.checked = checked;
    this.box.disabled = !this.options.isEditable() && this.#readerTick === undefined;
    this.dom.dataset.checked = String(checked);

    // Name the checkbox after its item's own text, so it reads "Read chapter 4.2, checkbox, not
    // checked", without the text of any nested items.
    this.box.setAttribute('aria-label', itemText(this.node) || this.options.emptyLabel);

    this.#syncTabIndex();
  }

  /**
   * While editing, the checkboxes are not Tab stops: Tab indents items or leaves the editor, and
   * Ctrl/⌘+Enter ticks the item the caret is in. They can still be clicked or tapped. A reader has
   * no caret, so there they are Tab stops.
   */
  #syncTabIndex(): void {
    const input = this.box.querySelector('input');

    if (input) {
      input.tabIndex = this.#readerTick === undefined ? -1 : 0;
    }
  }
}

/**
 * A screen reader only reads the text when the caret moves to another item, not the checkbox next
 * to it. Tell the user when that item is ticked.
 */
const announceStatePlugin = (taskItem: NodeType, isEditable: () => boolean): Plugin =>
  new Plugin({
    view: () => {
      let timer: ReturnType<typeof setTimeout> | undefined;

      return {
        destroy: () => clearTimeout(timer),
        update(view, previous) {
          const { doc, selection } = view.state;

          if (doc !== previous.doc || selection.eq(previous.selection)) {
            return;
          }

          const item = findTaskItem(selection.$head, taskItem);

          if (item === findTaskItem(previous.selection.$head, taskItem)) {
            return;
          }

          // The caret may already have left an item that is about to be announced.
          clearTimeout(timer);

          if (item?.attrs.checked && isEditable() && view.hasFocus()) {
            timer = ariaNotify(msg('Checked', { id: 'sl.richTextEditor.taskIsChecked' }));
          }
        }
      };
    }
  });

/**
 * Safari doesn't see a list without bullets as a list, unless it has the role. The role is only for
 * the editor, so it isn't part of the value.
 */
const createTaskListView = (): NodeView => {
  const dom = document.createElement('ul');
  dom.dataset.type = 'task-list';
  dom.role = 'list';

  return { contentDOM: dom, dom };
};

/** Tells screen reader users the new state of an item ticked with Ctrl/⌘+Enter. */
const announceToggle = (checked: boolean, text: string): void => {
  ariaNotify(
    checked
      ? msg(str`${text}, checked`, { id: 'sl.richTextEditor.taskChecked' })
      : msg(str`${text}, not checked`, { id: 'sl.richTextEditor.taskUnchecked' })
  );
};

/** Returns the tick that `progressPlugin()` put on an item, if any. */
const getReaderTick = (decorations: readonly Decoration[]): boolean | undefined =>
  decorations
    .map(({ spec }) => (spec as { readerTick?: boolean }).readerTick)
    .find(tick => tick !== undefined);

const progressKey = new PluginKey<ProgressState>('checklist-progress');

const buildProgressDecorations = (
  doc: PMNode,
  taskItem: NodeType,
  ticks?: ReadonlyMap<string, boolean>
): DecorationSet => {
  const decorations: Decoration[] = [];

  if (ticks) {
    doc.descendants((node, pos) => {
      const id = node.attrs.id as string | null;

      // Without an id, there is nothing to save the tick with.
      if (node.type === taskItem && id) {
        const readerTick = ticks.get(id) ?? !!node.attrs.checked;

        decorations.push(Decoration.node(pos, pos + node.nodeSize, {}, { readerTick }));
      }
    });
  }

  return DecorationSet.create(doc, decorations);
};

/**
 * Shows the ticks of a reader on top of the document while the editor is read-only, and saves the
 * changes. The document stays what the author wrote, so the ticks of a reader never end up in the
 * value.
 */
class ProgressView {
  /** Aborts when the ticks are for a document that is no longer shown. */
  #controller?: AbortController;

  /** The document the ticks are loaded for. */
  #document?: symbol;

  /** Whether the status says that something went wrong. */
  #failed = false;

  /** The items that are being saved, by their id. */
  #saves = new Map<string, PendingSave>();

  constructor(
    readonly context: EditorFeatureContext<ChecklistOptions>,
    readonly progress: ChecklistProgress,
    readonly view: EditorView
  ) {
    this.update();
  }

  destroy(): void {
    this.#controller?.abort();
  }

  update(): void {
    const document =
      this.context.editor.readonly && !this.context.isDisabled()
        ? progressKey.getState(this.view.state)?.document
        : undefined;

    if (document !== this.#document) {
      this.#document = document;
      this.#controller?.abort();
      this.#saves = new Map();
      this.#setFailed();

      if (document) {
        this.#controller = new AbortController();
        void this.#load(this.#controller.signal);
      }
    }
  }

  /** Shows the new state right away, and goes back to the last saved one if saving fails. */
  async toggle(node: PMNode, checked: boolean): Promise<void> {
    const id = node.attrs.id as string,
      signal = this.#controller?.signal,
      saves = this.#saves,
      save = saves.get(id) ?? { count: 0, pending: 0, saved: !checked, savedBy: 0 },
      current = ++save.count;

    save.pending++;
    saves.set(id, save);
    this.#setTick(id, checked);

    try {
      await this.progress.save({
        checked,
        editor: this.context.editor,
        id,
        text: itemText(node)
      });

      if (current > save.savedBy) {
        save.saved = checked;
        save.savedBy = current;
      }
    } catch (error) {
      console.error('sl-rich-text-editor: unable to save a tick in a checklist.', error);
    }

    save.pending--;

    // Wait for the other ticks of this item, so the checkbox doesn't go back and forth.
    if (signal?.aborted || save.pending) {
      return;
    }

    saves.delete(id);

    if (progressKey.getState(this.view.state)?.ticks?.get(id) === save.saved) {
      this.#setFailed();
    } else {
      this.#setTick(id, save.saved);
      this.#setFailed(msg("Can't save your change", { id: 'sl.richTextEditor.taskSaveError' }));
    }
  }

  async #load(signal: AbortSignal): Promise<void> {
    // Wait until an app has set all properties and attributes of the editor, such as the id of the
    // document. This also makes sure that the view is ready.
    await Promise.resolve();

    if (signal.aborted) {
      return;
    }

    try {
      const ticks = await this.progress.load({ editor: this.context.editor, signal });

      if (!signal.aborted) {
        this.#setTicks(ticks ? new Map(Object.entries(ticks)) : undefined);
      }
    } catch (error) {
      if (!signal.aborted) {
        console.error('sl-rich-text-editor: unable to load the ticks of a checklist.', error);
        this.#setTicks(undefined);
        this.#setFailed(msg("Can't load your progress", { id: 'sl.richTextEditor.taskLoadError' }));
      }
    }
  }

  /** Tells the user what went wrong, or removes that message. */
  #setFailed(message = ''): void {
    if (message) {
      ariaNotify(message);
    }

    if (message || this.#failed) {
      this.context.setStatus(message);
    }

    this.#failed = !!message;
  }

  #setTick(id: string, checked: boolean): void {
    this.#setTicks(new Map(progressKey.getState(this.view.state)?.ticks).set(id, checked));
  }

  #setTicks(ticks: ProgressMeta['ticks']): void {
    const meta: ProgressMeta = { ticks };

    this.view.dispatch(
      this.view.state.tr.setMeta(progressKey, meta).setMeta('addToHistory', false)
    );
  }
}

/** Lets the checkboxes, which only know the editor view, reach the progress of that view. */
const progressViews = new WeakMap<EditorView, ProgressView>();

const progressPlugin = (
  context: EditorFeatureContext<ChecklistOptions>,
  progress: ChecklistProgress
): Plugin<ProgressState> => {
  const { taskItem } = context.schema.nodes;

  return new Plugin<ProgressState>({
    key: progressKey,
    state: {
      init: () => ({ decorations: DecorationSet.empty, document: Symbol() }),
      apply(tr, previous) {
        const meta = tr.getMeta(progressKey) as ProgressMeta | undefined,
          replaced = !!tr.getMeta(SET_HTML_META);

        if (!meta && !tr.docChanged) {
          return previous;
        }

        const ticks = replaced ? undefined : meta ? meta.ticks : previous.ticks;

        return {
          decorations: buildProgressDecorations(tr.doc, taskItem, ticks),
          document: replaced ? Symbol() : previous.document,
          ticks
        };
      }
    },
    props: {
      decorations: state =>
        context.isEditable() || context.isDisabled()
          ? null
          : progressKey.getState(state)?.decorations
    },
    view: editorView => {
      const view = new ProgressView(context, progress, editorView);
      progressViews.set(editorView, view);

      return {
        destroy: () => view.destroy(),
        update: () => view.update()
      };
    }
  });
};

/**
 * Lists with a checkbox per item. What an author ticks is part of the value. With
 * `checklist.configure({ progress })`, readers can also tick the items while the editor is
 * read-only; those ticks are saved separately.
 */
export const checklist = defineFeature<ChecklistOptions>({
  name: 'checklist',
  priority: 100,
  icons: [faListCheck, fasListCheck] as IconDefinition[],
  nodes: { taskList, taskItem },
  scopedElements: { 'sl-checkbox': Checkbox },
  styles,
  completeContent: completeTaskIds,
  // `[] ` starts a checklist.
  inputRules: ({ schema }) => [wrappingInputRule(/^\s*\[ ?\]\s$/, schema.nodes.taskList)],
  keymap: ({ schema }) => buildChecklistKeymap(schema.nodes.taskItem, announceToggle),
  nodeViews: ({ createElement, isEditable }) => ({
    taskItem: (node, view, getPos, decorations) =>
      new TaskItemView(node, view, getPos, decorations, {
        createCheckbox: () => createElement('sl-checkbox'),
        emptyLabel: msg('Checklist item', { id: 'sl.richTextEditor.checklistItem' }),
        isEditable,
        onReaderToggle: (item, checked) => void progressViews.get(view)?.toggle(item, checked)
      }),
    taskList: createTaskListView
  }),
  plugins: context => {
    const { progress } = context.options;

    return [
      taskIdsPlugin(context.schema.nodes.taskItem, context.isEditable),
      announceStatePlugin(context.schema.nodes.taskItem, context.isEditable),
      ...(progress ? [progressPlugin(context, progress)] : [])
    ];
  },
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
});
