import { localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { ShortcutController } from '@sl-design-system/shared';
import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { repeat } from 'lit/directives/repeat.js';
import { type DialogToggleEvent, patchModalDialogs } from './modal.js';
import { type NotificationButton } from './notification-button.js';
import styles from './notification-stack.css' with { type: 'css' };
import { Notification, type NotificationStore } from './notification-store.js';
import { NotificationElement, type SlNotificationCloseEvent } from './notification.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-notification-stack': NotificationStack;
  }
}

export type NotificationStackPosition =
  | 'top-start'
  | 'top-center'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-center'
  | 'bottom-end';

/** Whether to follow modal dialogs into the top layer, see `followDialogs`. */
export type NotificationStackFollowDialogs = 'true' | 'false' | 'patch';

/** The time after which an expanded stack collapses, once pointer and focus have left. */
const COLLAPSE_DELAY = 400;

/** The time a notification takes to animate out. */
const LEAVE_DURATION = 200;

/** The space to keep between the stack and the notification button. */
const BUTTON_GAP = 16;

/**
 * The space to keep around a notification that is scrolled into view: clear of the faded edges of a
 * part (`--sl-size-400`), so it is fully visible.
 */
const SCROLL_PADDING = 32;

/** How long to keep a notification in view; a bit longer than the transitions in the stack. */
const REVEAL_DURATION = 300;

/** The number of card edges shown behind the front notification of a collapsed pile. */
const MAX_EDGES = 2;

/** The number of notifications shown when expanded on a small screen. */
const MAX_VISIBLE_SMALL = 2;

/** Notifications that have already been announced; announce once, never again when moving. */
const announced = new WeakSet<Notification>();

/** All connected stacks; used to decide whether a stack needs to be inserted automatically. */
const stacks = new Set<NotificationStack>();

/** Whether the shortcut hint has been announced in this session. */
let shortcutHintAnnounced = false;

/**
 * Where notifications live. There is one stack per document, inserted automatically the first time
 * `Notification.add()` is called. It is a `popover="manual"`, so it sits in the top layer above
 * sticky headers and z-index fights, and it is always the last element in `body`: the last stop in
 * the tab order.
 *
 * With more than one notification on screen, they collapse into a pile with the newest in front;
 * hovering the pile, focus or a click opens it. Errors and notifications with an action are never
 * piled; hovering those leaves the pile alone, so they don't move while you reach for them.
 *
 * The stack never covers the notification button; when there isn't enough room for all
 * notifications, they scroll.
 *
 * When a modal dialog opens, the stack moves into that dialog and shows itself again, so the
 * notifications stay visible _and_ usable above the backdrop. The notification manager is the
 * exception: while it is open, the stack hides, so it doesn't cover the list. When the manager
 * closes, the notifications that are still active show again.
 *
 * Every new notification is announced with `ariaNotify()`. Browsers without it need the
 * `@github/arianotify-polyfill`.
 *
 * ```html
 * <sl-notification-stack position="bottom-end"></sl-notification-stack>
 * ```
 *
 * @csspart persistent - The container of the notifications that don't time out.
 * @csspart pile - The container of the notifications that time out.
 * @csspart more - The "N more · View all" button.
 * @cssstate expanded - The pile is expanded.
 * @cssstate small - The viewport is narrower than 600px.
 */
@localized()
export class NotificationStack extends ScopedElementsMixin(ElementInternalsMixin(LitElement)) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-notification': NotificationElement
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Timer for collapsing the pile. */
  #collapseTimer?: ReturnType<typeof setTimeout>;

  /** Whether focus is inside the stack. */
  #focused = false;

  /** Where the stack normally lives, while it is inside a modal dialog. */
  #home: { parent: Node; next: Node | null } | null = null;

  /** Whether the pointer is over the pile. */
  #hovered = false;

  /** The notification that last had focus; it is the tab stop. */
  #lastFocused?: NotificationElement;

  /** Notifications that are animating out, with the timer that removes them. */
  #leaving = new Map<Notification, ReturnType<typeof setTimeout>>();

  /** The dialog of the notification manager, while it is open; the stack is hidden meanwhile. */
  #manager?: HTMLDialogElement;

  /** Open modal dialogs, oldest first. */
  #modals: HTMLDialogElement[] = [];

  /** Whether the stack is being moved; guards the lifecycle callbacks. */
  #moving = false;

  /** Keeps the stack the last element in `body`. */
  #observer = new MutationObserver(() => this.#keepLast());

  /** All notifications that are rendered, in the order they were added. */
  #rendered: Notification[] = [];

  /** The pending frame for updating the insets. */
  #insetsFrame?: number;

  /** The pending frame for keeping a notification in view. */
  #revealFrame?: number;

  /** The element that had focus before focus moved into the stack. */
  #returnFocus?: HTMLElement;

  #shortcut = new ShortcutController(this);

  /** The small screen media query. */
  #small = matchMedia('(width < 600px)');

  /** The store the stack is listening to. */
  #subscribed?: NotificationStore;

  /** @internal Whether the pile is expanded. */
  @state() @cssState() expanded = false;

  /** @internal Whether the viewport is narrow. */
  @state() @cssState() small = this.#small.matches;

  /**
   * Whether to follow modal dialogs into the top layer. SL dialogs and native dialogs in the light
   * DOM are followed by default. Use `patch` to also follow dialogs in (closed) shadow roots of
   * third-party components, by wrapping `HTMLDialogElement.prototype.showModal`; this patches a
   * global, so it is opt-in.
   *
   * @default 'true'
   */
  @property({ attribute: 'follow-dialogs' }) followDialogs?: NotificationStackFollowDialogs;

  /**
   * The id of the `<sl-notification-button>` the "View all" button opens. Without it, the first
   * notification button in the document that shows the same store is used. The "View all" button is
   * only shown when there is a notification button to open.
   */
  @property() button?: string;

  /**
   * The maximum number of notifications shown when the pile is expanded.
   *
   * @default 5
   */
  @property({ type: Number, attribute: 'max-visible' }) maxVisible?: number;

  /**
   * Where the notifications appear on screen. Under 600px wide the stack is always full width at
   * the bottom.
   *
   * @default 'bottom-end'
   */
  @property({ reflect: true }) position?: NotificationStackPosition;

  /**
   * The key that moves focus to the newest notification, and back again.
   *
   * @default 'F8'
   */
  @property() shortcut?: string;

  /** The store this stack shows. Defaults to the document's store. */
  @property({ attribute: false }) store: NotificationStore = Notification.store;

  /** Whether there are notifications on screen. */
  get hasNotifications(): boolean {
    return this.#rendered.length > 0;
  }

  /** Whether the stack should be shown: it has notifications and the manager is closed. */
  get #visible(): boolean {
    return this.hasNotifications && !this.#manager;
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.elementInternals.role = 'region';

    if (!this.hasAttribute('popover')) {
      this.setAttribute('popover', 'manual');
    }

    if (this.#moving) {
      return;
    }

    stacks.add(this);

    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('keydown', this.#onKeydown);

    document.addEventListener('sl-dialog-toggle', this.#onDialogToggle);
    document.addEventListener('toggle', this.#onToggle, true);
    window.addEventListener('resize', this.#onViewportChange);
    window.addEventListener('scroll', this.#onViewportChange, { capture: true, passive: true });
    this.#small.addEventListener('change', this.#onSmallChange);

    this.#observer.observe(document.body, { childList: true });
    this.#subscribe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();

    if (this.#moving) {
      return;
    }

    if (this.#modals.length) {
      // The dialog was removed while open (framework unmount, no 'close'): don't go down with it
      queueMicrotask(() => this.#closed(this.#modals.at(-1)!));
      return;
    }

    stacks.delete(this);

    this.removeEventListener('focusin', this.#onFocusIn);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.removeEventListener('keydown', this.#onKeydown);

    document.removeEventListener('sl-dialog-toggle', this.#onDialogToggle);
    document.removeEventListener('toggle', this.#onToggle, true);
    window.removeEventListener('resize', this.#onViewportChange);
    window.removeEventListener('scroll', this.#onViewportChange, { capture: true });
    this.#small.removeEventListener('change', this.#onSmallChange);

    this.#observer.disconnect();
    this.#unsubscribe();

    cancelAnimationFrame(this.#insetsFrame ?? 0);
    cancelAnimationFrame(this.#revealFrame ?? 0);
    this.#insetsFrame = undefined;

    clearTimeout(this.#collapseTimer);
    this.#leaving.forEach(timer => clearTimeout(timer));
    this.#leaving.clear();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    // Set on every update, so it follows changes of the locale
    this.elementInternals.ariaLabel = msg('Notifications', { id: 'sl.notification.title' });

    if (changes.has('store') && this.isConnected) {
      this.#subscribe();
    }

    if (!this.hasUpdated || changes.has('shortcut')) {
      this.#shortcut.bind({ [this.shortcut ?? 'F8']: this.#onShortcut });
    }

    if (changes.has('followDialogs') && this.followDialogs === 'patch') {
      patchModalDialogs();
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    this.#updatePopover();
    this.#updateInsets();
    this.#keepFocus();
    this.#updateTabIndexes();
    this.renderRoot.querySelectorAll('[part="persistent"], [part="pile"]').forEach(part => {
      this.#updateEdges(part);
    });

    if (changes.has('expanded')) {
      // Stay with the notification that has focus, or show the newest ones
      if (this.#focused) {
        this.#reveal(this.#lastFocused);
      } else {
        this.#revealNewest();
      }
    }
  }

  override render(): TemplateResult {
    const isLeaving = (n: Notification): boolean => this.#leaving.has(n),
      persistent = this.#rendered.filter(n => n.persistent),
      timed = this.#rendered.filter(n => !n.persistent),
      // Notifications that are animating out don't count; the next one takes their place right away
      staying = timed.filter(n => !isLeaving(n)),
      front = staying.at(-1),
      maxVisible = this.small ? MAX_VISIBLE_SMALL : (this.maxVisible ?? 5),
      hidden = this.expanded ? Math.max(0, staying.length - maxVisible) : 0,
      edges = this.expanded ? 0 : Math.min(MAX_EDGES, staying.length - 1);

    return html`
      <div @scroll=${this.#onScroll} ?hidden=${!persistent.length} part="persistent">
        ${repeat(
          persistent,
          n => n.id,
          n => this.#renderNotification(n, false)
        )}
      </div>
      <div
        @pointerenter=${this.#onPointerEnter}
        @pointerleave=${this.#onPointerLeave}
        @scroll=${this.#onScroll}
        ?hidden=${!timed.length}
        part="pile">
        ${
          hidden > 0 && this.#findButton()
            ? html`
                <button @click=${this.#onViewAll} part="more" type="button">
                  ${msg(str`${hidden} more · View all`, { id: 'sl.notification.moreViewAll' })}
                </button>
              `
            : nothing
        }
        ${repeat(
          timed,
          n => n.id,
          (n, index) => {
            const isFront = n === front,
              visible = isLeaving(n) || (this.expanded ? staying.indexOf(n) >= hidden : isFront);

            return this.#renderNotification(n, !visible, !isFront || this.expanded, index * 2);
          }
        )}
        ${
          // The edges of the cards behind the front one; always rendered, so they can animate
          front
            ? html`
                <div
                  @click=${this.#onEdgeClick}
                  aria-hidden="true"
                  class=${classMap({ edges: true, 'has-edges': edges > 0 })}
                  style="order: ${timed.indexOf(front) * 2 - 1}">
                  ${Array.from({ length: MAX_EDGES }).map(
                    (_, i) => html`
                      <div
                        class=${classMap({ edge: true, off: i < MAX_EDGES - edges })}
                        style="--_inset: ${MAX_EDGES - i}"></div>
                    `
                  )}
                </div>
              `
            : nothing
        }
      </div>
    `;
  }

  /** Expands the pile. */
  expand(): void {
    clearTimeout(this.#collapseTimer);
    this.expanded = true;
  }

  /** Collapses the pile. */
  collapse(): void {
    clearTimeout(this.#collapseTimer);
    this.expanded = false;
  }

  #renderNotification(
    notification: Notification,
    hidden: boolean,
    suspended = false,
    order?: number
  ): TemplateResult {
    return html`
      <sl-notification
        @sl-close=${this.#onClose}
        .notification=${notification}
        .suspended=${suspended}
        class=${classMap({ leaving: this.#leaving.has(notification) })}
        data-id=${notification.id}
        style=${order === undefined ? nothing : `order: ${order}`}
        ?hidden=${hidden}></sl-notification>
    `;
  }

  #announce(notification: Notification): void {
    if (announced.has(notification)) {
      return;
    }

    announced.add(notification);

    const parts = [notification.label, notification.description];
    if (notification.action) {
      parts.push(
        `${msg('Has action', { id: 'sl.notification.hasAction' })}: ${notification.action.label}`
      );
    }

    if (!shortcutHintAnnounced) {
      shortcutHintAnnounced = true;

      parts.push(
        msg(str`Press ${this.shortcut ?? 'F8'} to go to notifications.`, {
          id: 'sl.notification.shortcutHint'
        })
      );
    }

    const text = parts.filter(Boolean).join('. '),
      // While the stack is hidden behind the manager, announce in the manager: the rest is inert
      target = (this.#manager ?? this) as Element & {
        ariaNotify?(text: string, options?: { priority?: 'normal' | 'high' }): void;
      };

    target.ariaNotify?.(text, { priority: notification.variant === 'error' ? 'high' : 'normal' });
  }

  /** Synchronizes the rendered notifications with the active ones in the store. */
  #sync = (): void => {
    const active = this.store.active;

    this.#rendered.forEach(n => {
      if (!active.includes(n) && !this.#leaving.has(n)) {
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.#leaving.set(
          n,
          setTimeout(
            () => {
              this.#leaving.delete(n);
              this.#rendered = this.#rendered.filter(r => r !== n);
              this.requestUpdate();
            },
            reduced ? 0 : LEAVE_DURATION
          )
        );
      }
    });

    const added = active.filter(n => !this.#rendered.includes(n));
    this.#rendered = [...this.#rendered, ...added];

    this.requestUpdate();

    if (added.length) {
      void this.updateComplete.then(() => {
        added.forEach(n => this.#announce(n));

        // Show the newest notifications, unless the user is busy with another one
        if (!this.#focused && !this.#hovered) {
          this.#revealNewest();
        }
      });
    }
  };

  #subscribe(): void {
    if (this.#subscribed === this.store) {
      return;
    }

    this.#unsubscribe();
    this.#subscribed = this.store;
    this.#subscribed.addEventListener('change', this.#sync);
    this.#sync();
  }

  #unsubscribe(): void {
    this.#subscribed?.removeEventListener('change', this.#sync);
    this.#subscribed = undefined;
  }

  #updatePopover(): void {
    if (!this.isConnected || this.#moving) {
      return;
    }

    const open = this.matches(':popover-open');

    if (this.#visible && !open) {
      this.showPopover();
    } else if (!this.#visible && open) {
      this.hidePopover();
      this.collapse();
    }
  }

  /**
   * Keeps the stack clear of the notification button: when the button is above or below the stack,
   * the stack only uses the space on the largest side of the button.
   */
  #updateInsets(): void {
    if (!this.matches(':popover-open')) {
      return;
    }

    const stack = this.getBoundingClientRect(),
      button = this.#findButton()?.getBoundingClientRect(),
      height = window.innerHeight;

    let start = '',
      end = '';

    if (
      button?.width &&
      button.bottom > 0 &&
      button.top < height &&
      button.left < stack.right + BUTTON_GAP &&
      button.right > stack.left - BUTTON_GAP
    ) {
      if (button.top > height - button.bottom) {
        end = `${height - button.top + BUTTON_GAP}px`;
      } else {
        start = `${button.bottom + BUTTON_GAP}px`;
      }
    }

    this.style.setProperty('--_clear-start', start);
    this.style.setProperty('--_clear-end', end);
  }

  /** Scrolls the notifications into view, and keeps them there while the stack is animating. */
  #reveal(...notifications: Array<NotificationElement | undefined>): void {
    cancelAnimationFrame(this.#revealFrame ?? 0);

    const until = performance.now() + REVEAL_DURATION,
      step = (): void => {
        notifications.forEach(notification => {
          const container = notification?.parentElement;
          if (!notification || !container) {
            return;
          }

          const { top, bottom } = notification.getBoundingClientRect(),
            rect = container.getBoundingClientRect(),
            above = top - rect.top - SCROLL_PADDING,
            below = bottom - rect.bottom + SCROLL_PADDING;

          if (above < 0) {
            container.scrollTop += above;
          } else if (below > 0) {
            container.scrollTop += Math.min(above, below);
          }
        });

        this.renderRoot.querySelectorAll('[part="persistent"], [part="pile"]').forEach(part => {
          this.#updateEdges(part);
        });

        if (performance.now() < until) {
          this.#revealFrame = requestAnimationFrame(step);
        }
      };

    step();
  }

  /** Marks the edges of a part that have more notifications beyond them, so they fade out. */
  #updateEdges(container: Element): void {
    const { clientHeight, scrollHeight, scrollTop } = container,
      // In a reversed column, scrolling starts at the bottom and goes up with negative values
      reversed = getComputedStyle(container).flexDirection === 'column-reverse',
      min = reversed ? clientHeight - scrollHeight : 0,
      max = reversed ? 0 : scrollHeight - clientHeight;

    container.toggleAttribute('data-more-above', scrollTop > min + 1);
    container.toggleAttribute('data-more-below', scrollTop < max - 1);
  }

  /** Shows the newest error (or notification with an action) and the front of the pile. */
  #revealNewest(): void {
    this.#reveal(
      this.#findNotification(this.#rendered.filter(n => n.persistent).at(-1)),
      this.#frontNotification()
    );
  }

  #findNotification(notification?: Notification): NotificationElement | undefined {
    return (
      this.renderRoot.querySelector<NotificationElement>(`[data-id="${notification?.id}"]`) ??
      undefined
    );
  }

  /** The notification in front of the pile: the newest one that times out. */
  #frontNotification(): NotificationElement | undefined {
    return this.#findNotification(
      this.#rendered.filter(n => !n.persistent && !this.#leaving.has(n)).at(-1)
    );
  }

  /** Moves focus on when the notification that has it was dismissed, by the user or by code. */
  #keepFocus(): void {
    const active = this.shadowRoot?.activeElement;

    if (
      !(active instanceof NotificationElement) ||
      !active.notification ||
      !this.#leaving.has(active.notification)
    ) {
      return;
    }

    // To the next notification, or back to where it was when none are left
    const notifications = this.#visibleNotifications(true),
      staying = this.#visibleNotifications(),
      index = notifications.indexOf(active),
      next = staying.find(n => notifications.indexOf(n) > index) ?? staying.at(-1);

    if (next) {
      next.tabIndex = 0;
      next.focus();
    } else {
      this.#restoreFocus();
    }
  }

  /** One tab stop: the notification that last had focus, or the newest one. */
  #updateTabIndexes(): void {
    const notifications = this.#visibleNotifications(),
      current =
        notifications.find(n => n === this.#lastFocused) ??
        notifications.find(n => n.notification === this.store.active.at(-1)) ??
        notifications.at(-1);

    notifications.forEach(n => (n.tabIndex = n === current ? 0 : -1));
  }

  /**
   * The visible notifications, in visual order from top to bottom. Notifications that are animating
   * out are only included when asked for.
   */
  #visibleNotifications(includeLeaving = false): NotificationElement[] {
    return Array.from(
      this.renderRoot.querySelectorAll<NotificationElement>('sl-notification:not([hidden])')
    )
      .filter(n => includeLeaving || !n.notification || !this.#leaving.has(n.notification))
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  }

  #collapseSoon(): void {
    clearTimeout(this.#collapseTimer);

    this.#collapseTimer = setTimeout(() => {
      if (!this.#focused && !this.#hovered) {
        this.collapse();
      }
    }, COLLAPSE_DELAY);
  }

  #onClose(event: SlNotificationCloseEvent): void {
    // The event is composed: inside a modal dialog it would look like the dialog itself has closed
    event.stopPropagation();

    // Don't wait for the next update when the user closes it
    if (event.detail.reason === 'user') {
      this.#keepFocus();
    }
  }

  #onDialogClose = (event: Event): void => {
    const dialog = event.currentTarget as HTMLDialogElement;

    // The event is queued; ignore it when the dialog has been opened again in the meantime
    if (!dialog.open) {
      this.#closed(dialog);
    }
  };

  #onEdgeClick(): void {
    this.expand();
  }

  #onFocusIn = (event: FocusEvent): void => {
    if (!this.#focused) {
      const from = event.relatedTarget as HTMLElement | null;

      if (from && !this.contains(from)) {
        this.#returnFocus = from;
      }
    }

    const notification = event
      .composedPath()
      .find((el): el is NotificationElement => el instanceof NotificationElement);

    if (notification) {
      this.#lastFocused = notification;
    }

    this.#focused = true;
    this.expand();
    this.#reveal(notification);
  };

  #onFocusOut = (event: FocusEvent): void => {
    const to = event.relatedTarget as Node | null;

    if (!to || (!this.contains(to) && !this.shadowRoot?.contains(to))) {
      this.#focused = false;
      this.#collapseSoon();
    }
  };

  #onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const notifications = this.#visibleNotifications(),
        active = this.shadowRoot?.activeElement,
        index = notifications.findIndex(n => n === active || n.contains(active as Node));

      if (index === -1) {
        return;
      }

      event.preventDefault();

      const next =
        notifications[
          event.key === 'ArrowDown'
            ? Math.min(notifications.length - 1, index + 1)
            : Math.max(0, index - 1)
        ];

      this.#lastFocused = next;
      notifications.forEach(n => (n.tabIndex = n === next ? 0 : -1));
      next.focus();
    } else if (event.key === 'Escape' && this.expanded) {
      event.preventDefault();
      this.collapse();
    }
  };

  #onDialogToggle = (event: DialogToggleEvent): void => {
    if (this.followDialogs === 'false') {
      return;
    }

    const { dialog, open } = event.detail;

    // The manager shows all notifications already; hide the stack instead of covering the list
    if (this.#isManager(dialog)) {
      this.#manager = open ? dialog : undefined;
      this.#updatePopover();
      return;
    }

    if (open && dialog.matches(':modal')) {
      // When it was closed and opened again, it is now on top of the stack; move in again
      this.#modals = this.#modals.filter(d => d !== dialog);
      this.#opened(dialog);
    } else if (!open) {
      this.#closed(dialog);
    }
  };

  #onPointerEnter = (): void => {
    this.#hovered = true;
    this.expand();
  };

  #onPointerLeave = (): void => {
    this.#hovered = false;
    this.#collapseSoon();
  };

  #onScroll(event: Event & { target: HTMLElement }): void {
    this.#updateEdges(event.target);
  }

  #onShortcut = (event: KeyboardEvent): void => {
    if (!this.#visible) {
      return;
    }

    event.preventDefault();

    if (this.#focused) {
      this.#restoreFocus();
    } else {
      let active = document.activeElement;
      while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
      }

      this.#returnFocus = active instanceof HTMLElement ? active : undefined;

      const newest = this.renderRoot.querySelector<NotificationElement>(
        `[data-id="${this.store.active.at(-1)?.id}"]`
      );

      if (newest) {
        newest.tabIndex = 0;
        newest.focus();
      }
    }
  };

  #onSmallChange = (): void => {
    this.small = this.#small.matches;
  };

  #onViewportChange = (): void => {
    if (!this.hasNotifications) {
      return;
    }

    this.#insetsFrame ??= requestAnimationFrame(() => {
      this.#insetsFrame = undefined;
      this.#updateInsets();
    });
  };

  /** Native dialogs in the light DOM; `toggle` doesn't bubble, so this is a capturing listener. */
  #onToggle = (event: Event): void => {
    const dialog = event.target;

    if (this.followDialogs === 'false' || !(dialog instanceof HTMLDialogElement)) {
      return;
    }

    if (dialog.matches(':modal')) {
      this.#opened(dialog);
    } else {
      this.#closed(dialog);
    }
  };

  #findButton(): NotificationButton | undefined {
    if (this.button) {
      return (document.getElementById(this.button) as NotificationButton | null) ?? undefined;
    }

    return Array.from(document.querySelectorAll('sl-notification-button')).find(
      button => button.store === this.store
    );
  }

  /** Whether the dialog is the one of the notification manager of this stack's button. */
  #isManager(dialog: HTMLDialogElement): boolean {
    const button = this.#findButton();

    return !!button?.shadowRoot && dialog.getRootNode() === button.shadowRoot;
  }

  #onViewAll(): void {
    this.collapse();
    void this.#findButton()?.show();
  }

  #restoreFocus(): void {
    const target = this.#returnFocus;
    this.#returnFocus = undefined;

    if (target?.isConnected) {
      target.focus();
    } else {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
  }

  #opened(dialog: HTMLDialogElement): void {
    if (this.#modals.includes(dialog)) {
      return;
    }

    this.#modals.push(dialog);
    dialog.addEventListener('close', this.#onDialogClose);

    this.#moveInto(dialog);
  }

  #closed(dialog: HTMLDialogElement): void {
    if (!this.#modals.includes(dialog)) {
      return;
    }

    dialog.removeEventListener('close', this.#onDialogClose);

    this.#modals = this.#modals.filter(d => d !== dialog && d.isConnected && d.open);
    this.#moveInto(this.#modals.at(-1) ?? null);
  }

  /** Moves the stack into the given dialog, or back home, and shows it again so it is topmost. */
  #moveInto(dialog: HTMLDialogElement | null): void {
    this.#moving = true;

    if (dialog) {
      this.#home ??= { parent: this.parentNode ?? document.body, next: this.nextSibling };
      dialog.append(this);
    } else if (this.#home) {
      const { parent, next } = this.#home;

      parent.insertBefore(this, next?.parentNode === parent ? next : null);
      this.#home = null;
    }

    // Removing a node hides its popover; showing it again puts it above the dialog
    if (this.matches(':popover-open')) {
      this.hidePopover();
    }

    if (this.#visible) {
      this.showPopover();
    }

    this.#moving = false;
  }

  /** Keeps the stack the last element in `body`, so it is the last stop in the tab order. */
  #keepLast(): void {
    if (
      this.#moving ||
      this.#focused ||
      this.#modals.length ||
      this.parentElement !== document.body
    ) {
      return;
    }

    // Other stacks may come after this one; they would keep trading places otherwise
    let next = this.nextElementSibling;
    while (next?.matches('sl-notification-stack')) {
      next = next.nextElementSibling;
    }

    if (!next) {
      return;
    }

    this.#moving = true;
    document.body.append(this);

    if (this.#visible) {
      this.showPopover();
    }

    this.#moving = false;
  }
}

// Insert a stack automatically when a notification is added to the default store and no stack shows it
Notification.store.addEventListener('add', () => {
  if (
    !Array.from(stacks).some(stack => stack.store === Notification.store) &&
    customElements.get('sl-notification-stack')
  ) {
    document.body.append(document.createElement('sl-notification-stack'));
  }
});
