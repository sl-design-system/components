import { type SlFormControlEvent } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
import { type Infotip } from '@sl-design-system/infotip';
import '@sl-design-system/infotip/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type TemplateResult, html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { RadioGroup } from './radio-group.js';
import { type Radio } from './radio.js';
import './register.js';

describe('sl-radio-group', () => {
  let el: RadioGroup;

  describe('initialization before connection', () => {
    it('should support synchronous form validation before being connected', async () => {
      el = document.createElement('sl-radio-group');
      el.name = 'option';
      el.formValue = '2';

      // Angular reactive forms can validate immediately after writing the initial value.
      expect(el.isConnected).to.be.false;
      expect(el.valid).to.be.true;
      expect(el.validationMessage).to.equal('');
      expect(el.formControlElement).to.equal(el);

      el.innerHTML = `
        <sl-radio value="1">Option 1</sl-radio>
        <sl-radio value="2">Option 2</sl-radio>
      `;
      await fixture(el);

      expect(el.formValue).to.equal('2');
      await expect.poll(() => el.radios?.map(radio => radio.checked)).toEqual([false, true]);
      expect(el.valid).to.be.true;
    });
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-radio-group aria-label="Options">
          <sl-radio value="1">Option 1</sl-radio>
          <sl-radio value="2">Option 2</sl-radio>
          <sl-radio value="3">Option 3</sl-radio>
        </sl-radio-group>
      `);
    });

    it('should have a role of radiogroup', () => {
      expect(el.elementInternals.role).to.equal('radiogroup');
    });

    it('should not be disabled', () => {
      const allDisabled = Array.from(el.querySelectorAll('sl-radio')).every(
        radio => radio.disabled
      );

      expect(el).not.to.have.attribute('disabled');
      expect(el.disabled).not.to.be.true;
      expect(allDisabled).to.be.false;
    });

    it('should be disabled when set', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el).to.have.attribute('disabled');
      expect(el.radios?.every(radio => radio.disabled)).to.be.true;
    });

    it('should not set an explicit size', () => {
      expect(el).not.to.have.attribute('size');
      expect(el.size).to.be.undefined;
      expect(el.radios?.every(radio => radio.size === undefined)).to.be.true;
    });

    it('should set a size when set', async () => {
      el.size = 'lg';
      await el.updateComplete;

      expect(el.radios?.every(radio => radio.size === 'lg')).to.be.true;
    });

    it('should not be required', () => {
      expect(el).not.to.have.attribute('required');
      expect(el.required).not.to.be.true;
    });

    it('should be required when set', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el).to.have.attribute('required');
    });

    it('should be valid', () => {
      expect(el.valid).to.be.true;
    });

    it('should not have a horizontal orientation', () => {
      expect(el.horizontal).not.to.be.true;
      expect(el).not.to.have.attribute('horizontal');
    });

    it('should be horizontal when set', async () => {
      el.horizontal = true;
      await el.updateComplete;

      expect(el).to.have.attribute('horizontal');
    });

    it('should be pristine', () => {
      expect(el.dirty).not.to.be.true;
    });

    it('should be dirty after clicking on a radio button', async () => {
      el.querySelector('sl-radio')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.dirty).to.be.true;
    });

    it('should be untouched', () => {
      expect(el.touched).not.to.be.true;
    });

    it('should emit an sl-update-state event after clicking the radio', async () => {
      const onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);
      el.querySelector('sl-radio')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onUpdateState).to.have.been.calledOnce;
    });

    it('should be touched after the radio loses focus', () => {
      const radio = el.querySelector('sl-radio');

      radio?.focus();
      radio?.blur();

      expect(el.touched).to.be.true;
    });

    it('should emit an sl-update-state event after the radio loses focus', () => {
      const radio = el.querySelector('sl-radio'),
        onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);

      radio?.focus();
      radio?.blur();

      expect(onUpdateState).to.have.been.calledOnce;
    });

    it('should focus the first radio after calling focus()', () => {
      el.focus();

      expect(document.activeElement).to.equal(el.querySelector('sl-radio'));
    });

    it('should emit an sl-change event when clicking an option', async () => {
      await el.updateComplete;
      const onChange = spy();

      el.addEventListener('sl-change', onChange);
      el.querySelectorAll('sl-radio')[1]?.click();

      await new Promise(resolve => setTimeout(resolve));

      expect(onChange).to.have.been.calledOnce;
    });

    it('should emit an sl-change event when pressing the space key on an option', async () => {
      const onChange = spy();

      el.addEventListener('sl-change', onChange);
      expect(onChange).not.to.have.been.called;

      el.querySelector('sl-radio')?.focus();
      await userEvent.keyboard('{Space}');

      expect(onChange).to.have.been.calledOnce;
    });

    it('should emit an sl-change event when pressing the enter key on an option', async () => {
      const onChange = spy();

      el.addEventListener('sl-change', onChange);
      el.querySelector('sl-radio')?.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(onChange).to.have.been.calledOnce;
    });

    it('should emit an sl-focus event when focusing the group', async () => {
      const onFocus = spy();

      el.addEventListener('sl-focus', onFocus);
      el.querySelector('sl-radio')?.focus();
      await new Promise(resolve => setTimeout(resolve));

      expect(onFocus).to.have.been.calledOnce;
    });

    it('should emit an sl-blur event when blurring the group', () => {
      const onBlur = spy();

      el.addEventListener('sl-blur', onBlur);
      el.querySelector('sl-radio')?.focus();
      el.querySelector('sl-radio')?.blur();

      expect(onBlur).to.have.been.calledOnce;
    });

    it('should not emit sl-blur or mark touched when focus moves between radios in the group', () => {
      const onBlur = spy(),
        onUpdateState = spy(),
        radios = Array.from(el.querySelectorAll('sl-radio'));

      el.addEventListener('sl-blur', onBlur);
      el.addEventListener('sl-update-state', onUpdateState);

      radios[0].focus();
      radios[1].focus();

      expect(onBlur).not.to.have.been.called;
      expect(el.touched).not.to.be.true;

      radios[1].blur();

      expect(onBlur).to.have.been.calledOnce;
      expect(el.touched).to.be.true;
    });

    it('should emit an sl-validate event when calling reportValidity', () => {
      const onValidate = spy();

      el.addEventListener('sl-validate', onValidate);
      el.reportValidity();

      expect(onValidate).to.have.been.calledOnce;
    });

    it('should emit an sl-validate event when selecting an option', async () => {
      const onValidate = spy();

      el.addEventListener('sl-validate', onValidate);
      el.querySelector('sl-radio')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onValidate).to.have.been.calledOnce;
    });

    it('should handle the navigating between options correctly', async () => {
      const radios = Array.from(el.querySelectorAll('sl-radio'));

      expect(radios.at(0)?.checked).to.be.false;
      expect(radios.at(0)?.tabIndex).to.equal(0);
      expect(radios.at(1)?.checked).to.be.false;
      expect(radios.at(1)?.tabIndex).to.equal(-1);

      radios.at(0)?.focus();
      await userEvent.keyboard('{Space}');

      expect(radios.at(0)?.checked).to.be.true;
      expect(radios.at(1)?.checked).to.be.false;

      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');

      expect(radios.at(0)?.checked).to.be.false;
      expect(radios.at(1)?.checked).to.be.true;
    });

    it('should handle left/right arrow keys when in horizontal mode', async () => {
      const radios = Array.from(el.querySelectorAll('sl-radio'));

      el.horizontal = true;
      await el.updateComplete;

      radios.at(0)?.focus();
      await userEvent.keyboard('{Space}');

      expect(radios.at(0)?.checked).to.be.true;
      expect(radios.at(1)?.checked).to.be.false;

      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard('{Enter}');

      expect(radios.at(0)?.checked).to.be.false;
      expect(radios.at(1)?.checked).to.be.true;
    });
  });

  describe('with infotips', () => {
    let radios: Radio[], infotips: Infotip[];

    beforeEach(async () => {
      const container = await fixture(html`
        <div>
          <button>Before</button>
          <sl-radio-group aria-label="Options">
            <sl-radio value="1">
              Option 1
              <sl-infotip slot="infotip">More info option 1</sl-infotip>
            </sl-radio>
            <sl-radio disabled value="2">
              Option 2
              <sl-infotip slot="infotip">More info option 2</sl-infotip>
            </sl-radio>
            <sl-radio value="3">Option 3</sl-radio>
            <sl-radio value="4">
              Option 4
              <sl-infotip slot="infotip">More info option 4</sl-infotip>
            </sl-radio>
          </sl-radio-group>
          <button>After</button>
        </div>
      `);

      el = container.querySelector('sl-radio-group')!;
      radios = Array.from(el.querySelectorAll('sl-radio'));
      infotips = Array.from(el.querySelectorAll('sl-infotip'));

      // Wait for the roving tabindex to be applied
      await new Promise(resolve => requestAnimationFrame(resolve));
    });

    it('should only focus the radios when pressing the down arrow key', async () => {
      el.focus();
      expect(document.activeElement).to.equal(radios[0]);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(radios[2]);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(radios[3]);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(radios[0]);
    });

    it('should only focus the radios when pressing the up arrow key', async () => {
      el.focus();

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).to.equal(radios[3]);

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).to.equal(radios[2]);

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).to.equal(radios[0]);
    });

    it('should focus the infotip of the focused radio when pressing Tab', async () => {
      el.focus();

      await userEvent.tab();
      expect(document.activeElement).to.equal(infotips[0]);

      await userEvent.tab({ shift: true });
      expect(document.activeElement).to.equal(radios[0]);

      await userEvent.keyboard('{ArrowUp}');
      await userEvent.tab();
      expect(document.activeElement).to.equal(infotips[2]);
      expect(el.value).to.equal('4');
    });

    it('should leave the group when pressing Tab on an infotip', async () => {
      el.focus();

      await userEvent.tab();
      await userEvent.tab();

      expect(document.activeElement).to.have.text('After');
    });

    it('should leave the group when pressing Tab on a radio without an infotip', async () => {
      radios[2].focus();

      await userEvent.tab();

      expect(document.activeElement).to.have.text('After');
    });

    it('should leave the group when pressing Shift+Tab on a radio', async () => {
      radios[2].focus();

      await userEvent.tab({ shift: true });

      expect(document.activeElement).to.have.text('Before');
    });

    it('should focus the selected radio when pressing Tab before the group', async () => {
      el.value = '3';
      await el.updateComplete;

      // Moving focus through the group applies the roving tabindex for the new value
      radios[2].focus();
      await userEvent.tab({ shift: true });
      await userEvent.tab();

      expect(document.activeElement).to.equal(radios[2]);
    });

    it('should not move focus when pressing the arrow keys in the popover of an infotip', async () => {
      const popover = infotips[0].renderRoot.querySelector('sl-popover')!;

      infotips[0].querySelector('div')!.style.blockSize = '200dvh';
      infotips[0].focus();

      await userEvent.keyboard('{Enter}');
      await expect.poll(() => popover.renderRoot.querySelector('[tabindex="0"]')).not.toBeNull();

      await userEvent.tab();
      expect(popover.matches(':focus-within')).to.be.true;

      await userEvent.keyboard('{ArrowDown}');
      expect(popover.matches(':focus-within')).to.be.true;
      expect(el.value).to.be.undefined;
    });

    it('should focus and select the next radio when pressing the down arrow key on an infotip', async () => {
      infotips[0].focus();

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).to.equal(radios[2]);
      expect(el.value).to.equal('3');
    });
  });

  describe('initial value', () => {
    it('should be valid when the initial value matches one of the options', async () => {
      el = await fixture(html`
        <sl-radio-group aria-label="Options" value="2" required>
          <sl-radio value="1">Option 1</sl-radio>
          <sl-radio value="2">Option 2</sl-radio>
          <sl-radio value="3">Option 3</sl-radio>
        </sl-radio-group>
      `);

      await new Promise(resolve => setTimeout(resolve));

      expect(el.value).to.equal('2');
      expect(el.valid).to.be.true;
    });

    it('should be invalid when the initial value does not match any of the options', async () => {
      el = await fixture(html`
        <sl-radio-group aria-label="Options" value="dummy" required>
          <sl-radio value="1">Option 1</sl-radio>
          <sl-radio value="2">Option 2</sl-radio>
          <sl-radio value="3">Option 3</sl-radio>
        </sl-radio-group>
      `);

      await new Promise(resolve => setTimeout(resolve));

      expect(el.value).to.equal('dummy');
      expect(el.valid).to.be.false;
    });
  });

  describe('validation', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-radio-group aria-label="Options">
          <sl-radio value="1">Option 1</sl-radio>
          <sl-radio value="2">Option 2</sl-radio>
          <sl-radio value="3">Option 3</sl-radio>
        </sl-radio-group>
      `);
    });

    it('should be invalid when required and no option is selected', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el.valid).to.be.false;
    });

    it('should have no validation message when valid', () => {
      expect(el.validationMessage).to.equal('');
    });

    it('should be valid when required and an option is selected', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el.valid).to.be.false;

      el.querySelector('sl-radio')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.valid).to.be.true;
    });

    it('should not have a show-validity attribute when reported', async () => {
      el.reportValidity();
      await el.updateComplete;

      expect(el).not.to.have.attribute('show-validity');
    });

    it('should have an invalid show-validity attribute when required and reported', async () => {
      el.required = true;
      await el.updateComplete;

      el.reportValidity();
      await el.updateComplete;

      expect(el).to.have.attribute('show-validity', 'invalid');
    });

    it('should emit an update-validity event when reported', async () => {
      const onUpdateValidity = spy();

      el.addEventListener('sl-update-validity', onUpdateValidity);
      el.reportValidity();
      await el.updateComplete;

      expect(onUpdateValidity).to.have.been.calledOnce;
    });

    it('should have a validation message when required and no option is selected', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el.validationMessage).to.equal('Please select an option.');
    });

    it('should have a custom validation message when it has a custom-validity attribute', async () => {
      el.setAttribute('custom-validity', 'Custom validation message');
      await el.updateComplete;

      expect(el.validationMessage).to.equal('Custom validation message');
    });

    it('should have a custom validation message after calling setCustomValidity', async () => {
      el.setCustomValidity('Custom validation message');
      await el.updateComplete;

      expect(el.validationMessage).to.equal('Custom validation message');
    });

    it('should have a custom validation message when calling setCustomValidity on validate', async () => {
      el.addEventListener('sl-validate', () => el.setCustomValidity('Custom validation message'));

      el.required = true;
      await el.updateComplete;

      el.querySelector('sl-radio')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.validationMessage).to.equal('Custom validation message');
    });
  });

  describe('selected option', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-radio-group aria-label="Options" value="2">
          <sl-radio value="1">Option 1</sl-radio>
          <sl-radio value="2">Option 2</sl-radio>
          <sl-radio value="3">Option 3</sl-radio>
        </sl-radio-group>
      `);
    });

    it('should have the right option selected to match the value', () => {
      const radios = Array.from(el.querySelectorAll('sl-radio'));

      expect(el.value).to.equal('2');

      expect(radios.at(0)?.checked).to.be.false;
      expect(radios.at(1)?.checked).to.be.true;
      expect(radios.at(2)?.checked).to.be.false;
    });

    it('should not emit an sl-change event on initial render when a value is set', async () => {
      const onChange = spy();

      el.addEventListener('sl-change', onChange);
      await el.updateComplete;

      expect(onChange).not.to.have.been.called;
    });

    it('should not break when the value does not match any of the options', async () => {
      const radios = Array.from(el.querySelectorAll('sl-radio'));

      el.setAttribute('value', 'dummy');
      await el.updateComplete;

      expect(el.value).to.equal('dummy');

      expect(radios.at(0)?.checked).to.be.false;
      expect(radios.at(1)?.checked).to.be.false;
      expect(radios.at(2)?.checked).to.be.false;
    });
  });

  describe('sl-change event', () => {
    it('should not be emitted during initial render with a value', async () => {
      const onChange = spy();

      document.body.addEventListener('sl-change', onChange);

      el = await fixture(html`
        <sl-radio-group aria-label="Options" value="2">
          <sl-radio value="1">Option 1</sl-radio>
          <sl-radio value="2">Option 2</sl-radio>
          <sl-radio value="3">Option 3</sl-radio>
        </sl-radio-group>
      `);

      expect(onChange).to.not.have.been.called;

      document.body.removeEventListener('sl-change', onChange);
    });

    it('should be emitted after initial render when a radio is checked', async () => {
      const onChange = spy();

      document.body.addEventListener('sl-change', onChange);

      el = await fixture(html`
        <sl-radio-group aria-label="Options" value="2">
          <sl-radio value="1">Option 1</sl-radio>
          <sl-radio value="2">Option 2</sl-radio>
          <sl-radio value="3">Option 3</sl-radio>
        </sl-radio-group>
      `);

      // Give the radios a chance to initialize
      await new Promise(resolve => setTimeout(resolve));

      el.querySelector<HTMLElement>('sl-radio[value="1"]')?.click();

      // Wait for the event to propagate
      await new Promise(resolve => setTimeout(resolve));

      expect(onChange).to.have.been.calledOnce;

      document.body.removeEventListener('sl-change', onChange);
    });
  });

  describe('form reset', () => {
    let form: HTMLFormElement;

    beforeEach(async () => {
      form = await fixture(html`
        <form>
          <sl-radio-group aria-label="Options" required>
            <sl-radio value="1">Option 1</sl-radio>
            <sl-radio value="2">Option 2</sl-radio>
            <sl-radio value="3">Option 3</sl-radio>
          </sl-radio-group>
        </form>
      `);

      el = form.firstElementChild as RadioGroup;
    });

    it('should change the value back to the initial state when the form is reset', async () => {
      el.querySelector('sl-radio')?.focus();
      await userEvent.keyboard('{Space}');

      expect(el.value).to.equal('1');

      form.reset();

      expect(el.value).to.be.undefined;
    });

    it('should reset the checked state of the radios', () => {
      const radio = el.querySelector('sl-radio');

      radio?.click();
      form.reset();

      expect(radio).not.to.have.attribute('checked');
    });

    it('should emit an sl-change event', () => {
      const onChange = spy();

      el.querySelector('sl-radio')?.click();

      el.addEventListener('sl-change', onChange);
      form.reset();

      expect(onChange).to.have.been.calledOnce;
    });
  });

  describe('form integration', () => {
    let el: FormIntegrationTestComponent;

    class FormIntegrationTestComponent extends LitElement {
      onFormControl: (event: SlFormControlEvent) => void = spy();

      override render(): TemplateResult {
        return html`
          <sl-form-field label="Label">
            <sl-radio-group aria-label="Options" @sl-form-control=${this.onFormControl}>
              <sl-radio>Option 1</sl-radio>
              <sl-radio>Option 2</sl-radio>
              <sl-radio>Option 3</sl-radio>
            </sl-radio-group>
          </sl-form-field>
        `;
      }
    }

    beforeEach(async () => {
      try {
        customElements.define('form-integration-test-component', FormIntegrationTestComponent);
      } catch {
        // empty
      }

      el = await fixture(html`<form-integration-test-component></form-integration-test-component>`);
    });

    it('should emit an sl-form-control event after first render', () => {
      expect(el.onFormControl).to.have.been.calledOnce;
    });

    it('should focus the first radio when the label is clicked', async () => {
      const radio = el.renderRoot.querySelector('sl-radio'),
        label = el.renderRoot.querySelector('label');

      label?.click();
      await el.updateComplete;

      expect(el.shadowRoot!.activeElement).to.equal(radio);
    });
  });
});
