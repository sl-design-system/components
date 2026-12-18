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
 * area. The visible compact bar is 72px high at the top of that area and 64px high after scrolling;
 * the desktop layout stays 72px high. Height and padding transition smoothly unless reduced motion
 * is preferred. The host preserves its original space in the page to avoid moving content when the
 * bar shrinks. Consumers should set scroll padding on the scroll area so in-page targets are not
 * hidden behind the sticky bar.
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

  #layoutFrame?: number;
  #mutationObserver = new MutationObserver(() => this.#scheduleLayout());
  #observedElements = new Map<Element, number | undefined>();
  #resizeObserver = new ResizeObserver(entries => {
    let widthChanged = false;

    for (const entry of entries) {
      const width = entry.borderBoxSize[0]?.inlineSize ?? entry.contentRect.width;

      if (this.#observedElements.get(entry.target) !== width) {
        this.#observedElements.set(entry.target, width);
        widthChanged = true;
      }
    }

    // Height-only changes during the sticky transition do not affect the content fit.
    if (widthChanged) {
      this.#scheduleLayout();
    }
  });
  #scrollElement?: Element;
  #scrollTarget?: Element | Document;

  /** @internal Whether the navigation slot has content. */
  @state() private hasNavigation = false;

  /** The accessible name of the navigation landmark. */
  @property({ attribute: 'navigation-label' }) navigationLabel?: string;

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

  #onResize = (): void => {
    this.#scheduleLayout();
  };

  #onScroll = (): void => {
    if (this.#scrollElement && this.#scrollElement.scrollTop > 0) {
      this.elementInternals.states.add('scrolled');
    } else {
      this.elementInternals.states.delete('scrolled');
    }
  };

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

  #updateLayout(): void {
    const bar = this.renderRoot.querySelector<HTMLElement>('[part="bar"]');

    if (!bar || !bar.getBoundingClientRect().width) {
      return;
    }

    // Measure the real desktop content, including currently hidden slots, without cloning controls.
    // Restore the final layout synchronously so the measurement layout is never painted.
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

  #observeScroll(): void {
    const document = this.ownerDocument,
      root = this.getRootNode();
    let parent: Element | null =
      this.assignedSlot ?? this.parentElement ?? (root instanceof ShadowRoot ? root.host : null);

    // Match the sticky containing block, including ancestors outside shadow roots.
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
