import { lift, setBlockType, toggleMark, wrapIn } from 'prosemirror-commands';
import { redo, redoDepth, undo, undoDepth } from 'prosemirror-history';
import { type MarkType, type NodeType, type ResolvedPos, type Schema } from 'prosemirror-model';
import { liftListItem, sinkListItem, wrapInList } from 'prosemirror-schema-list';
import { type Command, type EditorState } from 'prosemirror-state';
import { type RichTextEditorFeature } from './features/index.js';

/** The groups of the toolbar, in the order they appear. */
export type ToolbarGroup = 'marks' | 'link' | 'lists' | 'blocks' | 'history';

export const TOOLBAR_GROUPS: readonly ToolbarGroup[] = [
  'marks',
  'link',
  'lists',
  'blocks',
  'history'
];

export interface ToolbarItem {
  id: string;
  group: ToolbarGroup;
  /** The icon, without its style: the button uses `far-<icon>`, and `fas-<icon>` while pressed. */
  icon: string;
  /** The (localized) label, used as the accessible name and tooltip. */
  label: string;
  /** The keyboard shortcut, shown in the tooltip. */
  shortcut?: string;
  /** Whether the button toggles something on and off; if so, it reflects `aria-pressed`. */
  toggle: boolean;
  /** The command to run; `link` is handled by the editor itself. */
  command?: Command;
  /** Whether the button comes first in the toolbar above an on-screen keyboard. */
  dockedFirst?: boolean;
  isActive?(state: EditorState): boolean;
  isEnabled(state: EditorState): boolean;
}

export type ToolbarLabels = Record<
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'link'
  | 'bulletList'
  | 'orderedList'
  | 'outdent'
  | 'indent'
  | 'quote'
  | 'undo'
  | 'redo',
  string
>;

const mac = typeof navigator !== 'undefined' ? /Mac/.test(navigator.platform) : false;

/** The modifier key to show in keyboard shortcuts. */
export const MOD_KEY = mac ? '⌘' : 'Ctrl';

/** Whether the mark is active for the current selection (or the stored marks for a caret). */
export const markActive = (state: EditorState, type: MarkType): boolean => {
  const { empty, from, $from, to } = state.selection;

  if (empty) {
    return !!type.isInSet(state.storedMarks || $from.marks());
  }

  return state.doc.rangeHasMark(from, to, type);
};

/** Returns the depth of the closest ancestor of the selection with one of the given types. */
const findParentDepth = (state: EditorState, types: Array<NodeType | undefined>): number => {
  const { $from } = state.selection;

  for (let depth = $from.depth; depth > 0; depth--) {
    if (types.includes($from.node(depth).type)) {
      return depth;
    }
  }

  return -1;
};

/** Whether the selection is directly inside a list of the given type. */
const inList = (state: EditorState, listType: NodeType, schema: Schema): boolean => {
  const { bulletList, orderedList, taskList } = schema.nodes,
    depth = findParentDepth(state, [bulletList, orderedList, taskList]);

  return depth > -1 && state.selection.$from.node(depth).type === listType;
};

/** Returns the list item type at the selection, if any. */
const listItemTypeAt = (state: EditorState, schema: Schema): NodeType | undefined => {
  const { listItem, taskItem } = schema.nodes,
    depth = findParentDepth(state, [listItem, taskItem]);

  return depth > -1 ? state.selection.$from.node(depth).type : undefined;
};

/**
 * Turns the selection into a list of the given type. Inside that list already, it lifts the items
 * out of it; inside another list with the same item type, it changes the list type in place.
 */
const toggleList =
  (listType: NodeType, itemType: NodeType, schema: Schema): Command =>
  (state, dispatch) => {
    const { bulletList, orderedList, taskList } = schema.nodes,
      depth = findParentDepth(state, [bulletList, orderedList, taskList]);

    if (depth > -1) {
      const list = state.selection.$from.node(depth);

      if (list.type === listType) {
        return liftListItem(itemType)(state, dispatch);
      } else if (list.type.contentMatch.defaultType === itemType) {
        dispatch?.(state.tr.setNodeMarkup(state.selection.$from.before(depth), listType));

        return true;
      }
    }

    return wrapInList(listType)(state, dispatch);
  };

/**
 * Wraps the selection in a block quote, or lifts it out when it is already in one. A list in the
 * quote stays a list.
 */
const toggleBlockquote =
  (blockquote: NodeType): Command =>
  (state, dispatch) => {
    if (findParentDepth(state, [blockquote]) === -1) {
      return wrapIn(blockquote)(state, dispatch);
    }

    const { $from, $to } = state.selection,
      range = $from.blockRange($to, node => node.type === blockquote);

    // The selection continues after the quote.
    if (!range) {
      return lift(state, dispatch);
    }

    dispatch?.(state.tr.lift(range, range.depth - 1).scrollIntoView());

    return true;
  };

/** Indents or outdents the list item the caret is in. */
const indent =
  (schema: Schema, sink: boolean): Command =>
  (state, dispatch) => {
    const itemType = listItemTypeAt(state, schema);

    if (!itemType) {
      return false;
    }

    return (sink ? sinkListItem(itemType) : liftListItem(itemType))(state, dispatch);
  };

/** The block types the "text style" select offers. */
export interface BlockType {
  /** Unique value used by the select. */
  value: string;
  label: string;
  level?: number;
}

/** Returns the value of the block type the selection starts in. */
export const getBlockType = (state: EditorState): string => {
  const { parent } = state.selection.$from;

  return parent.type.name === 'heading' ? `h${parent.attrs.level as number}` : 'p';
};

/** Changes the text block(s) in the selection into the given block type. */
export const setBlockTypeCommand = (schema: Schema, value: string): Command => {
  const { heading, paragraph } = schema.nodes;

  return value.startsWith('h') && heading
    ? setBlockType(heading, { level: Number(value.slice(1)) })
    : setBlockType(paragraph);
};

/** Creates the toolbar button that turns a mark on and off. */
export const createMarkItem = ({
  type,
  ...item
}: Pick<ToolbarItem, 'icon' | 'id' | 'label' | 'shortcut'> & { type: MarkType }): ToolbarItem => {
  const command = toggleMark(type);

  return {
    ...item,
    group: 'marks',
    toggle: true,
    command,
    isActive: state => markActive(state, type),
    isEnabled: state => command(state)
  };
};

/** Creates the toolbar button that turns a type of list on and off. */
export const createListItem = ({
  itemType,
  listType,
  schema,
  ...item
}: Pick<ToolbarItem, 'icon' | 'id' | 'label'> & {
  itemType: NodeType;
  listType: NodeType;
  schema: Schema;
}): ToolbarItem => {
  const command = toggleList(listType, itemType, schema);

  return {
    ...item,
    group: 'lists',
    toggle: true,
    command,
    isActive: state => inList(state, listType, schema),
    isEnabled: state => command(state)
  };
};

/**
 * Builds the toolbar items for the enabled features and schema. The items of features outside the
 * default set go after the others in their group.
 */
export const buildToolbarItems = (
  features: Set<string>,
  schema: Schema,
  labels: ToolbarLabels,
  optInItems: ToolbarItem[] = []
): ToolbarItem[] => {
  const items: ToolbarItem[] = [],
    { marks, nodes } = schema;

  const markItem = (
    id: RichTextEditorFeature,
    type: MarkType | undefined,
    icon: string,
    label: string,
    shortcut?: string
  ): void => {
    if (features.has(id) && type) {
      items.push(createMarkItem({ id, icon, label, shortcut, type }));
    }
  };

  markItem('bold', marks.strong, 'bold', labels.bold, `${MOD_KEY}+B`);
  markItem('italic', marks.em, 'italic', labels.italic, `${MOD_KEY}+I`);
  markItem('underline', marks.underline, 'underline', labels.underline, `${MOD_KEY}+U`);
  markItem('strike', marks.strikethrough, 'strikethrough', labels.strike);
  items.push(...optInItems.filter(item => item.group === 'marks'));

  if (features.has('link') && marks.link) {
    const link = marks.link;

    items.push({
      id: 'link',
      group: 'link',
      icon: 'link',
      label: labels.link,
      shortcut: `${MOD_KEY}+K`,
      toggle: true,
      isActive: state => markActive(state, link),
      isEnabled: state => markActive(state, link) || toggleMark(link)(state)
    });
  }
  items.push(...optInItems.filter(item => item.group === 'link'));

  const listItem = (
    id: RichTextEditorFeature,
    listType: NodeType | undefined,
    icon: string,
    label: string
  ): void => {
    if (features.has(id) && listType && nodes.listItem) {
      items.push(createListItem({ id, icon, itemType: nodes.listItem, label, listType, schema }));
    }
  };

  listItem('bullet-list', nodes.bulletList, 'list-ul', labels.bulletList);
  listItem('ordered-list', nodes.orderedList, 'list-ol', labels.orderedList);
  items.push(...optInItems.filter(item => item.group === 'lists'));

  if (items.some(item => item.group === 'lists')) {
    const outdent = indent(schema, false),
      sink = indent(schema, true);

    items.push(
      {
        id: 'outdent',
        group: 'lists',
        icon: 'outdent',
        label: labels.outdent,
        toggle: false,
        command: outdent,
        isEnabled: state => outdent(state)
      },
      {
        id: 'indent',
        group: 'lists',
        icon: 'indent',
        label: labels.indent,
        toggle: false,
        command: sink,
        isEnabled: state => sink(state)
      }
    );
  }

  if (features.has('quote') && nodes.blockquote) {
    const blockquote = nodes.blockquote,
      command = toggleBlockquote(blockquote);

    items.push({
      id: 'quote',
      group: 'blocks',
      icon: 'block-quote',
      label: labels.quote,
      toggle: true,
      command,
      isActive: state => findParentDepth(state, [blockquote]) > -1,
      isEnabled: state => command(state)
    });
  }

  items.push(...optInItems.filter(item => item.group === 'blocks'));

  if (features.has('history')) {
    items.push(
      {
        id: 'undo',
        group: 'history',
        icon: 'arrow-rotate-left',
        label: labels.undo,
        shortcut: `${MOD_KEY}+Z`,
        toggle: false,
        command: undo,
        isEnabled: state => undoDepth(state) > 0
      },
      {
        id: 'redo',
        group: 'history',
        icon: 'arrow-rotate-right',
        label: labels.redo,
        shortcut: mac ? '⌘+Shift+Z' : 'Ctrl+Y',
        toggle: false,
        command: redo,
        isEnabled: state => redoDepth(state) > 0
      }
    );
  }

  items.push(...optInItems.filter(item => item.group === 'history'));

  return items;
};

export interface LinkRange {
  from: number;
  to: number;
  href: string;
}

/**
 * Returns the whole link around a position, so editing a link with the caret in it changes all of
 * it rather than just the caret position. Returns `undefined` when the position isn't in a link.
 */
export const linkRangeAt = ($pos: ResolvedPos, type: MarkType): LinkRange | undefined => {
  const { parent } = $pos;
  let index = $pos.index();

  // At the end of a link, the caret sits after its last text node.
  if (index === parent.childCount || !type.isInSet(parent.child(index).marks)) {
    if (index > 0 && $pos.textOffset === 0 && type.isInSet(parent.child(index - 1).marks)) {
      index--;
    } else {
      return undefined;
    }
  }

  const mark = type.isInSet(parent.child(index).marks)!;
  let start = index,
    end = index + 1;

  while (start > 0 && mark.isInSet(parent.child(start - 1).marks)) {
    start--;
  }

  while (end < parent.childCount && mark.isInSet(parent.child(end).marks)) {
    end++;
  }

  let from = $pos.start();
  for (let i = 0; i < start; i++) {
    from += parent.child(i).nodeSize;
  }

  let to = from;
  for (let i = start; i < end; i++) {
    to += parent.child(i).nodeSize;
  }

  return { from, to, href: (mark.attrs.href as string) ?? '' };
};

/** The range a link command applies to: the selection, or the whole link the caret is in. */
export const getLinkRange = (state: EditorState, type: MarkType): LinkRange => {
  const { $from, empty, from, to } = state.selection,
    existing = linkRangeAt($from, type);

  return empty && existing ? existing : { from, to, href: existing?.href ?? '' };
};
