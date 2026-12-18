import { localized, msg } from '@lit/localize';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { type CSSResultGroup, LitElement, type TemplateResult, html } from 'lit';
import { property, state } from 'lit/decorators.js';
import styles from './top-bar.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-top-bar': TopBar;
  }
}

/**
 * A responsive shell for product navigation and account actions.
 *
 * The shell has a banner role. Its slots contain consumer-supplied components; the shell does not
 * implement their actions. When the desktop content no longer fits in the available width, the menu
 * slot is shown and the navigation and school-selector slots are hidden. There is no viewport
 * breakpoint. Empty slots do not reserve space. The bar sticks to the top of its nearest scroll
 * area. Consumers should set scroll padding on the scroll area so in-page targets are not hidden
 * behind the sticky bar.
 *
 * Content and size changes update the layout automatically. Changes inside a hidden slotted
 * component's shadow root cannot be observed; call refresh() after that component finishes
 * rendering.
 *
 * Use one top bar as the page banner, outside other landmarks. Tab and Shift+Tab follow the visible
 * slot order: menu, logo, navigation, school-selector, search, notifications, profile. Hidden slots
 * are excluded from keyboard navigation and the accessibility tree. The shell does not use toolbar
 * arrow-key navigation or change the focus behavior of slotted controls. Consumers must give
 * icon-only controls accessible names, keep their focus indicators visible, and provide compact
 * navigation through the menu slot. Use navigationLabel to distinguish this navigation landmark
 * from other navigation landmarks on the page. The navigation scroll area reserves space for
 * outward focus rings using the theme's focus-ring width and default outline offset.
 *
 * @slot logo - The product logo, optionally linked to the product home.
 * @slot menu - The menu trigger, shown only in the compact layout.
 * @slot navigation - Navigation links, shown only in the desktop layout.
 * @slot school-selector - The school selector, shown only in the desktop layout.
 * @slot search - The search action.
 * @slot notifications - The notifications action.
 * @slot profile - The profile or avatar menu.
 *
 * @csspart bar - The bar containing all slots.
 * @csspart navigation - The navigation landmark containing the navigation links.
 * @cssState compact - The desktop content does not fit in the available width.
 * @cssState scrolled - The nearest scroll area has been scrolled down.
 */
@localized()
export class TopBar extends ElementInternalsMixin(LitElement) {
  static override styles: CSSResultGroup = styles;

  /** Pending animation frame used to batch layout measurements and cancel them on disconnect. */
  #layoutFrame?: number;

  /** Watches slotted content for changes that can affect its required width. */
  #mutationObserver = new MutationObserver(() => this.#scheduleLayout());

  /** Observed elements and their last inline sizes; undefined means no size has been reported yet. */
  #observedElements = new Map<Element, number | undefined>();

  /** Schedules content-fit checks on width changes, ignoring animated height changes. */
  #resizeObserver = new ResizeObserver(entries => {
    let widthChanged = false;

    for (const entry of entries) {
      const width = entry.borderBoxSize[0]?.inlineSize ?? entry.contentRect.width;

      if (this.#observedElements.get(entry.target) !== width) {
        this.#observedElements.set(entry.target, width);
        widthChanged = true;
      }
    }

    if (widthChanged) {
      this.#scheduleLayout();
    }
  });

  /** The nearest sticky scroll container, whose scrollTop determines the scrolled state. */
  #scrollElement?: Element;

  /** Scroll event source: the document for page scrolling, otherwise the scroll container itself. */
  #scrollTarget?: Element | Document;

  /** @internal Whether navigation contains elements or non-whitespace text and needs a landmark. */
  @state() private hasNavigation = false;

  /** The navigation landmark's accessible name; defaults to the localized "Primary navigation". */
  @property({ attribute: 'navigation-label' }) navigationLabel?: string;

  /** Initializes banner semantics and starts observing layout and scrolling after slots render. */
  override connectedCallback(): void {
    super.connectedCallback();

    this.elementInternals.role = 'banner';

    void this.updateComplete.then(() => {
      if (this.isConnected) {
        this.#observeScroll();
        this.#observeSizes();
        this.#mutationObserver.observe(this, {
          attributes: true,
          characterData: true,
          childList: true,
          subtree: true
        });
        this.ownerDocument.fonts.addEventListener('loadingdone', this.#onResize);
        this.#updateLayout();
      }
    });
  }

  /** Cancels pending measurements and releases observers and listeners when the bar is detached. */
  override disconnectedCallback(): void {
    super.disconnectedCallback();

    this.#scrollTarget?.removeEventListener('scroll', this.#onScroll);
    this.#scrollElement = undefined;
    this.#scrollTarget = undefined;
    this.#mutationObserver.disconnect();
    this.#resizeObserver.disconnect();
    this.#observedElements.clear();
    this.ownerDocument.fonts.removeEventListener('loadingdone', this.#onResize);

    if (this.#layoutFrame !== undefined) {
      cancelAnimationFrame(this.#layoutFrame);
      this.#layoutFrame = undefined;
    }
  }

  /** Keeps all slotted controls mounted so responsive changes preserve their state and listeners. */
  override render(): TemplateResult {
    return html`
      <div part="bar">
        <slot name="menu" @slotchange=${this.#onSlotchange}></slot>
        <slot name="logo" @slotchange=${this.#onSlotchange}></slot>
        <nav
          aria-label=${this.navigationLabel ?? msg('Primary navigation', { id: 'sl.topBar.navigation' })}
          ?hidden=${!this.hasNavigation}
          part="navigation">
          <slot name="navigation" @slotchange=${this.#onSlotchange}></slot>
        </nav>
        <div class="spacer"></div>
        <slot name="school-selector" @slotchange=${this.#onSlotchange}></slot>
        <slot name="search" @slotchange=${this.#onSlotchange}></slot>
        <slot name="notifications" @slotchange=${this.#onSlotchange}></slot>
        <slot name="profile" @slotchange=${this.#onSlotchange}></slot>
      </div>
    `;
  }

  /**
   * Schedules a content-fit check for the next animation frame. Call after a hidden slotted
   * component finishes rendering changes inside its shadow root, which the bar cannot observe.
   *
   * @example
   *   schoolAvatar.displayName = 'New school';
   *   await schoolAvatar.updateComplete;
   *   topBar.refresh();
   */
  refresh(): void {
    this.#scheduleLayout();
  }

  /** Rechecks content fit when font loading can change the width of slotted text. */
  #onResize = (): void => {
    this.#scheduleLayout();
  };

  /** Updates the scrolled state from the first scroll pixel, independently of the bar's position. */
  #onScroll = (): void => {
    if (this.#scrollElement && this.#scrollElement.scrollTop > 0) {
      this.elementInternals.states.add('scrolled');
    } else {
      this.elementInternals.states.delete('scrolled');
    }
  };

  /** Marks populated slots for layout and updates the navigation landmark, ignoring whitespace. */
  #onSlotchange(event: Event): void {
    const slot = event.currentTarget;

    if (slot instanceof HTMLSlotElement) {
      const filled = slot
        .assignedNodes({ flatten: true })
        .some(node => node.nodeType === Node.ELEMENT_NODE || !!node.textContent?.trim());

      slot.toggleAttribute('data-filled', filled);

      if (slot.name === 'navigation') {
        this.hasNavigation = filled;
      }

      this.#scheduleLayout();
    }
  }

  /** Keeps resize observations in sync with the host and currently assigned slot elements. */
  #observeSizes(): void {
    const elements = new Set<Element>([
      this,
      ...Array.from(this.renderRoot.querySelectorAll('slot')).flatMap(slot =>
        slot.assignedElements({ flatten: true })
      )
    ]);

    for (const element of this.#observedElements.keys()) {
      if (!elements.has(element)) {
        this.#resizeObserver.unobserve(element);
        this.#observedElements.delete(element);
      }
    }

    for (const element of elements) {
      if (!this.#observedElements.has(element)) {
        this.#observedElements.set(element, undefined);
        this.#resizeObserver.observe(element);
      }
    }
  }

  /** Coalesces content and size changes into one layout measurement per animation frame. */
  #scheduleLayout(): void {
    if (!this.isConnected || this.#layoutFrame !== undefined) {
      return;
    }

    this.#layoutFrame = requestAnimationFrame(() => {
      this.#layoutFrame = undefined;
      this.#observeSizes();
      this.#updateLayout();
    });
  }

  /**
   * Chooses the compact layout when desktop controls, padding, margins and gaps no longer fit. The
   * flexible spacer contributes only its surrounding gaps, not its expanded width. Temporarily
   * measures the real desktop controls, including hidden ones, without cloning them. Restores the
   * final layout synchronously so the measurement layout is never painted.
   */
  #updateLayout(): void {
    const bar = this.renderRoot.querySelector<HTMLElement>('[part="bar"]');

    if (!bar || !bar.getBoundingClientRect().width) {
      return;
    }

    this.elementInternals.states.delete('compact');

    const style = getComputedStyle(bar),
      items = Array.from(bar.children).filter(item => getComputedStyle(item).display !== 'none'),
      requiredWidth =
        parseFloat(style.paddingLeft) +
        parseFloat(style.paddingRight) +
        parseFloat(style.columnGap) * Math.max(0, items.length - 1) +
        items.reduce((width, item) => {
          const itemStyle = getComputedStyle(item);
          return (
            width +
            (item.classList.contains('spacer') ? 0 : item.getBoundingClientRect().width) +
            parseFloat(itemStyle.marginLeft) +
            parseFloat(itemStyle.marginRight)
          );
        }, 0);

    if (requiredWidth > bar.getBoundingClientRect().width) {
      this.elementInternals.states.add('compact');
    }
  }

  /**
   * Finds the sticky scroll container across assigned slots and shadow roots, falling back to page
   * scrolling. Reads scrollTop from the container but listens on the document for root scrolls.
   */
  #observeScroll(): void {
    const document = this.ownerDocument,
      root = this.getRootNode();
    let parent: Element | null =
      this.assignedSlot ?? this.parentElement ?? (root instanceof ShadowRoot ? root.host : null);

    while (parent && parent !== document.body && parent !== document.documentElement) {
      if (/(auto|scroll|hidden|overlay)/.test(getComputedStyle(parent).overflowY)) {
        break;
      }

      const root = parent.getRootNode();
      parent =
        parent.assignedSlot ??
        parent.parentElement ??
        (root instanceof ShadowRoot ? root.host : null);
    }

    this.#scrollElement =
      parent && parent !== document.body && parent !== document.documentElement
        ? parent
        : (document.scrollingElement ?? document.documentElement);
    this.#scrollTarget =
      this.#scrollElement === document.scrollingElement ? document : this.#scrollElement;
    this.#scrollTarget.addEventListener('scroll', this.#onScroll, { passive: true });
    this.#onScroll();
  }
}
