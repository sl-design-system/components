import { type SlAnnounceEvent } from '@sl-design-system/announcer';
import '@sl-design-system/radio-group/register.js';
import '@sl-design-system/text-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FormField } from './form-field.js';
import './register.js';

const waitForAnnouncement = (delay = 250): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, delay));

describe('sl-form-field', () => {
  let el: FormField;
  const announceListenerControllers: AbortController[] = [];

  const listenForAnnouncements = () => {
    const announceSpy = spy() as SinonSpy<[SlAnnounceEvent], void>,
      controller = new AbortController();

    announceListenerControllers.push(controller);
    document.body.addEventListener('sl-announce', announceSpy, { signal: controller.signal });

    return announceSpy;
  };

  afterEach(() => {
    announceListenerControllers.splice(0).forEach(controller => controller.abort());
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

    it('should add the hint-text slot to the hint before the text', async () => {
      el.hint = undefined;
      await el.updateComplete;

      const addedNodes: Node[] = [],
        observer = new MutationObserver(records => {
          records
            .filter(
              record => record.target instanceof HTMLElement && record.target.matches('sl-hint')
            )
            .forEach(record => addedNodes.push(...record.addedNodes));
        });

      observer.observe(el, { childList: true, subtree: true });

      el.hint = 'New hint';
      await el.updateComplete;

      observer.disconnect();

      expect(addedNodes).to.have.lengthOf(2);
      expect(addedNodes[0]).to.match('slot[name="hint-text"]');
      expect(addedNodes[1].textContent).to.equal('New hint');
    });

    it('should keep the hint-text slot when the hint changes', async () => {
      el.hint = 'New hint';
      await el.updateComplete;

      const hint = el.querySelector('sl-hint');

      expect(hint).to.have.text('New hint');
      expect(hint?.querySelectorAll('slot[name="hint-text"]')).to.have.lengthOf(1);
      expect(hint?.firstChild).to.match('slot[name="hint-text"]');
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

    it('should show validation after calling reportValidity', async () => {
      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;

      expect(el.querySelector('sl-error')).to.have.text('Please fill in this field.');
      await waitForAnnouncement();
    });

    it('should keep generated errors accessible when announceErrors is false', async () => {
      el.announceErrors = false;
      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;

      expect(el.querySelector('sl-error')).to.have.text('Please fill in this field.');
      expect(el.querySelector('sl-error')).not.to.have.attribute('aria-hidden');
    });

    it('should announce the validation message when invalid state is shown', async () => {
      const announceSpy = listenForAnnouncements();

      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      expect(announceSpy).to.have.been.calledOnce;
      expect(announceSpy).to.have.been.calledWithMatch({
        detail: { message: 'Please fill in this field.', force: true }
      });
    });

    it('should include the field label in announced validation messages', async () => {
      const announceSpy = listenForAnnouncements(),
        labelledField = await fixture<FormField>(html`
          <sl-form-field label="First name">
            <sl-text-field required></sl-text-field>
          </sl-form-field>
        `);

      labelledField.querySelector('sl-text-field')?.reportValidity();
      await labelledField.updateComplete;
      await waitForAnnouncement();

      expect(announceSpy).to.have.been.calledWithMatch({
        detail: { message: 'First name: Please fill in this field.', force: true }
      });
    });

    it('should not announce the same validation message twice in a row', async () => {
      const announceSpy = listenForAnnouncements(),
        textField = el.querySelector('sl-text-field');

      textField?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      textField?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      expect(announceSpy).to.have.been.calledOnce;
    });

    it('should announce validation messages for controls inside a shadow root', async () => {
      const announceSpy = listenForAnnouncements(),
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

      expect(announceSpy).to.have.been.calledOnce;
      expect(announceSpy).to.have.been.calledWithMatch({
        detail: { message: 'Name: Please fill in this field.', force: true }
      });
    });

    it('should not announce validation messages after the field is disconnected', async () => {
      const announceSpy = listenForAnnouncements();

      el.querySelector('sl-text-field')!.reportValidity();
      el.remove();
      await waitForAnnouncement();

      expect(announceSpy).not.to.have.been.called;
    });

    it('should not announce validation messages after the control is removed', async () => {
      const announceSpy = listenForAnnouncements(),
        control = el.querySelector('sl-text-field')!;

      control.reportValidity();
      control.remove();
      await waitForAnnouncement();

      expect(announceSpy).not.to.have.been.called;
    });

    it('should cancel pending announcements when the control becomes valid', async () => {
      const announceSpy = listenForAnnouncements(),
        control = el.querySelector('sl-text-field')!;

      control.reportValidity();
      control.value = 'Name';
      await control.updateComplete;
      control.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      expect(announceSpy).not.to.have.been.called;
    });

    it('should keep the pending announcement when the same error is reported again', async () => {
      const announceSpy = listenForAnnouncements(),
        control = el.querySelector('sl-text-field')!;

      control.reportValidity();
      control.reportValidity();
      await waitForAnnouncement();

      expect(announceSpy).to.have.been.calledOnce;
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

    it('should add the error-text slot to the error before the message', async () => {
      const addedNodes: Node[] = [],
        observer = new MutationObserver(records => {
          records
            .filter(
              record => record.target instanceof HTMLElement && record.target.matches('sl-error')
            )
            .forEach(record => addedNodes.push(...record.addedNodes));
        });

      observer.observe(el, { childList: true, subtree: true });

      el.querySelector('sl-text-field')?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      observer.disconnect();

      expect(addedNodes).to.have.lengthOf(2);
      expect(addedNodes[0]).to.match('slot[name="error-text"]');
      expect(addedNodes[1].textContent).to.equal('Please fill in this field.');
    });

    it('should keep the error-text slot when the message changes', async () => {
      const textField = el.querySelector('sl-text-field');

      textField?.setCustomValidity('Custom error');
      textField?.reportValidity();
      await el.updateComplete;
      await waitForAnnouncement();

      textField?.setCustomValidity('');
      await el.updateComplete;

      const error = el.querySelector('sl-error');

      expect(error).to.have.text('Please fill in this field.');
      expect(error?.querySelectorAll('slot[name="error-text"]')).to.have.lengthOf(1);
      expect(error?.firstChild).to.match('slot[name="error-text"]');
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
