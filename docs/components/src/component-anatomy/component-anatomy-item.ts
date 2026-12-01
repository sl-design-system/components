import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property } from 'lit/decorators.js';
import styles from './component-anatomy-item.css' with { type: 'css' };

/**
 * One entry in the legend of `<doc-component-anatomy>`. The parent numbers the items in document
 * order and draws a marker on the part that `selector` points at.
 *
 * @slot - The description of the part.
 * @csspart number - The item number.
 * @csspart heading - The name of the part.
 * @csspart description - The wrapper around the description.
 * @csspart optional - The "Optional" column.
 * @cssproperty --doc-component-anatomy-item-highlighted - Set to `true` to highlight the item. Set
 *   automatically when the item or its marker is under the pointer.
 * @cssstate unresolved - The selector does not match anything, so the item has no marker.
 */
export class ComponentAnatomyItem extends LitElement {
  /** @internal */
  static styles: CSSResultGroup = styles;

  /** @internal */
  readonly internals = this.attachInternals();

  /** The name of the part, for example "Container" or "Icon". */
  @property() heading?: string;

  /**
   * The number of this item, assigned automatically by `<doc-component-anatomy>`.
   *
   * @internal
   */
  @property({ type: Number, attribute: false }) number?: number;

  /** Whether the part is optional. */
  @property({ type: Boolean, reflect: true }) optional?: boolean;

  /**
   * Points at the part this item describes. It is resolved against the component in the default
   * slot of `<doc-component-anatomy>`:
   *
   * - `:host` (or empty): the component itself
   * - `::part(name)`: an element with that part name in the component's shadow root
   * - Any other CSS selector: the component itself, then its light DOM, then its shadow root, and
   *   finally the shadow roots of the components nested inside it
   */
  @property() selector?: string;

  /**
   * Whether `selector` matched an element. Set by `<doc-component-anatomy>`; exposed as the
   * `unresolved` custom state.
   *
   * @internal
   */
  set resolved(resolved: boolean) {
    if (resolved) {
      this.internals.states.delete('unresolved');
    } else {
      this.internals.states.add('unresolved');
    }
  }

  get resolved(): boolean {
    return !this.internals.states.has('unresolved');
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.internals.role = 'listitem';

    // Put the item in the legend of <doc-component-anatomy>, so authors don't have to
    if (!this.hasAttribute('slot')) {
      this.slot = 'list';
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('selector')) {
      this.dispatchEvent(new Event('doc-anatomy-item-change', { bubbles: true }));
    }
  }

  override render(): TemplateResult {
    return html`
      <span class="number" part="number"><span class="badge">${this.number}</span></span>
      <span class="heading" part="heading">
        ${this.heading}
        ${this.optional ? html`<span class="optional-tag">Optional</span>` : nothing}
      </span>
      <span class="description" part="description"><slot></slot></span>
      <span class="optional" part="optional">
        <span class="visually-hidden">Optional:</span>
        ${this.optional ? 'Yes' : 'No'}
      </span>
    `;
  }
}
