import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TextStyle } from './text-style.js';

try {
  customElements.define('doc-text-style', TextStyle);
} catch {
  /* empty */
}

describe('doc-text-style', () => {
  let el: TextStyle;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<doc-text-style>Sample</doc-text-style>`);
    });

    it('should render', () => {
      expect(el).to.exist;
      expect(el).to.be.instanceOf(TextStyle);
    });

    it('should have heading level 3', () => {
      expect(el.level).to.equal(3);
      expect(el.renderRoot.querySelector('[role="heading"]')).to.have.attribute('aria-level', '3');
    });

    it('should not list any tokens without a token prefix', () => {
      expect(el.tokens).to.deep.equal([]);
      expect(el.renderRoot.querySelectorAll('li')).to.have.length(0);
    });

    it('should slot the sample text', () => {
      const slot = el.renderRoot.querySelector<HTMLSlotElement>('p slot');

      expect(
        slot
          ?.assignedNodes()
          .map(node => node.textContent)
          .join('')
      ).to.equal('Sample');
    });
  });

  describe('with a token prefix', () => {
    let style: HTMLStyleElement;

    beforeEach(async () => {
      style = document.createElement('style');
      style.textContent = `
        :root {
          --test-style-fontFamily: serif;
          --test-style-fontSize: 20px;
          --test-style-letterSpacing: 2%;
          --test-style-lineHeight: 28px;
        }
      `;
      document.head.append(style);

      el = await fixture(html`
        <doc-text-style heading="Test md" token-prefix="--test-style">Sample</doc-text-style>
      `);
    });

    afterEach(() => style.remove());

    it('should show the heading', () => {
      expect(el.renderRoot.querySelector('[role="heading"]')).to.have.trimmed.text('Test md');
    });

    it('should show the font size and line height next to the heading', () => {
      expect(el.renderRoot.querySelector('.size')).to.have.trimmed.text('20px / 28px');
    });

    it('should list only the tokens the theme defines', () => {
      expect(el.tokens.map(token => token.name)).to.deep.equal([
        'font-family',
        'font-size',
        'letter-spacing',
        'line-height'
      ]);
    });

    it('should list the custom property and value of each token', () => {
      const item = el.renderRoot.querySelectorAll('li')[1];

      expect(item.querySelector('.name')).to.have.text('font-size');
      expect(item.querySelector('code')).to.have.text('--test-style-fontSize');
      expect(item.querySelector('.value')).to.have.text('20px');
    });

    it('should set the sample in the style', () => {
      const sample = getComputedStyle(el.renderRoot.querySelector('p')!);

      expect(sample.fontSize).to.equal('20px');
      expect(sample.lineHeight).to.equal('28px');
    });

    it('should convert a percentage letter spacing to em', () => {
      const sample = getComputedStyle(el.renderRoot.querySelector('p')!);

      expect(sample.letterSpacing).to.equal('0.4px');
    });

    it('should read the tokens again when the prefix changes', async () => {
      el.tokenPrefix = '--missing';
      await el.updateComplete;

      expect(el.tokens).to.deep.equal([]);
    });
  });
});
