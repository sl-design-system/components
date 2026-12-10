import { faChevronDown } from '@fortawesome/pro-regular-svg-icons';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import { type CSSResultGroup, LitElement, type TemplateResult, html } from 'lit';
import { property } from 'lit/decorators.js';
import { Code } from '../code-block/code-block.js';
import styles from './code-example.css' with { type: 'css' };

Icon.register(faChevronDown);

export class CodeExample extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static get scopedElements(): ScopedElementsMap {
    return {
      'doc-code-block': Code,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static styles: CSSResultGroup = styles;

  /** The orientation of the content within the demo area. */
  @property({ reflect: true }) orientation?: 'horizontal' | 'vertical';

  /** Whether the demo background should use the inverted background color. */
  @property({ type: Boolean, reflect: true }) inverted?: boolean;

  /** The alignment of the content within the demo area. */
  @property({ reflect: true }) justify?: 'start' | 'center' | 'end' | 'stretch';

  /** Whether to show the source code by default (without requiring the user to expand it). */
  @property({ type: Boolean, reflect: true, attribute: 'show-source' }) showSource?: boolean;

  override render(): TemplateResult {
    const source = html`
      <doc-code-block>
        <slot name="source"></slot>
      </doc-code-block>
    `;

    return html`
      <div class="demo">
        <slot></slot>
      </div>
      ${
        this.showSource
          ? source
          : html`
              <details>
                <summary>
                  Code
                  <sl-icon name="far-chevron-down"></sl-icon>
                </summary>
                ${source}
              </details>
            `
      }
    `;
  }
}
