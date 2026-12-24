import { html } from 'lit';
import { type EditorFeature } from './feature.js';

/** Shows the number of characters in the footer. */
export const characterCountFeature: EditorFeature = {
  name: 'character-count',
  renderFooter: ({ characterCount, maxLength }) => html`
    <span class="count" aria-live="polite"
      >${maxLength ? `${characterCount} / ${maxLength}` : characterCount}</span
    >
  `
};
