import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import styles from './text-style.css' with { type: 'css' };

/** The token properties a text style can have, in the order they are listed. */
const PROPERTIES = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight'] as const;

type TextStyleProperty = (typeof PROPERTIES)[number];

export interface TextStyleToken {
  /** The property of the text style, such as `fontSize`. */
  name: TextStyleProperty;
  /** The CSS custom property of the token, such as `--sl-typography-caption-md-fontSize`. */
  variable: string;
  /** The value of the token in the current theme. */
  value: string;
}

/**
 * Shows a text style made of design tokens: a heading, a sample of the slotted text set in the
 * style, and the tokens it is made of. The stripes behind the sample show the line height.
 *
 * ```html
 * <doc-text-style heading="Caption md" token-prefix="--sl-typography-caption-md">
 *   Updated 2 minutes ago
 * </doc-text-style>
 * ```
 *
 * @slot - The sample text.
 */
export class TextStyle extends LitElement {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** The name of the style, shown as its heading. */
  @property() heading?: string;

  /** The level of the heading. */
  @property({ type: Number }) level = 3;

  /**
   * The common prefix of the style's tokens, such as `--sl-typography-caption-md`. The tokens are
   * the prefix followed by `-fontFamily`, `-fontSize`, `-fontWeight`, `-letterSpacing` and
   * `-lineHeight`; the ones the theme doesn't define are left out.
   */
  @property({ attribute: 'token-prefix' }) tokenPrefix?: string;

  /** @internal The tokens of the style that the theme defines. */
  @state() tokens: TextStyleToken[] = [];

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('tokenPrefix')) {
      this.tokens = this.#readTokens();
    }
  }

  override render(): TemplateResult {
    const value = (name: TextStyleProperty) => this.tokens.find(t => t.name === name)?.value;

    return html`
      <div class="header">
        <div role="heading" aria-level=${this.level} part="heading">${this.heading}</div>
        <span class="size">${value('fontSize')} / ${value('lineHeight')}</span>
      </div>
      <div class="sample">
        <p part="sample" style=${styleMap(this.#sampleStyles())}><slot></slot></p>
      </div>
      <ul class="tokens">
        ${this.tokens.map(
          token => html`
            <li>
              <span class="name">${token.name}</span>
              <code>${token.variable}</code>
              <code class="value">${token.value}</code>
            </li>
          `
        )}
      </ul>
    `;
  }

  /** Sets the sample in the style, using the tokens themselves so it follows the theme. */
  #sampleStyles(): Record<string, string> {
    const styles: Record<string, string> = {};

    for (const { name, variable, value } of this.tokens) {
      const property = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

      // Letter spacing is exported as a percentage, which CSS doesn't support: use em instead.
      styles[property] =
        name === 'letterSpacing' && value.endsWith('%')
          ? `${parseFloat(value) / 100}em`
          : `var(${variable})`;
    }

    return styles;
  }

  #readTokens(): TextStyleToken[] {
    if (!this.tokenPrefix) {
      return [];
    }

    const computed = getComputedStyle(this);

    return PROPERTIES.map(name => {
      const variable = `${this.tokenPrefix}-${name}`;

      return { name, variable, value: computed.getPropertyValue(variable).trim() };
    }).filter(token => token.value !== '');
  }
}
