import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Announcer } from '@sl-design-system/announcer';
import { Button } from '@sl-design-system/button';
import { ButtonBar } from '@sl-design-system/button-bar';
import { Icon } from '@sl-design-system/icon';
import {
  type EventEmitter,
  EventsController,
  MediaController,
  event
} from '@sl-design-system/shared';
import { VisualViewportController } from '@sl-design-system/shared/controllers/visual-viewport.js';
import { type SlToggleEvent } from '@sl-design-system/shared/events.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import styles from './drawer.css' with { type: 'css' };
import { blockPage, lockScroll } from './page.js';

declare global {
  interface GlobalEventHandlersEventMap {
    command: Event; // Workaround for older TypeScript versions
  }

  interface HTMLElementTagNameMap {
    'sl-drawer': Drawer;
  }
}

/**
 * How the user can dismiss the drawer:
 *
 * - `any`: by pressing Escape, and by clicking outside the drawer
 * - `none`: only by an explicit action, such as the close button
 */
export type DrawerClosedBy = 'any' | 'none';

/** The edge of the viewport the drawer slides in from, on screens wider than 600px. */
export type DrawerPlacement = 'inline-start' | 'inline-end' | 'block-start' | 'block-end';

/** The focused element, drilling through open shadow roots. */
const deepActiveElement = (): HTMLElement | null => {
  let element = document.activeElement;

  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }

  return element instanceof HTMLElement ? element : null;
};

/**
 * A drawer that slides in from an edge of the viewport. On mobile it is a bottom sheet, which can
 * be dragged down to dismiss it.
 *
 * Open and close it with the `open` property, the `toggle()` method, or a button with `commandfor`
 * and one of the `--show-drawer`, `--hide-drawer` and `--toggle-drawer` commands.
 *
 * @csspart dialog - The dialog element
 * @csspart scroller - The scroll container that makes the sheet draggable on mobile
 * @csspart curtain - The area above the sheet on mobile
 * @csspart sheet - The visible surface that slides in
 * @csspart handle - The drag handle at the top of the sheet on mobile
 * @csspart header - The header with the heading and the close button
 * @csspart body - The scrollable container of the body content
 * @csspart footer - The footer, hidden when nothing is slotted into it
 * @cssprop --sl-drawer-size - The width of the drawer, or the height with a `block-*` placement; fits the content by default. Has no effect on mobile
 * @cssprop --sl-drawer-max-size - The maximum width of the drawer, or height with a `block-*` placement. Has no effect on mobile
 * @slot default - Body content for the drawer
 * @slot heading - The heading of the drawer, which also labels it
 * @slot footer - Footer content for the drawer, replacing the button bar
 * @slot buttonbar - Buttons for the button bar in the footer
 */
@localized()
export class Drawer extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-announcer': Announcer,
      'sl-button': Button,
      'sl-button-bar': ButtonBar,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Counts the animated closes, so only the latest one hides the popover. */
  #closes = 0;

  /** The furthest the pointer moved during a mouse drag, to tell a drag from a click. */
  #dragDistance = 0;

  /** The scroll position where the mouse drag started. */
  #dragScrollStart = 0;

  /** The vertical pointer position where the mouse drag started. */
  #dragStartY = 0;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, { command: this.#onCommand });

  /** Responsive behavior utility. The styles use the same breakpoint. */
  #media = new MediaController(this, {
    onChange: () => {
      if (this.open) {
        this.#scrollToOpen();
      }
    }
  });

  /** The element that had focus before the drawer opened. */
  #previouslyFocused: HTMLElement | null = null;

  /** Follows the size of the sheet, and of the scroll container when the keyboard opens. */
  #resizeObserver = new ResizeObserver(() => {
    this.scroller?.style.setProperty('--_sheet-size', `${this.sheet?.offsetHeight ?? 0}px`);

    // Safari on iOS does not fully snap back to the open position by itself
    if (this.open) {
      this.#scrollToOpen();
    }
  });

  /** Whether the drawer is closing because the sheet was dragged out of view. */
  #snapped = false;

  /** Keeps the drawer in the part of the page above the on-screen keyboard. */
  #visualViewport = new VisualViewportController(this, { target: () => this.dialog });

  /**
   * How the user can dismiss the drawer. With `none`, pressing Escape or clicking outside the
   * drawer does nothing, so make sure there is another way to close it.
   *
   * @default 'any'
   */
  @property({ attribute: 'closedby' }) closedBy?: DrawerClosedBy;

  /** @internal */
  @query('dialog') dialog?: HTMLDialogElement;

  /** @internal Whether anything is slotted into the footer. */
  @state() hasFooter = false;

  /**
   * Hides the backdrop of a drawer with `lock-scroll`, and keeps the rest of the page interactive.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'hide-backdrop', reflect: true }) hideBackdrop?: boolean;

  /**
   * Hides the close button in the header.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'hide-close-button' }) hideCloseButton?: boolean;

  /**
   * Makes the drawer modal while it is open: the page behind it does not scroll, is covered by a
   * backdrop and cannot be interacted with. By default, the page stays interactive.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'lock-scroll', reflect: true }) lockScroll?: boolean;

  /**
   * Whether the drawer is open.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) open?: boolean;

  /** The edge of the viewport the drawer slides in from. On mobile, this is always the bottom. */
  @property({ reflect: true }) placement: DrawerPlacement = 'inline-end';

  /** @internal */
  @query('[part="scroller"]') scroller?: HTMLElement;

  /** @internal */
  @query('[part="sheet"]') sheet?: HTMLElement;

  /** @internal Emits when the drawer opens or closes; the detail is the new open state. */
  @event({ name: 'sl-toggle' }) toggleEvent!: EventEmitter<SlToggleEvent<boolean>>;

  override connectedCallback(): void {
    super.connectedCallback();

    // The browser hides the popover when the drawer is moved in the DOM, so show it again
    if (this.hasUpdated && this.open) {
      this.#sync();
    }
  }

  override disconnectedCallback(): void {
    this.#resizeObserver.disconnect();
    this.#stopDragging();
    blockPage(this, false);
    lockScroll(this, false);

    if (this.dialog) {
      this.#stopClosing(this.dialog);
    }

    this.#previouslyFocused = null;

    super.disconnectedCallback();
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    // Being open from the start is not a change
    changes.delete('open');

    if (this.open) {
      this.#sync();
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (
      changes.has('closedBy') ||
      changes.has('hideBackdrop') ||
      changes.has('lockScroll') ||
      changes.has('open')
    ) {
      this.#sync();
    }

    if (changes.has('open') && !!changes.get('open') !== !!this.open) {
      this.toggleEvent.emit(!!this.open);
    }
  }

  override render(): TemplateResult {
    const closeLabel = msg('Close', { id: 'sl.common.close' });

    return html`
      <dialog
        @toggle=${this.#onToggle}
        aria-modal=${this.#modal ? 'true' : 'false'}
        part="dialog"
        popover=${this.closedBy === 'none' ? 'manual' : 'auto'}
        tabindex="-1">
        <div @scrollend=${this.#onScrollEnd} part="scroller">
          <div @click=${this.#onCurtainClick} aria-hidden="true" part="curtain"></div>
          <div part="sheet">
            <button
              @click=${this.#onHandleClick}
              @mousedown=${this.#onDragStart}
              aria-label=${closeLabel}
              part="handle">
              <span></span>
            </button>
            <header part="header">
              <slot @slotchange=${this.#onHeadingSlotChange} name="heading"></slot>
              ${
                this.hideCloseButton
                  ? nothing
                  : html`
                      <sl-button
                        @click=${this.#onCloseClick}
                        aria-label=${closeLabel}
                        class="sl-close"
                        fill="ghost">
                        <sl-icon name="xmark"></sl-icon>
                      </sl-button>
                    `
              }
            </header>
            <div part="body">
              <slot></slot>
            </div>
            <footer ?hidden=${!this.hasFooter} part="footer">
              <slot @slotchange=${this.#onFooterSlotChange} name="footer">
                <sl-button-bar align="end">
                  <slot @slotchange=${this.#onFooterSlotChange} name="buttonbar"></slot>
                </sl-button-bar>
              </slot>
            </footer>
          </div>
          <div aria-hidden="true" class="snap-open"></div>
        </div>
        ${
          // The announcer of the page is inert while the drawer is modal
          this.#modal ? html`<sl-announcer></sl-announcer>` : nothing
        }
      </dialog>
    `;
  }

  /** Toggle the drawer. Pass `true` to open the drawer, or `false` to close it. */
  toggle(force?: boolean): void {
    this.open = force ?? !this.open;
  }

  #onCloseClick(): void {
    this.toggle(false);
  }

  #onCommand(event: Event & { command?: string }): void {
    switch (event.command) {
      case '--show-drawer':
        this.toggle(true);
        break;
      case '--hide-drawer':
        this.toggle(false);
        break;
      case '--toggle-drawer':
        this.toggle();
        break;
    }
  }

  /** On mobile, the curtain is what is outside the drawer. */
  #onCurtainClick(): void {
    if (this.closedBy !== 'none') {
      this.toggle(false);
    }
  }

  #onDragEnd = (): void => {
    this.#stopDragging();

    // Chrome only snaps to the nearest snap point after the next scroll, so scroll to where we are.
    // It ends at the open position, or at the closed position, and `#onScrollEnd` handles that.
    this.scroller?.scrollTo({ top: this.scroller.scrollTop, behavior: 'smooth' });

    // Already at the closed position, so there will not be another `scrollend`
    this.#onScrollEnd();
  };

  #onDragMove = (event: MouseEvent): void => {
    const delta = event.clientY - this.#dragStartY;

    this.#dragDistance = Math.max(this.#dragDistance, Math.abs(delta));
    this.scroller?.scrollTo({ top: this.#dragScrollStart - delta, behavior: 'instant' });
  };

  /** Touch scrolls the container, and so drags the sheet, natively; a mouse does not. */
  #onDragStart(event: MouseEvent): void {
    if (!this.scroller || !this.#media.mobile) {
      return;
    }

    this.#dragDistance = 0;
    this.#dragScrollStart = this.scroller.scrollTop;
    this.#dragStartY = event.clientY;

    // Turns off snapping, so the sheet follows the pointer
    this.scroller.toggleAttribute('data-dragging', true);

    document.addEventListener('mousemove', this.#onDragMove);
    document.addEventListener('mouseup', this.#onDragEnd);
  }

  #onFooterSlotChange(): void {
    const slots = this.renderRoot.querySelectorAll<HTMLSlotElement>(
      'slot[name="footer"], slot[name="buttonbar"]'
    );

    this.hasFooter = Array.from(slots).some(slot => slot.assignedElements().length > 0);
  }

  #onHandleClick(event: MouseEvent): void {
    // Dragging ends with a click as well. A click by keyboard has no detail, and is never a drag.
    if (event.detail === 0 || this.#dragDistance <= 5) {
      this.toggle(false);
    }
  }

  #onHeadingSlotChange(event: Event & { target: HTMLSlotElement }): void {
    const elements = event.target.assignedElements();

    // The heading is in the light DOM, where `aria-labelledby` cannot reach it
    if (this.dialog) {
      this.dialog.ariaLabelledByElements = elements.length ? elements : null;
    }
  }

  #onScrollEnd(): void {
    if (
      this.open &&
      this.#media.mobile &&
      this.scroller?.scrollTop === 0 &&
      !this.scroller.hasAttribute('data-dragging')
    ) {
      this.#snapped = true;
      this.toggle(false);
    }
  }

  /**
   * Follow the popover when the browser closes it. This looks at the current state rather than that
   * of the event, since changing `closedby` closes and reopens the popover.
   */
  #onToggle(): void {
    const open = !!this.dialog?.matches(':popover-open');

    // While closing with an animation, the popover is still shown on purpose
    if (open !== !!this.open && !(open && this.dialog?.hasAttribute('data-closing'))) {
      this.open = open;
    }

    if (!open) {
      // This runs before `updated()`; focus cannot return to a page that is still inert
      blockPage(this, false);
      this.#resizeObserver.disconnect();
      this.#visualViewport.disconnect();
      this.#restoreFocus();
    }
  }

  /** Whether the drawer blocks the rest of the page. */
  get #modal(): boolean {
    return !!this.open && !!this.lockScroll && !this.hideBackdrop;
  }

  /** Whether the element is in the drawer, also when it is in the shadow root of a component. */
  #containsFocus(element: HTMLElement): boolean {
    let node: Node | null = element;
    while (node && node !== this) {
      node = node instanceof ShadowRoot ? node.host : node.parentNode;
    }

    return node === this;
  }

  /**
   * Return focus to where it was before the drawer opened, unless the user already moved it: when
   * clicking on a field closes the drawer, the field should keep the focus.
   */
  #restoreFocus(): void {
    const active = deepActiveElement();

    if (!active || active === document.body || this.#containsFocus(active)) {
      this.#previouslyFocused?.focus();
    }

    this.#previouslyFocused = null;
  }

  /**
   * Hide the popover. Without support for `overlay` (Safari and Firefox), the popover leaves the
   * top layer right away, so there the sheet has to slide out before hiding the popover.
   */
  #hidePopover(dialog: HTMLDialogElement): void {
    // There is nothing left to animate after the sheet was dragged out of view
    dialog.toggleAttribute('data-snapped', this.#snapped);

    if (!this.#snapped && !CSS.supports('overlay', 'auto')) {
      dialog.toggleAttribute('data-closing', true);

      // Leave out other animations: one that repeats forever would keep the drawer from closing
      const animations = dialog.getAnimations({ subtree: true }).filter(animation => {
          const { pseudoElement, target } = animation.effect as KeyframeEffect;

          return (
            animation instanceof CSSTransition &&
            (pseudoElement === '::backdrop' || (target as Element).matches('[part="sheet"]'))
          );
        }),
        close = ++this.#closes;

      if (animations.length) {
        dialog.inert = true;

        void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
          // The drawer may have been opened again in the meantime
          if (close === this.#closes) {
            if (dialog.matches(':popover-open')) {
              dialog.hidePopover();
            }

            this.#stopClosing(dialog);
          }
        });

        return;
      }
    }

    dialog.hidePopover();
    this.#stopClosing(dialog);
  }

  /** Scroll the sheet into view on mobile; the animation is done by the sheet itself. */
  #scrollToOpen(): void {
    requestAnimationFrame(() => {
      if (this.#media.mobile) {
        this.scroller?.scrollTo({ top: this.scroller.scrollHeight, behavior: 'instant' });
      }
    });
  }

  #stopClosing(dialog: HTMLDialogElement): void {
    this.#closes++;

    dialog.inert = false;
    dialog.removeAttribute('data-closing');
  }

  #stopDragging(): void {
    document.removeEventListener('mousemove', this.#onDragMove);
    document.removeEventListener('mouseup', this.#onDragEnd);

    this.scroller?.removeAttribute('data-dragging');
  }

  /** Bring the popover and the page in line with the properties. */
  #sync(): void {
    // `disconnectedCallback` released the page; `connectedCallback` syncs when the drawer is back
    if (!this.isConnected) {
      return;
    }

    // Focus returns to the page when hiding the popover; the page must not be inert at that point
    if (!this.#modal) {
      blockPage(this, false);
    }

    this.#syncPopover();
    blockPage(this, this.#modal);
    lockScroll(this, !!this.open && !!this.lockScroll);
  }

  #syncPopover(): void {
    const dialog = this.dialog;
    if (!dialog) {
      return;
    }

    const closing = dialog.hasAttribute('data-closing'),
      shown = dialog.matches(':popover-open');

    if (shown && !closing && !this.open) {
      this.#hidePopover(dialog);
      this.#restoreFocus();
    } else if (this.open && (!shown || closing)) {
      this.#stopClosing(dialog);
      dialog.removeAttribute('data-snapped');

      this.#previouslyFocused ??= deepActiveElement();

      // Another modal drawer may have made this one inert, and then it cannot get focus
      blockPage(this, this.#modal);

      if (!shown) {
        dialog.showPopover();
      }

      this.#visualViewport.observe();
      this.#resizeObserver.observe(this.scroller!);
      this.#resizeObserver.observe(this.sheet!);

      // Focus the drawer instead of its first button, so screen readers announce the drawer
      dialog.focus();

      this.#scrollToOpen();
    } else if (!shown) {
      this.#stopClosing(dialog);
    }

    this.#snapped = false;
  }
}
