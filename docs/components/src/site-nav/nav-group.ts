import { faChevronDown } from '@fortawesome/pro-regular-svg-icons';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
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
      ${
        this.heading
          ? html`
              <h2 id="group-label" @click=${this.#onHeadingClick}>
                ${
                  this.href
                    ? html`
                        <a href=${this.href} aria-current=${ifDefined(this.#current)}
                          >${this.heading}</a
                        >
                      `
                    : this.heading
                }
                ${
                  this.collapsible
                    ? html`<sl-icon class="chevron" name="far-chevron-down" size="xs"></sl-icon>`
                    : nothing
                }
              </h2>
            `
          : nothing
      }
      <slot></slot>
    `;
  }

  override updated(): void {
    if (this.heading) {
      this.setAttribute('aria-label', this.heading);
    } else {
      this.removeAttribute('aria-label');
    }
  }

  #onHeadingClick(event: Event): void {
    // Following the link opens its page, which shows the group open; don't collapse it first.
    if (this.collapsible && !event.composedPath().some(el => el instanceof HTMLAnchorElement)) {
      this.collapsed = !this.collapsed;
    }
  }
}
