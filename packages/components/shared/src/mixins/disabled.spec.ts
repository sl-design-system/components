import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type PropertyValues, html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { DisabledMixin } from './disabled.js';
import { ElementInternalsMixin } from './element-internals.js';
import { ForwardAriaMixin } from './forward-aria.js';
import { ObserveAttributesMixin } from './observe-attributes.js';

class TestDisabled extends DisabledMixin(ElementInternalsMixin(LitElement)) {
  changes: unknown[] = [];

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('actuallyDisabled')) {
      this.changes.push(changes.get('actuallyDisabled'));
    }
  }

  override render() {
    return html`<button ?disabled=${this.actuallyDisabled}>Button</button>`;
  }
}

class TestDisabledFace extends TestDisabled {
  static formAssociated = true;
}

class TestForwardAria extends ForwardAriaMixin(TestDisabled) {
  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.setProxyTarget(this.renderRoot.querySelector('button')!);
  }
}

class TestObserveAttributes extends ObserveAttributesMixin(TestDisabled, ['aria-disabled']) {
  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.setAttributesTarget(this.renderRoot.querySelector('button')!);
  }
}

// Applying the mixin more than once should not have any effect
class TestDisabledTwice extends DisabledMixin(TestDisabled) {}

customElements.define('test-disabled', TestDisabled);
customElements.define('test-disabled-face', TestDisabledFace);
customElements.define('test-disabled-twice', TestDisabledTwice);
customElements.define('test-forward-aria', TestForwardAria);
customElements.define('test-observe-attributes', TestObserveAttributes);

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
        expect(el.actuallyDisabled).to.be.false;
        expect(el.interactive).to.be.true;
        expect(isRenderedDisabled(el)).to.be.false;
        expect(el.changes).to.deep.equal([]);
      });

      it('should be disabled and enabled by its own property', async () => {
        el.disabled = true;
        await el.updateComplete;

        expect(el).to.have.attribute('disabled');
        expect(el.interactive).to.be.false;
        expect(isRenderedDisabled(el)).to.be.true;

        el.disabled = false;
        await el.updateComplete;

        expect(el.interactive).to.be.true;
        expect(isRenderedDisabled(el)).to.be.false;
        expect(el.changes).to.deep.equal([false, true]);
      });

      it('should follow the fieldset without changing its own property', async () => {
        inner.disabled = true;

        expect(el.actuallyDisabled).to.be.true;
        await expect.poll(() => isRenderedDisabled(el)).toBe(true);
        expect(el.disabled).to.be.undefined;
        expect(el).not.to.have.attribute('disabled');

        inner.disabled = false;

        expect(el.actuallyDisabled).to.be.false;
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

        expect(el.actuallyDisabled).to.be.false;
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

  ['test-disabled', 'test-forward-aria', 'test-observe-attributes'].forEach(tag => {
    describe(`aria-disabled on ${tag}`, () => {
      let el: TestDisabled;

      const settle = async (): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 50));
        await el.updateComplete;
      };

      beforeEach(async () => {
        const container = await fixture<HTMLElement>(html`<div></div>`);

        el = document.createElement(tag) as TestDisabled;
        container.append(el);

        await settle();
      });

      it('should not be interactive, but not disabled either', async () => {
        el.setAttribute('aria-disabled', 'true');

        expect(el.interactive).to.be.false;

        await settle();

        expect(el.interactive).to.be.false;
        expect(el.actuallyDisabled).to.be.false;
        expect(el.matches(':state(disabled)')).to.be.true;
        expect(el.renderRoot.querySelector('button')).not.to.have.attribute('disabled');
      });

      it('should be interactive again when it is set to "false"', async () => {
        el.setAttribute('aria-disabled', 'true');
        await settle();
        el.setAttribute('aria-disabled', 'false');
        await settle();

        expect(el.interactive).to.be.true;
        expect(el.matches(':state(disabled)')).to.be.false;
      });

      it('should support the attribute being present from the start', async () => {
        const container = await fixture<HTMLElement>(html`<div></div>`);

        el = document.createElement(tag) as TestDisabled;
        el.setAttribute('aria-disabled', 'true');
        container.append(el);
        await settle();

        expect(el.interactive).to.be.false;
        expect(el.matches(':state(disabled)')).to.be.true;
      });
    });
  });

  ['test-disabled', 'test-forward-aria'].forEach(tag => {
    it(`should follow the ariaDisabled property on ${tag}`, async () => {
      const container = await fixture<HTMLElement>(html`<div></div>`),
        el = document.createElement(tag) as TestDisabled;

      el.ariaDisabled = 'true';
      container.append(el);
      await el.updateComplete;

      expect(el.interactive).to.be.false;
      expect(el.matches(':state(disabled)')).to.be.true;

      el.ariaDisabled = null;

      expect(el.interactive).to.be.true;
      await expect.poll(() => el.matches(':state(disabled)')).toBe(false);

      el.ariaDisabled = 'true';

      expect(el.interactive).to.be.false;
      await expect.poll(() => el.matches(':state(disabled)')).toBe(true);
    });
  });
});
