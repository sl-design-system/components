import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type PropertyValues, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beforeEach, describe, expect, it } from 'vitest';
import { DisabledMixin } from './disabled.js';
import { ElementInternalsMixin } from './element-internals.js';

class TestDisabled extends DisabledMixin(ElementInternalsMixin(LitElement)) {
  @property({ type: Boolean, reflect: true }) disabled?: boolean;

  changes: unknown[] = [];

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('isDisabled')) {
      this.changes.push(changes.get('isDisabled'));
    }
  }

  override render() {
    return html`<button ?disabled=${this.isDisabled}>Button</button>`;
  }
}

class TestDisabledFace extends TestDisabled {
  static formAssociated = true;
}

// Applying the mixin more than once should not have any effect
class TestDisabledTwice extends DisabledMixin(TestDisabled) {}

customElements.define('test-disabled', TestDisabled);
customElements.define('test-disabled-face', TestDisabledFace);
customElements.define('test-disabled-twice', TestDisabledTwice);

const isRenderedDisabled = (el: TestDisabled): boolean =>
  el.renderRoot.querySelector('button')!.disabled && el.matches(':state(disabled)');

describe('DisabledMixin', () => {
  ['test-disabled', 'test-disabled-face', 'test-disabled-twice'].forEach(tag => {
    describe(tag, () => {
      let el: TestDisabled, inner: HTMLFieldSetElement, outer: HTMLFieldSetElement;

      beforeEach(async () => {
        outer = await fixture<HTMLFieldSetElement>(html`
          <fieldset>
            <legend></legend>
            <fieldset></fieldset>
          </fieldset>
        `);

        inner = outer.querySelector('fieldset')!;
        el = document.createElement(tag) as TestDisabled;
        inner.append(el);

        await el.updateComplete;
      });

      it('should not be disabled by default', () => {
        expect(el.isDisabled).to.be.false;
        expect(isRenderedDisabled(el)).to.be.false;
        expect(el.changes).to.deep.equal([]);
      });

      it('should be disabled and enabled by its own property', async () => {
        el.disabled = true;
        await el.updateComplete;

        expect(isRenderedDisabled(el)).to.be.true;

        el.disabled = false;
        await el.updateComplete;

        expect(isRenderedDisabled(el)).to.be.false;
        expect(el.changes).to.deep.equal([false, true]);
      });

      it('should follow the fieldset without changing its own property', async () => {
        inner.disabled = true;

        expect(el.isDisabled).to.be.true;
        await expect.poll(() => isRenderedDisabled(el)).toBe(true);
        expect(el.disabled).to.be.undefined;
        expect(el).not.to.have.attribute('disabled');

        inner.disabled = false;

        expect(el.isDisabled).to.be.false;
        await expect.poll(() => isRenderedDisabled(el)).toBe(false);
      });

      it('should follow an outer fieldset', async () => {
        outer.disabled = true;
        await expect.poll(() => isRenderedDisabled(el)).toBe(true);

        outer.disabled = false;
        await expect.poll(() => isRenderedDisabled(el)).toBe(false);
      });

      it('should stay disabled by itself when the fieldset is enabled', async () => {
        el.disabled = true;
        inner.disabled = true;
        await expect.poll(() => isRenderedDisabled(el)).toBe(true);

        inner.disabled = false;
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(isRenderedDisabled(el)).to.be.true;

        el.disabled = false;
        await el.updateComplete;

        expect(isRenderedDisabled(el)).to.be.false;
      });

      it('should stay disabled by the fieldset when it is enabled itself', async () => {
        inner.disabled = true;
        el.disabled = true;
        await expect.poll(() => isRenderedDisabled(el)).toBe(true);

        el.disabled = false;
        await el.updateComplete;

        expect(isRenderedDisabled(el)).to.be.true;
      });

      it('should not be disabled inside the first legend of the fieldset', async () => {
        outer.querySelector('legend')!.append(el);
        outer.disabled = true;
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(el.isDisabled).to.be.false;
        expect(isRenderedDisabled(el)).to.be.false;
      });

      it('should update when moved in and out of a disabled fieldset', async () => {
        inner.disabled = true;
        await expect.poll(() => isRenderedDisabled(el)).toBe(true);

        outer.append(el);
        await expect.poll(() => isRenderedDisabled(el)).toBe(false);

        inner.append(el);
        await expect.poll(() => isRenderedDisabled(el)).toBe(true);
      });
    });
  });
});
