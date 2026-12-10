import { faChevronDown } from '@fortawesome/pro-regular-svg-icons';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import { Icon } from '@sl-design-system/icon';
import { type CSSResultGroup, LitElement, type TemplateResult, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './nav-group.css' with { type: 'css' };

Icon.register(faChevronDown);

export class NavGroup extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static styles: CSSResultGroup = styles;

  /** Whether the heading links to the current page. Only applies when href is set. */
  @property({ type: Boolean, reflect: true }) active?: boolean;

  /** Whether this group can be collapsed. */
  @property({ type: Boolean, reflect: true }) collapsible?: boolean;

  /** Whether this group is collapsed. Only applies when collapsible is true. */
  @property({ type: Boolean, reflect: true }) collapsed?: boolean;

  /** The section heading text. */
  @property() heading?: string;

  /** Optional URL for the heading. */
  @property() href?: string;

  /** The aria-current value of the link: "page" when this is the current page. */
  get #current(): 'page' | undefined {
    return this.active ? 'page' : undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.setAttribute('role', 'group');
  }

  override render(): TemplateResult {
    return html`
      ${this.heading ? (this.href ? this.#renderLinkHeading() : this.#renderHeading()) : nothing}
      <slot id="items"></slot>
    `;
  }

  override updated(): void {
    if (this.heading) {
      this.setAttribute('aria-label', this.heading);
    } else {
      this.removeAttribute('aria-label');
    }
  }

  /** A heading without a page of its own collapses the group when clicked. */
  #renderHeading(): TemplateResult {
    return html`
      <h2 id="group-label" @click=${this.#onToggle}>
        ${this.heading}
        ${
          this.collapsible
            ? html`<sl-icon class="chevron" name="far-chevron-down" size="xs"></sl-icon>`
            : nothing
        }
      </h2>
    `;
  }

  /**
   * A heading with a page of its own has a separate button to collapse the group, so expanding
   * doesn't require following the link.
   */
  #renderLinkHeading(): TemplateResult {
    return html`
      <h2 id="group-label">
        <a
          @keydown=${this.#onLinkKeydown}
          aria-current=${ifDefined(this.#current)}
          href=${ifDefined(this.href)}
          >${this.heading}</a
        >
        ${
          this.collapsible
            ? html`
                <sl-button
                  @click=${this.#onToggle}
                  aria-controls="items"
                  aria-expanded=${this.collapsed ? 'false' : 'true'}
                  aria-label=${`${this.heading} group`}
                  class="toggle"
                  fill="ghost"
                  size="sm">
                  <sl-icon
                    class="chevron"
                    name="far-chevron-down"
                    size="xs"
                    aria-hidden="true"></sl-icon>
                </sl-button>
              `
            : nothing
        }
      </h2>
    `;
  }

  /** Links only follow Enter, but people expect Space to work too instead of scrolling the page. */
  #onLinkKeydown(event: KeyboardEvent & { target: HTMLAnchorElement }): void {
    if (event.key === ' ') {
      event.preventDefault();
      event.target.click();
    }
  }

  #onToggle(): void {
    if (this.collapsible) {
      this.collapsed = !this.collapsed;
    }
  }
}
