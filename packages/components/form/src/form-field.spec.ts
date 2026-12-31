import '@sl-design-system/radio-group/register.js';
import { type TextField } from '@sl-design-system/text-field';
import '@sl-design-system/text-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FormField } from './form-field.js';
import './register.js';

// The form field waits 250 ms, and `ariaNotify()` in the shared package another 150 ms
const waitForAnnouncement = (delay = 450): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, delay));

describe('sl-form-field', () => {
  let el: FormField;
  let restoreAriaNotify: (() => void) | undefined;

  const listenForAnnouncements = (): SinonSpy<Parameters<Document['ariaNotify']>> => {
    const ariaNotify = spy(Document.prototype, 'ariaNotify');
    restoreAriaNotify = () => ariaNotify.restore();

    return ariaNotify;
  };

  afterEach(() => {
    restoreAriaNotify?.();
    restoreAriaNotify = undefined;
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form-field hint="Hint" label="My label">
          <sl-text-field></sl-text-field>
        </sl-form-field>
      `);
    });

    it('should render the label in the light DOM', () => {
      const label = el.querySelector('sl-label');

      expect(label).to.have.text('My label');
    });

    it('should slot the label in the label slot', () => {
      const label = el.querySelector('sl-label');

      expect(label).to.have.attribute('slot', 'label');
      expect(label?.assignedSlot?.name).to.equal('label');
    });

    it('should link the label to the form control', () => {
      const input = el.querySelector('input');

      expect(el.querySelector('label')?.htmlFor).to.equal(input?.id);
      expect(input?.labels).to.include(el.querySelector('label')!);
    });

    it('should unlink the label from the form control when the label property is cleared', async () => {
      const input = el.querySelector('input');

      expect(input).to.have.attribute('aria-describedby');

      el.label = undefined;
      await el.updateComplete;

      expect(input).to.have.attribute('aria-describedby');
      expect(input?.labels).to.have.lengthOf(0);
    });

    it('should render the hint in the light DOM', () => {
      const hint = el.querySelector('sl-hint');

      expect(hint).to.have.text('Hint');
    });

    it('should slot the hint in the hint slot', () => {
      const hint = el.querySelector('sl-hint');

      expect(hint).to.have.attribute('slot', 'hint');
      expect(hint?.assignedSlot?.name).to.equal('hint');
    });

    it('should link the hint to the form control', () => {
      const input = el.querySelector('input');

      expect(el.querySelector('sl-hint')?.id).to.equal(input?.getAttribute('aria-describedby'));
    });

    it('should remove the hint id from aria-describedby when the hint property is cleared', async () => {
      const input = el.querySelector('input');

      expect(input).to.have.attribute('aria-describedby');

      el.hint = undefined;
      await el.updateComplete;

      expect(input).not.to.have.attribute('aria-describedby');
    });
  });

  describe('validation', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form-field>
          <sl-text-field required></sl-text-field>
        </sl-form-field>
      `);
    });

    it('should not show validation by default', () => {
      expect(el.querySelector('sl-error')).not.to.exist;
    });

    it('should render exactly one error for a control that starts invalid', async () => {
      const field = await fixture<FormField>(html`
          <sl-form-field>
            <sl-text-field custom-validity="Custom error" show-validity="invalid"></sl-text-field>
          </sl-form-field>
        `),
        control = field.querySelector('sl-text-field')!;

      expect(field.querySelectorAll('sl-error')).to.have.lengthOf(1);
      expect(field.querySelector('sl-error')).to.have.text('Custom error');

      control.customValidity = undefined;
      control.removeAttribute('show-validity');
      await control.updateComplete;
      await field.updateComplete;

      expect(field.querySelector('sl-error')).not.to.exist;

      control.customValidity = 'Another error';
      control.setAttribute('show-validity', 'invalid');
      await control.updateComplete;
      await field.updateComplete;

      expect(field.querySelectorAll('sl-error')).to.have.lengthOf(1);
      expect(field.querySelector('sl-error')).to.have.text('Another error');
    });

    it('should show validation after calling reportValidity', async () => {
      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;

      expect(el.querySelector('sl-error')).to.have.text('Please fill in this field.');
      await waitForAnnouncement();
    });

    it('should preserve a nested control error when the direct controls change', async () => {
      const field = await fixture<FormField>(html`
          <sl-form-field label="Name">
            <div><sl-text-field id="name" required></sl-text-field></div>
          </sl-form-field>
        `),
        nested = field.querySelector('sl-text-field')!;

      expect(nested.reportValidity()).to.be.false;
      await field.updateComplete;
      expect(field.querySelector('sl-error')).to.have.text('Please fill in this field.');

      const direct = document.createElement('sl-text-field');
      direct.customValidity = 'Direct error';
      direct.setAttribute('show-validity', 'invalid');
      field.append(direct);
      await expect.poll(() => field.querySelectorAll('sl-error').length).toBe(2);

      direct.remove();
      await expect.poll(() => field.querySelectorAll('sl-error').length).toBe(1);
      expect(field.querySelector('sl-error')).to.have.text('Please fill in this field.');

      nested.value = 'Ada';
      await nested.updateComplete;
      expect(nested.reportValidity()).to.be.true;
      await field.updateComplete;
      expect(field.querySelector('sl-error')).not.to.exist;
    });

    it('should keep generated errors accessible when announceErrors is false', async () => {
      el.announceErrors = false;
      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;

      expect(el.querySelector('sl-error')).to.have.text('Please fill in this field.');
      expect(el.querySelector('sl-error')).not.to.have.attribute('aria-hidden');
    });

    it('should announce the validation message when invalid state is shown', async () => {
      const ariaNotify = listenForAnnouncements();

      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify).to.have.been.calledWith('Please fill in this field.');
    });

    it('should include the field label in announced validation messages', async () => {
      const ariaNotify = listenForAnnouncements(),
        labelledField = await fixture<FormField>(html`
          <sl-form-field label="First name">
            <sl-text-field required></sl-text-field>
          </sl-form-field>
        `);

      labelledField.querySelector('sl-text-field')?.reportValidity();
      await labelledField.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledWith('First name: Please fill in this field.');
    });

    it('should not announce the same validation message twice in a row', async () => {
      const ariaNotify = listenForAnnouncements(),
        textField = el.querySelector('sl-text-field');

      textField?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      textField?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledOnce;
    });

    it('should announce validation messages for controls inside a shadow root', async () => {
      const ariaNotify = listenForAnnouncements(),
        host = await fixture<HTMLElement>(html`<div></div>`),
        shadowRoot = host.attachShadow({ mode: 'open' }),
        field = await fixture<FormField>(
          html`
            <sl-form-field label="Name">
              <sl-text-field required></sl-text-field>
            </sl-form-field>
          `,
          { baseElement: shadowRoot }
        );

      await field.querySelector('sl-text-field')!.updateComplete;
      field.querySelector('sl-text-field')!.reportValidity();
      await field.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify).to.have.been.calledWith('Name: Please fill in this field.');
    });

    it('should not announce validation messages after the field is disconnected', async () => {
      const ariaNotify = listenForAnnouncements();

      el.querySelector('sl-text-field')!.reportValidity();
      el.remove();
      await waitForAnnouncement();

      expect(ariaNotify).not.to.have.been.called;
    });

    it('should not announce validation messages after the control is removed', async () => {
      const ariaNotify = listenForAnnouncements(),
        control = el.querySelector('sl-text-field')!;

      control.reportValidity();
      control.remove();
      await waitForAnnouncement();

      expect(ariaNotify).not.to.have.been.called;
    });

    it('should cancel pending announcements when the control becomes valid', async () => {
      const ariaNotify = listenForAnnouncements(),
        control = el.querySelector('sl-text-field')!;

      control.reportValidity();
      control.value = 'Name';
      await control.updateComplete;
      control.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      expect(ariaNotify).not.to.have.been.called;
    });

    describe('while the announcement is delayed by ariaNotify()', () => {
      let ariaNotify: SinonSpy<Parameters<Document['ariaNotify']>>, control: TextField;

      beforeEach(() => {
        ariaNotify = listenForAnnouncements();
        control = el.querySelector<TextField>('sl-text-field')!;

        // Go past the 250ms of the form field, but not the extra 150ms of ariaNotify()
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        control.reportValidity();
        vi.advanceTimersByTime(300);
      });

      afterEach(() => vi.useRealTimers());

      it('should announce when nothing changes', () => {
        vi.advanceTimersByTime(200);

        expect(ariaNotify).to.have.been.calledOnce;
      });

      it('should not announce when the control becomes valid', async () => {
        control.value = 'Name';
        await control.updateComplete;
        control.reportValidity();
        vi.advanceTimersByTime(500);

        expect(ariaNotify).not.to.have.been.called;
      });

      it('should not announce when the field is disconnected', () => {
        el.remove();
        vi.advanceTimersByTime(500);

        expect(ariaNotify).not.to.have.been.called;
      });

      it('should not announce when the control is removed', () => {
        control.remove();
        vi.advanceTimersByTime(500);

        expect(ariaNotify).not.to.have.been.called;
      });
    });

    it('should keep the pending announcement when the same error is reported again', async () => {
      const ariaNotify = listenForAnnouncements(),
        control = el.querySelector('sl-text-field')!;

      control.reportValidity();
      control.reportValidity();
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledOnce;
    });

    it('should not show validation after calling setCustomValidity', async () => {
      el.querySelector('sl-text-field')?.setCustomValidity('Custom error');
      await el.updateComplete;

      expect(el.querySelector('sl-error')).not.to.exist;
    });

    it('should not show validation after calling setCustomValidity with a promise', async () => {
      el.querySelector('sl-text-field')?.setCustomValidity(Promise.resolve('Custom error'));
      await new Promise(resolve => setTimeout(resolve));

      expect(el.querySelector('sl-error')).not.to.exist;
    });

    it('should show custom validation after calling reportValidity', async () => {
      el.querySelector('sl-text-field')?.setCustomValidity('Custom error');
      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;

      expect(el.querySelector('sl-error')).to.have.text('Custom error');
      await waitForAnnouncement();
    });

    it('should show the builtin validation after resetting the custom validity', async () => {
      const textField = el.querySelector('sl-text-field');

      textField?.setCustomValidity('Custom error');
      textField?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      expect(el.querySelector('sl-error')).to.have.text('Custom error');

      textField?.setCustomValidity('');
      await el.updateComplete;

      expect(el.querySelector('sl-error')).to.have.text('Please fill in this field.');
    });

    it('should link the error to the form control when the invalid field is focused again', async () => {
      const input = el.querySelector('input');

      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      el.querySelector('sl-text-field')?.focus();
      await el.updateComplete;

      const error = el.querySelector('sl-error');

      expect(error).to.exist;
      expect(error).to.have.attribute('id');
      expect(error?.id).to.equal(input?.getAttribute('aria-describedby'));
    });

    it('should remove the aria-describedby when the error is resolved', async () => {
      const textField = el.querySelector('sl-text-field');

      textField?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      textField?.focus();
      await userEvent.keyboard('Valid input');

      expect(el.querySelector('sl-error')).not.to.exist;
      expect(el.querySelector('input')).not.to.have.attribute('aria-describedby');
    });
  });

  describe('custom hint', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form-field>
          <sl-hint slot="hint">Hint text</sl-hint>
          <sl-text-field></sl-text-field>
        </sl-form-field>
      `);

      // Wait for all slotchange microtasks to settle
      await new Promise(resolve => setTimeout(resolve));
    });

    it('should link the slotted hint to the form control', () => {
      const input = el.querySelector('input');

      expect(input).to.have.attribute('aria-describedby');
    });

    it('should remove the hint id from aria-describedby when the slotted hint is removed', async () => {
      const input = el.querySelector('input');

      el.querySelector('sl-hint')?.remove();
      await new Promise(resolve => setTimeout(resolve));

      expect(input).not.to.have.attribute('aria-describedby');
    });
  });

  describe('custom label', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form-field>
          <sl-label slot="label">My label</sl-label>
          <sl-text-field></sl-text-field>
        </sl-form-field>
      `);

      // Wait for all slotchange microtasks to settle
      await new Promise(resolve => setTimeout(resolve));
    });

    it('should link the slotted label to the form control', () => {
      const input = el.querySelector('input');

      expect(el.querySelector('label')?.htmlFor).to.equal(input?.id);
      expect(input?.labels).to.include(el.querySelector('label')!);
    });

    it('should unlink the label from the form control when the slotted label is removed', async () => {
      const input = el.querySelector('input');

      el.querySelector('sl-label')?.remove();
      await new Promise(resolve => setTimeout(resolve));

      expect(input?.labels).to.have.lengthOf(0);
    });
  });

  describe('mark', () => {
    const getMark = (): string | undefined =>
      el
        .querySelector('sl-label')
        ?.renderRoot.querySelector('.optional, .required')
        ?.textContent?.trim();

    // Wait for the slotchange events and the label to update
    const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 50));

    it('should mark the label', async () => {
      el = await fixture(html`
        <sl-form-field label="My label" mark="optional">
          <sl-text-field></sl-text-field>
        </sl-form-field>
      `);
      await settle();

      expect(getMark()).to.equal('(optional)');
    });

    it('should update the label when the mark changes', async () => {
      el = await fixture(html`
        <sl-form-field label="My label" mark="optional">
          <sl-text-field></sl-text-field>
        </sl-form-field>
      `);
      el.mark = 'required';
      await settle();

      expect(getMark()).to.be.undefined;
    });

    it('should mark a slotted label that replaces another label', async () => {
      el = await fixture(html`
        <sl-form-field mark="optional">
          <sl-label>My label</sl-label>
          <sl-text-field></sl-text-field>
        </sl-form-field>
      `);
      await settle();

      const label = document.createElement('sl-label');
      label.textContent = 'New label';
      el.querySelector('sl-label')?.replaceWith(label);
      await settle();

      expect(getMark()).to.equal('(optional)');
    });

    it('should keep the mark of a slotted label when the control is removed', async () => {
      el = await fixture(html`
        <sl-form-field mark="required">
          <sl-label mark="optional">My label</sl-label>
          <sl-text-field></sl-text-field>
        </sl-form-field>
      `);
      await settle();

      expect(getMark()).to.equal('(optional)');

      el.querySelector('sl-text-field')?.remove();
      await settle();

      expect(el.querySelector('sl-label')?.mark).to.equal('optional');
    });
  });

  describe('composite field', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form-field>
          <sl-radio-group required>
            <sl-radio value="1">Option 1</sl-radio>
            <sl-radio value="2">Option 2</sl-radio>
            <sl-radio value="3">Option 3</sl-radio>
          </sl-radio-group>
          <sl-text-field required></sl-text-field>
        </sl-form-field>
      `);
    });

    it('should show validation for all controls after calling reportValidity', async () => {
      el.querySelector('sl-radio-group')?.reportValidity();
      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;

      const errors = el.querySelectorAll('sl-error');
      expect(errors).to.have.lengthOf(2);
      expect(errors[1]).to.have.text('Please select an option.');
      expect(errors[0]).to.have.text('Please fill in this field.');
    });

    it('should remove the error once the control is valid', async () => {
      el.querySelector('sl-radio-group')?.reportValidity();
      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement(1000);

      el.querySelector('sl-radio')?.click();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(el.querySelector('sl-error')).to.have.text('Please fill in this field.');
      expect(el.querySelector('sl-radio-group')).not.to.have.attribute('aria-describedby');
    });
  });
});
