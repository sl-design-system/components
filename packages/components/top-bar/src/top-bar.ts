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
 * implement their actions. When the desktop content no longer fits in the available width, the
 * compact state is set. Consumers can use it to switch navigation links for a menu and adjust
 * identity and utilities content. There is no viewport breakpoint. Empty slots do not reserve
 * space. The bar sticks to the top of its nearest scroll area. Consumers should set scroll padding
 * on the scroll area so in-page targets are not hidden behind the sticky bar. In the compact
 * layout, scroll-driven height changes animate unless reduced motion is requested.
 *
 * Content and size changes update the layout automatically. Changes inside a hidden slotted
 * component's shadow root cannot be observed; call refresh() after that component finishes
 * rendering.
 *
 * Use one top bar as the page banner, outside other landmarks. Tab and Shift+Tab follow the visible
 * slot order: identity, navigation, utilities on desktop; navigation, identity, utilities in
 * compact layouts. Hidden content is excluded from keyboard navigation and the accessibility tree.
 * The shell does not use toolbar arrow-key navigation or change the focus behavior of slotted
 * controls. Consumers must give icon-only controls accessible names, keep their focus indicators
 * visible. Use navigationLabel to distinguish this navigation landmark from other navigation
 * landmarks on the page. The navigation scroll area reserves space for outward focus rings using
 * the theme's focus-ring width and default outline offset.
 *
 * @slot identity - Identity content, such as a product logo.
 * @slot navigation - Navigation content, such as desktop links and a compact menu.
 * @slot utilities - Utility content, such as a school selector, search, notifications and profile.
 *
 * @csspart bar - The bar containing all slots.
 * @csspart navigation - The navigation landmark containing the navigation slot.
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
    this.elementInternals.states.delete('scroll-transition');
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
      <div
        part="bar"
        @transitionend=${this.#onTransitionFinished}
        @transitioncancel=${this.#onTransitionFinished}>
        <slot name="identity" @slotchange=${this.#onSlotchange}></slot>
        <nav
          aria-label=${this.navigationLabel ?? msg('Primary navigation', { id: 'sl.topBar.navigation' })}
          ?hidden=${!this.hasNavigation}
          part="navigation">
          <slot name="navigation" @slotchange=${this.#onSlotchange}></slot>
        </nav>
        <slot name="utilities" @slotchange=${this.#onSlotchange}></slot>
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
  #onScroll = (event?: Event): void => {
    const scrolled = !!this.#scrollElement && this.#scrollElement.scrollTop > 0;

    if (scrolled === this.elementInternals.states.has('scrolled')) {
      return;
    }

    if (
      event &&
      this.elementInternals.states.has('compact') &&
      this.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: no-preference)').matches
    ) {
      this.elementInternals.states.add('scroll-transition');
    } else {
      this.elementInternals.states.delete('scroll-transition');
    }

    if (scrolled) {
      this.elementInternals.states.add('scrolled');
    } else {
      this.elementInternals.states.delete('scrolled');
    }

    const bar = this.renderRoot.querySelector<HTMLElement>('[part="bar"]');
    if (bar && this.elementInternals.states.has('scroll-transition')) {
      this.#finishScrollTransition(bar);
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

  /** Stops enabling transitions once the scroll-driven height transition has finished. */
  #onTransitionFinished(event: TransitionEvent): void {
    const bar = event.currentTarget;

    if (
      event.target === bar &&
      bar instanceof HTMLElement &&
      (event.propertyName === 'height' || event.propertyName === 'block-size')
    ) {
      this.#finishScrollTransition(bar);
    }
  }

  #finishScrollTransition(bar: HTMLElement): void {
    requestAnimationFrame(() => {
      if (
        this.isConnected &&
        !bar
          .getAnimations()
          .some(
            animation =>
              animation instanceof CSSTransition &&
              (animation.transitionProperty === 'height' ||
                animation.transitionProperty === 'block-size')
          )
      ) {
        this.elementInternals.states.delete('scroll-transition');
      }
    });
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
   * Chooses the compact layout when desktop controls, padding and margins no longer fit.
   * Temporarily measures identity and navigation at their content widths instead of their grid
   * widths, including hidden desktop controls, without cloning them. Restores the final layout
   * synchronously so the measurement layout is never painted.
   */
  #updateLayout(): void {
    const bar = this.renderRoot.querySelector<HTMLElement>('[part="bar"]');

    if (!bar || !bar.getBoundingClientRect().width) {
      return;
    }

    const wasCompact = this.elementInternals.states.has('compact');
    this.elementInternals.states.delete('compact');
    bar.setAttribute('data-measuring', '');

    const style = getComputedStyle(bar),
      items = Array.from(bar.children).filter(item => getComputedStyle(item).display !== 'none'),
      requiredWidth =
        parseFloat(style.paddingLeft) +
        parseFloat(style.paddingRight) +
        items.reduce((width, item) => {
          const itemStyle = getComputedStyle(item);
          return (
            width +
            item.getBoundingClientRect().width +
            parseFloat(itemStyle.marginLeft) +
            parseFloat(itemStyle.marginRight)
          );
        }, 0);

    const compact = requiredWidth > bar.getBoundingClientRect().width,
      navigation = bar.querySelector('nav')!,
      identity = bar.querySelector('slot[name="identity"]')!;

    bar.removeAttribute('data-measuring');

    if (compact !== wasCompact) {
      this.elementInternals.states.delete('scroll-transition');
    }

    if (compact) {
      this.elementInternals.states.add('compact');
    }

    if (compact && navigation.previousElementSibling === identity) {
      bar.insertBefore(navigation, identity);
    } else if (!compact && identity.previousElementSibling === navigation) {
      bar.insertBefore(identity, navigation);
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
