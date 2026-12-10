import { faChevronRight } from '@fortawesome/pro-regular-svg-icons';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import { Icon } from '@sl-design-system/icon';
import { type CSSResultGroup, LitElement, type TemplateResult, html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './nav-item.css' with { type: 'css' };

Icon.register(faChevronRight);

/** Anchors the active indicator of an expanded item to its active child item. */
const ANCHOR_STYLES = `
  doc-nav-item:has(> doc-nav-item[active])::part(active) {
    position-anchor: --active;
  }
  doc-nav-item > doc-nav-item[active]::part(leaf) {
    anchor-name: --active;
  }
`;

/** The document and shadow roots that already have the anchor styles. */
const styledRoots = new WeakSet<Node>();

export class NavItem extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static styles: CSSResultGroup = styles;

  /** Whether this is the active/current page. */
  @property({ type: Boolean, reflect: true }) active?: boolean;

  /** @internal Whether this item has child nav items. */
  @state() expandable = false;

  /** The display text for this nav item. */
  @property() heading?: string;

  /** The URL this item links to. */
  @property() href?: string;

  /** The icon name (for top-level items). */
  @property({ reflect: true }) icon?: string;

  /** @internal The nesting level (0-based), computed from DOM. */
  @state() level = 0;

  /** Whether the children are expanded. */
  @property({ type: Boolean, reflect: true }) open?: boolean;

  /** The aria-current value of the link: "page" when this is the current page. */
  get #current(): 'page' | undefined {
    return this.active ? 'page' : undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.#addAnchorStyles();

    // Compute nesting level by counting ancestor nav-item elements
    let level = 0,
      parent = this.parentElement;

    while (parent) {
      if (parent.localName === this.localName) {
        level++;
      }
      parent = parent.parentElement;
    }

    this.level = level;
    this.dataset.level = String(level);
    this.style.setProperty('--nav-level', String(level));

    // Pre-detect expandability from light DOM children
    this.expandable = !!this.querySelector(this.localName);
  }

  override render(): TemplateResult {
    // An item with its own page has a separate button to expand it, so expanding doesn't
    // require following the link; a summary can't hold both a link and a button.
    if (this.expandable && this.href) {
      return html`
        <div class="row">
          ${this.icon ? html`<sl-icon name=${this.icon}></sl-icon>` : nothing}
          <a
            @keydown=${this.#onLinkKeydown}
            aria-current=${ifDefined(this.#current)}
            href=${this.href}
            >${this.heading}</a
          >
          <sl-button
            @click=${this.#onToggleClick}
            aria-controls="subtree"
            aria-expanded=${this.open ? 'true' : 'false'}
            aria-label=${`${this.heading} group`}
            class="toggle"
            fill="ghost"
            size="sm">
            <sl-icon
              class="chevron"
              name="far-chevron-right"
              size="xs"
              aria-hidden="true"></sl-icon>
          </sl-button>
        </div>
        <div class="subtree" id="subtree">
          <span part="active"></span>
          <slot @slotchange=${this.#onSlotChange}></slot>
        </div>
      `;
    }

    if (this.expandable) {
      return html`
        <details ?open=${this.open} @toggle=${this.#onToggle}>
          <summary>
            ${this.icon ? html`<sl-icon name=${this.icon}></sl-icon>` : nothing}
            <span class="label">${this.heading}</span>
            <sl-icon class="chevron" name="far-chevron-right" size="xs"></sl-icon>
          </summary>
          <div class="subtree">
            <span part="active"></span>
            <slot @slotchange=${this.#onSlotChange}></slot>
          </div>
        </details>
      `;
    }

    return html`
      <a
        @keydown=${this.#onLinkKeydown}
        href=${ifDefined(this.href)}
        aria-current=${ifDefined(this.active ? 'page' : undefined)}
        part="leaf">
        ${this.icon ? html`<sl-icon name=${this.icon}></sl-icon>` : nothing} ${this.heading}
      </a>
      <slot @slotchange=${this.#onSlotChange}></slot>
    `;
  }

  /**
   * Adds the styles that anchor the active indicator to the active item, once per document or
   * shadow root: they style across nav items, so they can't live in the shadow DOM of one item.
   */
  #addAnchorStyles(): void {
    const root = this.getRootNode();
    if (styledRoots.has(root)) {
      return;
    }

    const style = document.createElement('style');
    style.textContent = ANCHOR_STYLES;

    if (root instanceof ShadowRoot) {
      root.append(style);
    } else {
      document.head.append(style);
    }

    styledRoots.add(root);
  }

  /**
   * Links only follow Enter, but people expect Space to work too instead of scrolling the page. The
   * arrow keys expand and collapse the item from its link too.
   */
  #onLinkKeydown(event: KeyboardEvent & { target: HTMLAnchorElement }): void {
    if (event.key === ' ') {
      event.preventDefault();
      event.target.click();
      return;
    } else if (!this.expandable) {
      return;
    }

    const rtl = getComputedStyle(this).direction === 'rtl',
      expandKey = rtl ? 'ArrowLeft' : 'ArrowRight',
      collapseKey = rtl ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === expandKey && !this.open) {
      event.preventDefault();
      this.open = true;
    } else if (event.key === collapseKey && this.open) {
      event.preventDefault();
      this.open = false;
    }
  }

  #onSlotChange(event: Event & { target: HTMLSlotElement }): void {
    const children = event.target.assignedElements({ flatten: true });

    this.expandable = children.some(child => child.localName === this.localName);
  }

  #onToggleClick(): void {
    this.open = !this.open;
  }

  #onToggle(event: Event & { target: HTMLDetailsElement }): void {
    this.open = event.target.open;
  }
}
