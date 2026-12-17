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
 * implement their actions. At viewport widths of 900px or less, the menu slot is shown and the
 * navigation and school-selector slots are hidden. Empty slots do not reserve space. The bar sticks
 * to the top of its nearest scroll area. On mobile and tablet it is 56px high at the top of that
 * area and 48px high after scrolling; desktop stays 64px high. Its original space in the page is
 * preserved to avoid moving the content when the bar shrinks. Consumers should set scroll padding
 * on the scroll area so in-page targets are not hidden behind the sticky bar.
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
 * @cssState scrolled - The nearest scroll area has been scrolled down.
 */
@localized()
export class TopBar extends ElementInternalsMixin(LitElement) {
  static override styles: CSSResultGroup = styles;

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
      }
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();

    this.#scrollTarget?.removeEventListener('scroll', this.#onScroll);
    this.#scrollElement = undefined;
    this.#scrollTarget = undefined;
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
