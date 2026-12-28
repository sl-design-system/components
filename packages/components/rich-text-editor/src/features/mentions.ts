import { faAt } from '@fortawesome/pro-regular-svg-icons';
import { msg } from '@lit/localize';
import { Avatar } from '@sl-design-system/avatar';
import { type IconDefinition } from '@sl-design-system/icon';
import { closeHistory } from 'prosemirror-history';
import { type DOMOutputSpec, type NodeSpec, type Node as PMNode } from 'prosemirror-model';
import {
  type Command,
  type EditorState,
  NodeSelection,
  Plugin,
  PluginKey,
  type Transaction
} from 'prosemirror-state';
import { Decoration, DecorationSet, type EditorView, type NodeView } from 'prosemirror-view';
import { SET_HTML_META } from '../commands.js';
import { type EditorFeatureContext, defineFeature } from './feature.js';
import { MentionList } from './mention-list.js';
import styles from './mentions.css' with { type: 'css' };

/** Someone who can be mentioned. */
export interface MentionUser {
  /** Identifies the person. This is saved in the text, so it still works after a name change. */
  id: string;
  name: string;
  /** Extra text to tell people apart, such as their role. */
  description?: string;
  /** The URL of a picture. Without one, the initials are shown. */
  avatar?: string;
}

/**
 * Finds the people that match what the user typed after the `@`. The query is empty right after the
 * `@`; return useful suggestions then. The signal aborts when the answer is no longer needed.
 */
export type MentionSource = (
  query: string,
  options: { signal: AbortSignal }
) => MentionUser[] | Promise<MentionUser[]>;

export interface MentionOptions {
  /** Finds the people. Without it, an `@` stays plain text. */
  source?: MentionSource;
}

/** The `@…` before the caret. */
export interface MentionQuery {
  from: number;
  to: number;
  /** The text after the `@`. */
  text: string;
}

interface FinishedName extends MentionQuery {
  /** Stays the same when the position changes. */
  id: symbol;
}

interface MentionState {
  /** The query the list is for, if any. */
  active: MentionQuery | null;
  /** The position of the `@` that Escape was pressed on. */
  dismissed: number | null;
  /**
   * What may be a full name, because a space or punctuation follows it. There can be several for
   * one `@`: a first name, and then the first and last name.
   */
  finished: FinishedName[];
}

/** Stands in for a badge or line break, so that positions in the text line up with the document. */
const LEAF = '\ufffc';

/** How many finished names to keep track of while their results are not in. */
const MAX_FINISHED_NAMES = 5;

/** Typing one of these after a full name turns it into a badge. */
const END_OF_NAME = /[\s.,!?;:)]$/;

/**
 * A mention of a person. Represented as `<span class="sl-mention" data-mention="id">@name</span>`.
 *
 * `self` and `deleted` say how to show the badge at this moment, so they are read from `data-self`
 * and `data-deleted`, but are never part of the value.
 */
const mention: NodeSpec = {
  atom: true,
  attrs: { deleted: { default: false }, id: {}, label: {}, self: { default: false } },
  group: 'inline',
  inline: true,
  leafText: (node: PMNode) => mentionText(node),
  parseDOM: [
    {
      tag: 'span[data-mention]',
      priority: 60,
      getAttrs: (dom: HTMLElement) => {
        const id = dom.getAttribute('data-mention'),
          label = dom.textContent.trim().replace(/^@/, '');

        return id && label
          ? {
              deleted: dom.hasAttribute('data-deleted'),
              id,
              label,
              self: dom.hasAttribute('data-self')
            }
          : false;
      }
    }
  ],
  toDOM: (node: PMNode): DOMOutputSpec => [
    'span',
    { class: 'sl-mention', 'data-mention': node.attrs.id as string },
    mentionText(node)
  ]
};

const mentionText = (node: PMNode): string => `@${node.attrs.label as string}`;

/** Shows a mention as a badge, including the states that are not in the value. */
class MentionView implements NodeView {
  dom: HTMLElement;

  constructor(node: PMNode) {
    this.dom = document.createElement('span');
    this.dom.className = 'sl-mention';
    this.dom.dataset.mention = node.attrs.id as string;
    this.dom.textContent = mentionText(node);
    this.dom.toggleAttribute('data-self', node.attrs.self as boolean);

    if (node.attrs.deleted) {
      this.dom.toggleAttribute('data-deleted', true);

      // Screen readers usually skip the strike-through.
      const hint = document.createElement('span');
      hint.className = 'sl-mention-hint';
      hint.textContent = `\u00a0(${msg('account no longer exists', { id: 'sl.richTextEditor.mentionDeleted' })})`;
      this.dom.append(hint);
    }
  }
}

export const mentionsKey = new PluginKey<MentionState>('mentions');

/**
 * Returns the `@…` right before the caret. It starts at the beginning of a line, or after a space,
 * bracket or other badge, so an email address is never a mention.
 */
export const findMentionQuery = (state: EditorState): MentionQuery | null => {
  const { $from, empty } = state.selection;

  if (
    !empty ||
    !$from.parent.isTextblock ||
    $from.marks().some(({ type }) => type.name === 'code')
  ) {
    return null;
  }

  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, LEAF),
    match = /(?:^|[\s(\ufffc])@((?![\s@])[^@\ufffc]{1,40})?$/.exec(before);

  if (!match) {
    return null;
  }

  const text = match[1] ?? '';

  return { from: $from.pos - text.length - 1, to: $from.pos, text };
};

/** Replaces the typed text with a badge, optionally followed by some text. */
const replaceWithMention = (
  view: EditorView,
  { from, to }: Pick<MentionQuery, 'from' | 'to'>,
  user: MentionUser,
  after = ''
): void => {
  const { doc, schema, tr } = view.state,
    marks = doc.resolve(to).marks(),
    badge = schema.nodes.mention.create({ id: String(user.id), label: user.name }, null, marks);

  // A separate step in the history, so that one undo brings the typed text back.
  view.dispatch(
    closeHistory(tr).replaceWith(from, to, after ? [badge, schema.text(after, marks)] : badge)
  );
};

/** Replaces the query with a badge, followed by the given text. */
const insertMention = (view: EditorView, user: MentionUser, after = ' '): boolean => {
  const active = mentionsKey.getState(view.state)?.active;

  if (!active) {
    return false;
  }

  replaceWithMention(view, active, user, after);
  view.dispatch(view.state.tr.scrollIntoView());

  return true;
};

/** Returns the only person with exactly this name, unless someone else's name starts with it. */
const findByFullName = (users: MentionUser[], text: string): MentionUser | undefined => {
  const name = text.toLowerCase(),
    matches = users.filter(user => user.name.toLowerCase().startsWith(name));

  return matches.length === 1 && matches[0].name.toLowerCase() === name ? matches[0] : undefined;
};

/** Keeps the positions of the finished names, and adds the name that this transaction ended. */
const updateFinishedNames = (
  tr: Transaction,
  { active: previous, finished }: MentionState,
  active: MentionQuery | null
): FinishedName[] => {
  if (!tr.docChanged) {
    return finished;
  }

  const names = finished
    .map(name => ({
      ...name,
      from: tr.mapping.map(name.from),
      to: tr.mapping.map(name.to, -1)
    }))
    .filter(({ from, to }) => from < to);

  if (
    previous?.text &&
    !END_OF_NAME.test(previous.text) &&
    active?.text.length === previous.text.length + 1 &&
    active.text.startsWith(previous.text) &&
    END_OF_NAME.test(active.text)
  ) {
    names.push({ from: active.from, id: Symbol(), to: active.to - 1, text: previous.text });
  }

  return names.slice(-MAX_FINISHED_NAMES);
};

/** Types an `@` at the caret, which opens the list. */
const startMention: Command = (state, dispatch) => {
  const { $from } = state.selection;

  if (
    !$from.parent.inlineContent ||
    !$from.parent.type.contentMatch.matchType(state.schema.nodes.mention) ||
    $from.marks().some(({ type }) => type.name === 'code')
  ) {
    return false;
  }

  if (dispatch && !mentionsKey.getState(state)?.active) {
    const before = $from.parent.textBetween(0, $from.parentOffset, undefined, LEAF);

    dispatch(state.tr.insertText(/(^|[\s(\ufffc])$/.test(before) ? '@' : ' @').scrollIntoView());
  }

  return true;
};

/** The first Backspace after a badge selects it, so that only a second one removes it. */
const selectMentionBefore: Command = (state, dispatch) => {
  const { $from, empty } = state.selection,
    node = $from.nodeBefore;

  if (!empty || node?.type !== state.schema.nodes.mention) {
    return false;
  }

  dispatch?.(state.tr.setSelection(NodeSelection.create(state.doc, $from.pos - node.nodeSize)));

  return true;
};

/**
 * Follows the `@…` before the caret and shows the list of people for it. This reads the text after
 * each change instead of listening for the `@` key, so it also works with on-screen keyboards,
 * dictation and pasted text.
 */
const mentionsPlugin = (context: EditorFeatureContext<MentionOptions>): Plugin<MentionState> => {
  const { source } = context.options;

  let list: MentionList | undefined;

  return new Plugin<MentionState>({
    key: mentionsKey,
    state: {
      init: () => ({ active: null, dismissed: null, finished: [] }),
      apply(tr, previous, _oldState, state) {
        if (tr.getMeta(mentionsKey) === 'dismiss') {
          return { active: null, dismissed: previous.active?.from ?? null, finished: [] };
        }

        const active = source && !tr.getMeta(SET_HTML_META) ? findMentionQuery(state) : null,
          finished = updateFinishedNames(tr, previous, active);

        if (!active) {
          return { active: null, dismissed: null, finished };
        }

        const dismissed = previous.dismissed === null ? null : tr.mapping.map(previous.dismissed);

        // Clicking into existing text must not open the list.
        if (
          active.from === dismissed ||
          (!tr.docChanged && active.from !== previous.active?.from)
        ) {
          return { active: null, dismissed, finished };
        }

        return { active, dismissed: null, finished };
      }
    },
    props: {
      decorations(state) {
        const active = mentionsKey.getState(state)?.active;

        return active
          ? DecorationSet.create(state.doc, [
              Decoration.inline(active.from, active.to, { class: 'sl-mention-query' })
            ])
          : null;
      },
      handleDOMEvents: {
        blur: () => {
          list?.close();

          return false;
        },
        // The toolbar button types the @ before it moves the focus to the text.
        focus: view => {
          const active = mentionsKey.getState(view.state)?.active;

          if (active) {
            list?.update(active.text);
          }

          return false;
        }
      },
      handleKeyDown(view, event) {
        if (!list?.open || view.composing) {
          return false;
        }

        switch (event.key) {
          case 'ArrowDown':
            return list.move(1);
          case 'ArrowUp':
            return list.move(-1);
          case 'Enter':
          case 'Tab':
            return !event.shiftKey && !!list.current && insertMention(view, list.current);
          case 'Escape':
            // Only close the list, not the full-screen editor or a dialog around it.
            event.stopPropagation();
            view.dispatch(view.state.tr.setMeta(mentionsKey, 'dismiss'));

            return true;
        }

        return false;
      },
      handleTextInput(view, _from, _to, text) {
        const active = mentionsKey.getState(view.state)?.active;

        if (!active?.text || text.length !== 1 || !END_OF_NAME.test(text)) {
          return false;
        }

        const user = findByFullName(list?.usersFor(active.text) ?? [], active.text);

        return !!user && insertMention(view, user, text);
      }
    },
    view(view) {
      let warned = false;

      const controller = new AbortController();

      /**
       * Makes a badge of a name that was finished before its results were in. The user may have
       * typed on by then, so this uses the position of the name instead of the caret.
       */
      const completeName = async ({ id, text }: FinishedName): Promise<void> => {
        const { signal } = controller;

        try {
          const users = (await source?.(text, { signal })) ?? [],
            name = mentionsKey.getState(view.state)?.finished.find(item => item.id === id),
            user = findByFullName(users, text);

          if (
            user &&
            !signal.aborted &&
            !view.composing &&
            // After the user has left, the change would go unnoticed.
            view.hasFocus() &&
            context.isEditable() &&
            name &&
            view.state.doc.textBetween(name.from, name.to, undefined, LEAF) === `@${text}`
          ) {
            replaceWithMention(view, name, user);
          }
        } catch {
          // The list looks for the same people, and says so when that fails.
        }
      };

      list = new MentionList(view, context, {
        // The source gets the name without the character that ended it.
        load: (query, options) => source?.(query.replace(END_OF_NAME, ''), options) ?? [],
        onPick: user => {
          insertMention(view, user);
          view.focus();
        }
      });

      // Only text that can change has a list of people.
      const syncAutocomplete = ({ dom }: EditorView): void => {
        if (context.isEditable()) {
          dom.setAttribute('aria-autocomplete', 'list');
        } else {
          dom.removeAttribute('aria-autocomplete');
        }
      };

      syncAutocomplete(view);

      return {
        update(updated, previous) {
          if (!warned && !source && findMentionQuery(updated.state)) {
            warned = true;
            console.warn(
              'sl-rich-text-editor: the "mentions" feature needs a source of people; use `mentions.configure({ source })`.'
            );
          }

          syncAutocomplete(updated);

          const { active, finished } = mentionsKey.getState(updated.state)!,
            name = finished.at(-1);

          // With the results already in, `handleTextInput` has decided about this name.
          if (
            name &&
            !mentionsKey.getState(previous)?.finished.some(({ id }) => id === name.id) &&
            !list?.hasResultsFor(name.text)
          ) {
            void completeName(name);
          }

          if (active && updated.hasFocus() && context.isEditable()) {
            list?.update(active.text);
          } else {
            list?.close();
          }
        },
        destroy() {
          controller.abort();
          list?.destroy();
          list = undefined;
        }
      };
    }
  });
};

/**
 * Tag a person with a badge, by typing `@`. This feature needs to know who can be mentioned, so
 * register it with a source:
 *
 * ```ts
 * RichTextEditor.register(mentions.configure({ source: async query => findPeople(query) }));
 * ```
 */
export const mentions = defineFeature<MentionOptions>({
  name: 'mentions',
  // Enter and Tab go to the list of people before they go to a checklist.
  priority: 200,
  icons: [faAt] as IconDefinition[],
  nodes: { mention },
  scopedElements: { 'sl-avatar': Avatar },
  styles,
  keymap: () => ({ Backspace: selectMentionBefore }),
  nodeViews: () => ({ mention: node => new MentionView(node) }),
  plugins: context => [mentionsPlugin(context)],
  toolbarItems: ({ options }) => [
    {
      id: 'mention',
      group: 'link',
      icon: 'at',
      label: msg('Mention someone', { id: 'sl.richTextEditor.mention' }),
      // On a phone keyboard, the @ is hidden behind another key.
      dockedFirst: true,
      toggle: false,
      command: startMention,
      isEnabled: state => !!options.source && startMention(state)
    }
  ]
});
