import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { type CSSResultGroup, LitElement } from 'lit';
import { property, state } from 'lit/decorators.js';
import styles from './tool-bar-divider.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-tool-bar-divider': ToolBarDivider;
  }
}

export class ToolBarDivider extends ElementInternalsMixin(LitElement) {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** @internal Set by the tool bar when the divider is next to the group with focus. */
  @state() @cssState() faded?: boolean;

  /**
   * Set this to true to invert the color of the divider. This should be used when the tool-bar is
   * displayed on a dark background.
   */
  @property({ type: Boolean, reflect: true }) inverted?: boolean;

  override connectedCallback(): void {
    super.connectedCallback();

    this.setAttribute('aria-hidden', 'true');
  }
}
