import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { type CSSResultGroup, LitElement, type TemplateResult, html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { CopyButton } from '../copy-button/copy-button.js';
import styles from './code-block.css' with { type: 'css' };

export class Code extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static get scopedElements(): ScopedElementsMap {
    return {
      'doc-copy-button': CopyButton
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /**
   * A label for the code, such as the language or the file it belongs in (`Terminal`, `~/.npmrc`).
   * When set, the label and the copy button are shown in a header above the code.
   */
  @property({ reflect: true }) label?: string;

  /** @internal The source code to be copied to the clipboard. */
  @state() source?: string;

  override render(): TemplateResult {
    const copyButton = html`<doc-copy-button .content=${this.source}></doc-copy-button>`;

    return html`
      ${this.label ? html`<div class="header" part="header"><span>${this.label}</span>${copyButton}</div>` : nothing}
      <div class="code"><slot @slotchange=${this.#onSlotChange}></slot></div>
      ${this.label ? nothing : copyButton}
    `;
  }

  #onSlotChange(event: Event & { target: HTMLSlotElement }): void {
    const pre = event.target
      .assignedElements({ flatten: true })
      .find((el): el is HTMLPreElement => el.tagName === 'PRE');

    this.source = pre?.textContent?.trim() ?? '';
  }
}
