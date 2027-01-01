import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type PropertyValues, html } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

/** Some components, like text field, set the target after calling `super.updated()`. */
class TestLateTarget extends ObserveAttributesMixin(TestDisabled, ['aria-disabled']) {
  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    this.setAttributesTarget(this.renderRoot.querySelector('button')!);
  }
}

// Applying the mixin more than once should not have any effect
class TestDisabledTwice extends DisabledMixin(TestDisabled) {}

customElements.define('test-disabled', TestDisabled);
customElements.define('test-disabled-face', TestDisabledFace);
customElements.define('test-disabled-twice', TestDisabledTwice);
customElements.define('test-forward-aria', TestForwardAria);
customElements.define('test-late-target', TestLateTarget);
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

      it('should update when another legend becomes the first one', async () => {
        const legend = outer.querySelector('legend')!;

        legend.append(el);
        outer.disabled = true;
        await new Promise(resolve => setTimeout(resolve));
        expect(isRenderedDisabled(el)).to.be.false;

        const first = document.createElement('legend');
        outer.prepend(first);
        await expect.poll(() => isRenderedDisabled(el)).toBe(true);

        first.remove();
        await expect.poll(() => isRenderedDisabled(el)).toBe(false);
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

  ['test-forward-aria', 'test-late-target', 'test-observe-attributes'].forEach(tag => {
    describe(`aria-disabled on the target of ${tag}`, () => {
      let button: HTMLButtonElement, el: TestDisabled;

      const settle = async (): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 50));
        await el.updateComplete;
      };

      beforeEach(async () => {
        const container = await fixture<HTMLElement>(html`<div></div>`);

        el = document.createElement(tag) as TestDisabled;
        container.append(el);
        await settle();

        button = el.renderRoot.querySelector('button')!;
      });

      it('should follow changes on the target', async () => {
        button.setAttribute('aria-disabled', 'true');
        await expect.poll(() => el.matches(':state(disabled)')).toBe(true);

        button.removeAttribute('aria-disabled');
        await expect.poll(() => el.matches(':state(disabled)')).toBe(false);
      });

      it('should still follow the target after reconnecting', async () => {
        const parent = el.parentElement!;

        el.remove();
        parent.append(el);
        await settle();

        button.setAttribute('aria-disabled', 'true');
        await expect.poll(() => el.matches(':state(disabled)')).toBe(true);
      });

      it('should clear the target when the attribute is removed from the host', async () => {
        el.setAttribute('aria-disabled', 'true');
        await settle();
        expect(button).to.have.attribute('aria-disabled', 'true');
        expect(el).not.to.have.attribute('aria-disabled');

        el.removeAttribute('aria-disabled');
        await settle();

        expect(button).not.to.have.attribute('aria-disabled');
        expect(el.interactive).to.be.true;
        expect(el.matches(':state(disabled)')).to.be.false;
      });
    });
  });

  it('should clear a forwarded attribute using the ariaDisabled property', async () => {
    const el = await fixture<TestObserveAttributes>(
      html`<test-observe-attributes aria-disabled="true"></test-observe-attributes>`
    );
    await expect.poll(() => el.matches(':state(disabled)')).toBe(true);
    await expect.poll(() => el.hasAttribute('aria-disabled')).toBe(false);
    expect(el.ariaDisabled).to.equal('true');

    el.ariaDisabled = null;

    expect(el.ariaDisabled).to.be.null;
    expect(el.interactive).to.be.true;
    await expect.poll(() => el.matches(':state(disabled)')).toBe(false);
  });

  it('should leave an attribute on the target alone when it was not set on the host', async () => {
    const el = await fixture<TestObserveAttributes>(
      html`<test-observe-attributes></test-observe-attributes>`
    );
    const button = el.renderRoot.querySelector('button')!;

    button.setAttribute('aria-disabled', 'true');
    el.removeAttribute('aria-disabled');

    expect(button).to.have.attribute('aria-disabled', 'true');
  });

  it('should follow a target that replaces the previous one', async () => {
    const el = await fixture<TestObserveAttributes>(
        html`<test-observe-attributes></test-observe-attributes>`
      ),
      target = document.createElement('button');

    el.setAttributesTarget(target);
    await el.updateComplete;

    target.setAttribute('aria-disabled', 'true');
    await expect.poll(() => el.matches(':state(disabled)')).toBe(true);
  });

  it('should not keep updating when the target is set to the same value', async () => {
    const el = await fixture<TestForwardAria>(html`<test-forward-aria></test-forward-aria>`),
      button = el.renderRoot.querySelector('button')!;

    button.setAttribute('aria-disabled', 'true');
    await expect.poll(() => el.matches(':state(disabled)')).toBe(true);

    const requestUpdate = vi.spyOn(el, 'requestUpdate');
    button.setAttribute('aria-disabled', 'true');
    await new Promise(resolve => setTimeout(resolve));

    expect(requestUpdate).not.toHaveBeenCalled();
  });

  it('should mark `interactive` as changed for both disabled and aria-disabled', async () => {
    const changes: unknown[] = [];

    class TestInteractive extends TestDisabled {
      override updated(changed: PropertyValues<this>): void {
        super.updated(changed);

        if (changed.has('interactive')) {
          changes.push(changed.get('interactive'));
        }
      }
    }
    customElements.define('test-interactive', TestInteractive);

    const el = await fixture<TestInteractive>(html`<test-interactive></test-interactive>`);
    expect(changes).to.deep.equal([]);

    el.setAttribute('aria-disabled', 'true');
    await expect.poll(() => changes).toEqual([true]);

    el.removeAttribute('aria-disabled');
    await expect.poll(() => changes).toEqual([true, false]);

    el.disabled = true;
    await el.updateComplete;
    expect(changes).to.deep.equal([true, false, true]);
  });

  ['test-disabled', 'test-forward-aria', 'test-observe-attributes'].forEach(tag => {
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
