import { msg, str } from '@lit/localize';
import { isPopoverOpen, positionPopover } from '@sl-design-system/shared';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { type EditorView } from 'prosemirror-view';
import { type EditorFeatureContext } from './feature.js';
import { type MentionSource, type MentionUser } from './mentions.js';

/** How long to wait for more typing before looking for people, in ms. */
const LOAD_DELAY = 120;

/** How long to wait before showing that it is still searching, in ms; this avoids a flash. */
const SEARCHING_DELAY = 300;

/** How long typing must pause before the number of people is announced, in ms. */
const ANNOUNCE_DELAY = 500;

/** Space around the list, in px. */
const MARGIN = 8;

let nextUniqueId = 0;

export interface MentionListOptions {
  load: MentionSource;
  onPick(user: MentionUser): void;
}

/** Returns where the query matches the start of one of the words in the name, or -1. */
const matchName = (name: string, query: string): number => {
  const text = name.toLowerCase(),
    part = query.trim().toLowerCase();

  return text.startsWith(part) ? 0 : text.indexOf(` ${part}`) + 1 || -1;
};

/** After a space, a query without results is just text that follows an `@`. */
const couldBeName = (query: string): boolean => !/\s/.test(query);

/**
 * The list of people to mention. The text keeps the focus; the list is a sibling of the text in
 * light DOM, because the text refers to the options by id and ids don't cross a shadow boundary.
 *
 * It is a popover, so nothing clips it, and it goes through the same slot as the text, which puts
 * it inside the dialog in full screen.
 */
export class MentionList {
  #active = 0;

  #announceTimer?: ReturnType<typeof setTimeout>;

  /** Stops keeping the list next to its anchor. */
  #cleanup?: () => void;

  #anchor?: Element;

  #context: EditorFeatureContext;

  #element = document.createElement('div');

  #id = `sl-mention-list-${nextUniqueId++}`;

  #options: MentionListOptions;

  /** The query of the current or last request. */
  #query?: string;

  #request?: AbortController;

  /** The query that `#users` is the answer to. */
  #resultsFor?: string;

  #users: MentionUser[] = [];

  #view: EditorView;

  /** The highlighted person. */
  get current(): MentionUser | undefined {
    return this.open ? this.#users[this.#active] : undefined;
  }

  /** Whether the list is visible. */
  get open(): boolean {
    return isPopoverOpen(this.#element);
  }

  constructor(view: EditorView, context: EditorFeatureContext, options: MentionListOptions) {
    this.#view = view;
    this.#context = context;
    this.#options = options;

    this.#element.className = 'sl-rich-text-editor-mentions';
    this.#element.id = this.#id;
    this.#element.popover = 'manual';
    this.#element.slot = 'content';

    // Keep the focus in the text, and with it the keyboard of a phone.
    this.#element.addEventListener('pointerdown', event => event.preventDefault());
    this.#element.addEventListener('mousedown', event => event.preventDefault());

    view.dom.after(this.#element);
  }

  close(): void {
    this.#request?.abort();
    this.#query = undefined;
    this.#resultsFor = undefined;
    this.#users = [];
    this.#hide();
  }

  destroy(): void {
    this.close();
    this.#element.remove();
    this.#view.dom.removeAttribute('aria-autocomplete');
  }

  /** Whether the people for this exact query are known. */
  hasResultsFor(query: string): boolean {
    return this.#resultsFor === query;
  }

  /** Highlights the next or previous person. Returns `false` when there is no one to highlight. */
  move(delta: 1 | -1): boolean {
    const { length } = this.#users;

    if (!length) {
      return false;
    }

    this.#setActive((this.#active + delta + length) % length);
    this.#element.children[this.#active].scrollIntoView({ block: 'nearest' });

    return true;
  }

  /** Shows the people for a query. */
  update(query: string): void {
    if (query === this.#query) {
      this.#place();

      return;
    }

    const hadUsers = this.#users.length > 0;

    this.#request?.abort();
    this.#query = query;

    // Until the new results are in, keep the people that still match.
    this.#users = this.#users.filter(({ name }) => matchName(name, query) > -1);

    if (this.#users.length) {
      this.#renderUsers();
    } else if (hadUsers || !couldBeName(query)) {
      // A message such as "No one found" stays until there is an answer, or it would flash.
      this.#hide();
    }

    void this.#load(query);
  }

  /** The people found for this exact query; empty when they are not in yet. */
  usersFor(query: string): MentionUser[] {
    return this.hasResultsFor(query) ? this.#users : [];
  }

  async #load(query: string): Promise<void> {
    const request = new AbortController(),
      { signal } = request;

    this.#request = request;
    this.#resultsFor = undefined;

    const searchingTimer = setTimeout(() => {
      if (!this.#users.length && couldBeName(query)) {
        this.#renderMessage(msg('Searching…', { id: 'sl.richTextEditor.mentionSearching' }));
      }
    }, SEARCHING_DELAY);
    signal.addEventListener('abort', () => clearTimeout(searchingTimer));

    try {
      await new Promise(resolve => setTimeout(resolve, LOAD_DELAY));

      if (signal.aborted) {
        return;
      }

      const users = await this.#options.load(query, { signal });

      if (!signal.aborted) {
        clearTimeout(searchingTimer);
        this.#showResults(query, users);
      }
    } catch (error) {
      if (!signal.aborted) {
        clearTimeout(searchingTimer);
        console.error('sl-rich-text-editor: unable to load the people to mention.', error);

        this.#users = [];

        if (couldBeName(query)) {
          this.#announce(
            this.#renderMessage(
              msg("Can't load people", { id: 'sl.richTextEditor.mentionError' }),
              true
            )
          );
        } else {
          this.#hide();
        }
      }
    }
  }

  #showResults(query: string, users: MentionUser[]): void {
    this.#active = 0;
    this.#resultsFor = query;
    this.#users = users;

    if (users.length) {
      this.#renderUsers();

      const count = users.length,
        status =
          count === 1
            ? msg('1 person found', { id: 'sl.richTextEditor.mentionResult' })
            : msg(str`${count} people found`, { id: 'sl.richTextEditor.mentionResults' });

      this.#context.setStatus(status);
      this.#announce(status);
    } else if (couldBeName(query)) {
      this.#announce(
        this.#renderMessage(msg('No one found', { id: 'sl.richTextEditor.mentionNoResults' }))
      );
    } else {
      this.#hide();
    }
  }

  /** Once typing pauses, so that a screen reader isn't interrupted by each key. */
  #announce(message: string): void {
    clearTimeout(this.#announceTimer);
    this.#announceTimer = setTimeout(() => {
      this.#announceTimer = ariaNotify(message);
    }, ANNOUNCE_DELAY);
  }

  #renderMessage(message: string, error = false): string {
    const element = document.createElement('div');

    element.className = 'sl-mention-message';
    element.toggleAttribute('data-error', error);
    element.textContent = message;

    this.#element.removeAttribute('role');
    this.#element.removeAttribute('aria-label');
    this.#element.replaceChildren(element);
    this.#view.dom.removeAttribute('aria-activedescendant');
    this.#view.dom.removeAttribute('aria-controls');
    this.#context.setStatus('');
    this.#show();

    return message;
  }

  #renderUsers(): void {
    this.#active = Math.min(this.#active, this.#users.length - 1);
    this.#element.role = 'listbox';
    this.#element.ariaLabel = msg('People', { id: 'sl.richTextEditor.mentionList' });
    this.#element.replaceChildren(...this.#users.map((user, i) => this.#createOption(user, i)));
    this.#view.dom.setAttribute('aria-controls', this.#id);
    this.#setActive(this.#active);
    this.#show();
  }

  #createOption(user: MentionUser, index: number): HTMLElement {
    const option = document.createElement('div'),
      avatar = this.#context.createElement('sl-avatar'),
      text = document.createElement('div'),
      name = document.createElement('div');

    option.className = 'sl-mention-option';
    option.id = `${this.#id}-${index}`;
    option.role = 'option';
    option.addEventListener('click', () => this.#options.onPick(user));
    option.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' && index !== this.#active) {
        this.#setActive(index);
      }
    });

    avatar.ariaHidden = 'true';
    avatar.displayName = user.name;
    avatar.imageOnly = true;
    avatar.pictureUrl = user.avatar;

    const query = this.#query?.trim() ?? '',
      start = matchName(user.name, query);

    if (query && start > -1) {
      const match = document.createElement('strong');

      match.textContent = user.name.slice(start, start + query.length);
      name.append(user.name.slice(0, start), match, user.name.slice(start + query.length));
    } else {
      name.textContent = user.name;
    }

    text.className = 'sl-mention-person';
    text.append(name);

    if (user.description) {
      const description = document.createElement('div');

      description.className = 'sl-mention-description';
      description.textContent = user.description;
      text.append(description);
    }

    option.append(avatar, text);

    return option;
  }

  #setActive(index: number): void {
    this.#active = index;

    Array.from(this.#element.children).forEach((option, i) => {
      option.ariaSelected = i === index ? 'true' : 'false';
    });
    this.#view.dom.setAttribute('aria-activedescendant', `${this.#id}-${index}`);
  }

  #show(): void {
    if (!this.open) {
      this.#element.showPopover();
    }

    this.#place();
  }

  #hide(): void {
    clearTimeout(this.#announceTimer);
    this.#active = 0;
    this.#anchor = undefined;
    this.#cleanup?.();
    this.#cleanup = undefined;
    this.#view.dom.removeAttribute('aria-activedescendant');
    this.#view.dom.removeAttribute('aria-controls');
    this.#context.setStatus('');

    if (this.open) {
      this.#element.hidePopover();
    }
  }

  /**
   * Puts the list below the `@`, or above it when there is no room. With a docked toolbar it fills
   * the width right above that toolbar.
   */
  #place(): void {
    if (!this.open) {
      return;
    }

    const toolbar = this.#context.getDockedToolbar();
    this.#element.toggleAttribute('data-docked', !!toolbar);

    const anchor = toolbar ?? this.#view.dom.querySelector('.sl-mention-query') ?? undefined;

    // ProseMirror may draw the query again while the user types.
    if (!anchor || anchor === this.#anchor) {
      return;
    }

    this.#cleanup?.();
    this.#anchor = anchor;
    this.#cleanup = toolbar
      ? this.#dockTo(toolbar)
      : positionPopover(this.#element, anchor, {
          offset: MARGIN / 2,
          position: 'bottom-start',
          viewportMargin: MARGIN
        });
  }

  #dockTo(toolbar: HTMLElement): () => void {
    const controller = new AbortController(),
      { signal } = controller,
      { style } = this.#element,
      vv = window.visualViewport;

    const position = (): void => {
      // Not the position of the toolbar from `getBoundingClientRect()`: when iOS Safari moves the
      // page up for the keyboard, that is not the same as the position for `position: fixed`.
      const left = vv?.offsetLeft ?? 0,
        top = (vv ? vv.offsetTop + vv.height : window.innerHeight) - toolbar.offsetHeight,
        width = vv?.width ?? window.innerWidth;

      style.insetBlockStart = `${top - MARGIN}px`;
      style.insetInlineStart = `${left + MARGIN}px`;
      style.inlineSize = `${width - 2 * MARGIN}px`;
      // Always leaves room for the line with the caret.
      style.maxBlockSize = `${(top - (vv?.offsetTop ?? 0)) / 2}px`;
    };

    position();
    vv?.addEventListener('resize', position, { signal });
    vv?.addEventListener('scroll', position, { signal });

    return () => {
      controller.abort();
      style.inlineSize = style.maxBlockSize = '';
    };
  }
}
