import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import { ButtonBar } from '@sl-design-system/button-bar';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, EventsController, event } from '@sl-design-system/shared';
import { MediaQueryController } from '@sl-design-system/shared/controllers/media-query.js';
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
      'sl-button': Button,
      'sl-button-bar': ButtonBar,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** When the user last pressed Escape or clicked outside the drawer. */
  #cancelled = -Infinity;

  /** Counts the animated closes, so only the latest one hides the drawer. */
  #closes = 0;

  /** The furthest the pointer moved during a mouse drag, to tell a drag from a click. */
  #dragDistance = 0;

  /** The scroll position where the mouse drag started. */
  #dragScrollStart = 0;

  /** The vertical pointer position where the mouse drag started. */
  #dragStartY = 0;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    command: this.#onCommand,
    'sl-media-query-change': this.#onMediaQueryChange
  });

  /** Responsive behavior utility. The styles use the same breakpoint. */
  #media = new MediaQueryController(this);

  /** Whether the drawer blocks the rest of the page. This is decided when it opens. */
  #modal = false;

  /** The element that had focus before a drawer that is not modal opened. */
  #previouslyFocused: HTMLElement | null = null;

  /** Follows the size of the sheet, and of the scroll container when the keyboard opens. */
  #resizeObserver = new ResizeObserver(() => {
    this.scroller?.style.setProperty('--_sheet-size', `${this.sheet?.offsetHeight ?? 0}px`);

    // Safari on iOS does not fully snap back to the open position by itself
    if (this.open) {
      this.#scrollToOpen();
    }
  });

  /** Keeps the page from scrolling while the drawer is open, in WebKit only. */
  #scrollLock?: CSSStyleSheet;

  /** Whether the sheet was scrolled into view since the drawer opened. */
  #scrolledToOpen = false;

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
   * Hides the backdrop of a drawer with `lock-scroll`, and keeps the rest of the page interactive,
   * so the page can still scroll too. Changing this while the drawer is open has no effect until it
   * opens again.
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
   * backdrop and cannot be interacted with. By default, the page stays interactive. Changing this
   * while the drawer is open has no effect until it opens again.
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

    // `disconnectedCallback` hid the drawer; show it again when it was only moved in the DOM
    if (this.hasUpdated && this.open) {
      this.#sync();
    }
  }

  override disconnectedCallback(): void {
    this.#stopDragging();
    this.#release();

    if (this.dialog) {
      this.#close(this.dialog);
    }

    super.disconnectedCallback();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('open') && this.open) {
      this.#modal = !!this.lockScroll && !this.hideBackdrop;
    }
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    // Being open from the start is not a change
    changes.delete('open');

    if (this.open) {
      // The `slotchange` event is too late: the drawer needs its name when it gets the focus
      this.#updateLabel();
      this.#sync();
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('open')) {
      this.#sync();

      if (!!changes.get('open') !== !!this.open) {
        this.toggleEvent.emit(!!this.open);
      }
    }
  }

  override render(): TemplateResult {
    const closeLabel = msg('Close', { id: 'sl.common.close' });

    return html`
      <dialog
        @cancel=${this.#onCancel}
        @close=${this.#onClose}
        aria-modal=${this.#modal ? 'true' : 'false'}
        autofocus
        closedby=${this.closedBy === 'none' ? 'none' : 'any'}
        part="dialog"
        popover="manual"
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
              <slot @slotchange=${this.#updateLabel} name="heading"></slot>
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
      </dialog>
    `;
  }

  /** Toggle the drawer. Pass `true` to open the drawer, or `false` to close it. */
  toggle(force?: boolean): void {
    // Clicking the button that toggles the drawer also counts as clicking outside, which closes the
    // drawer just before the click; on a touch screen that can take a moment. Do not open it again.
    const cancelled = performance.now() - this.#cancelled < 300;

    this.open = force ?? (!this.open && !cancelled);
  }

  /** The user pressed Escape or clicked outside the drawer. */
  #onCancel(event: Event): void {
    // A file input inside the drawer has a `cancel` event as well, and that one bubbles
    if (event.target !== this.dialog) {
      return;
    }

    // The browser would close the dialog without the animation
    event.preventDefault();

    if (this.closedBy !== 'none') {
      this.#cancelled = performance.now();
      this.toggle(false);
    }
  }

  /** Follow the dialog when the browser closes it, for example with `<form method="dialog">`. */
  #onClose(): void {
    // This event is late, so the drawer may have been opened again or removed in the meantime
    if (this.isConnected && !this.dialog?.open) {
      this.toggle(false);
    }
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

  #onMediaQueryChange(): void {
    if (this.open) {
      this.#scrollToOpen();
    }
  }

  #onScrollEnd(): void {
    // Safari also emits this for the initial position, before the sheet is scrolled into view
    if (
      this.open &&
      this.#scrolledToOpen &&
      this.#media.mobile &&
      this.scroller?.scrollTop === 0 &&
      !this.scroller.hasAttribute('data-dragging')
    ) {
      this.#snapped = true;
      this.toggle(false);
    }
  }

  #close(dialog: HTMLDialogElement): void {
    this.#closes++;

    this.#closeDialog(dialog);

    if (dialog.matches(':popover-open')) {
      dialog.hidePopover();
    }

    dialog.inert = false;
    dialog.removeAttribute('data-closing');
  }

  /**
   * Close the dialog and return the focus. The browser does that for a modal drawer. Otherwise,
   * browsers differ, and the focus should stay where it is when the user already moved it: clicking
   * on a field closes the drawer, but that field should keep the focus.
   */
  #closeDialog(dialog: HTMLDialogElement): void {
    const active = deepActiveElement(),
      moved = active && active !== document.body && !this.#containsFocus(active);

    dialog.close();

    if (this.#previouslyFocused) {
      (moved ? active : this.#previouslyFocused).focus();
      this.#previouslyFocused = null;
    }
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
   * Without support for `overlay` (Safari and Firefox), the dialog leaves the top layer right away,
   * so there the sheet has to slide out before closing the dialog.
   */
  #hide(dialog: HTMLDialogElement): void {
    this.#release();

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
        if (!this.#modal) {
          // Return the focus right away; the popover keeps the drawer visible
          this.#closeDialog(dialog);
        }

        dialog.inert = true;

        void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
          // The drawer may have been opened again in the meantime
          if (close === this.#closes) {
            this.#close(dialog);
          }
        });

        return;
      }
    }

    this.#close(dialog);
  }

  /**
   * Keep the page from scrolling, in WebKit only. Other browsers do that with `overscroll-behavior`
   * in the styles, but WebKit ignores it on an element that has nothing to scroll, like the
   * backdrop. A stylesheet of its own, so it does not matter in which order overlays close.
   *
   * Remove this, and `#unlockScroll()`, when all supported versions of Safari have the fix for
   * https://bugs.webkit.org/show_bug.cgi?id=243452
   */
  #lockScroll(): void {
    // This cannot be feature detected. Unlike the user agent, the vendor is the same in every
    // WebKit browser, including the web view of an iOS app.
    if (this.#scrollLock || !navigator.vendor.startsWith('Apple')) {
      return;
    }

    this.#scrollLock = new CSSStyleSheet();
    this.#scrollLock.replaceSync('html { overflow: hidden !important; }');
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, this.#scrollLock];
  }

  /** Stop everything that is only needed while the drawer is open. */
  #release(): void {
    this.#resizeObserver.disconnect();
    this.#visualViewport.disconnect();

    this.#unlockScroll();
  }

  /** Scroll the sheet into view on mobile; the animation is done by the sheet itself. */
  #scrollToOpen(): void {
    requestAnimationFrame(() => {
      if (this.#media.mobile) {
        this.scroller?.scrollTo({ top: this.scroller.scrollHeight, behavior: 'instant' });
      }

      this.#scrolledToOpen = true;
    });
  }

  #show(dialog: HTMLDialogElement): void {
    // It may still be closing in the other mode
    if (dialog.matches(':modal') !== this.#modal) {
      this.#close(dialog);
    }

    this.#closes++;
    this.#scrolledToOpen = false;

    dialog.inert = false;
    dialog.removeAttribute('data-closing');
    dialog.removeAttribute('data-snapped');

    if (this.#modal) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      this.#previouslyFocused = deepActiveElement();
      dialog.show();
      dialog.focus();

      // Only for the top layer; the dialog takes care of `closedby`
      if (!dialog.matches(':popover-open')) {
        dialog.showPopover();
      }
    }

    if (this.#modal) {
      this.#lockScroll();
    }

    this.#visualViewport.observe();
    this.#resizeObserver.observe(this.scroller!);
    this.#resizeObserver.observe(this.sheet!);

    // Focus the drawer instead of its first button, so screen readers announce the drawer
    dialog.focus();

    this.#scrollToOpen();
  }

  #stopDragging(): void {
    document.removeEventListener('mousemove', this.#onDragMove);
    document.removeEventListener('mouseup', this.#onDragEnd);

    this.scroller?.removeAttribute('data-dragging');
  }

  /** Bring the dialog in line with the `open` property. */
  #sync(): void {
    // `connectedCallback` syncs when the drawer is back
    if (!this.dialog || !this.isConnected) {
      return;
    }

    if (this.open) {
      this.#show(this.dialog);
    } else {
      this.#hide(this.dialog);
    }

    this.#snapped = false;
  }

  /** Let the page scroll again; see `#lockScroll()`. */
  #unlockScroll(): void {
    if (this.#scrollLock) {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        sheet => sheet !== this.#scrollLock
      );
      this.#scrollLock = undefined;
    }
  }

  /** The heading is in the light DOM, where `aria-labelledby` cannot reach it. */
  #updateLabel(): void {
    const elements = this.renderRoot
      .querySelector<HTMLSlotElement>('slot[name="heading"]')
      ?.assignedElements();

    if (this.dialog) {
      this.dialog.ariaLabelledByElements = elements?.length ? elements : null;
    }
  }
}
