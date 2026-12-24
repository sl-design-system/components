import '@sl-design-system/button/register.js';
import { type SlFormControlEvent } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type TemplateResult, html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import './register.js';
import { TextField } from './text-field.js';

describe('sl-text-field', () => {
  let el: TextField, input: HTMLInputElement;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-text-field></sl-text-field>`);
      input = el.querySelector('input')!;
    });

    it('should have an input slot', () => {
      const slot = el.renderRoot.querySelector('slot[name="input"]');

      expect(slot).to.exist;
    });

    it('should not be disabled', () => {
      expect(el).not.to.have.attribute('disabled');
      expect(el.disabled).not.to.be.true;
      expect(input.disabled).to.be.false;
    });

    it('should be disabled if set', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el).to.have.attribute('disabled');
      expect(input.disabled).to.be.true;
    });

    it('should not have a value', () => {
      expect(el.value).to.equal('');
      expect(input.value).to.equal('');
    });

    it('should have a value when set', async () => {
      el.value = 'my value';
      await el.updateComplete;

      expect(input.value).to.equal('my value');
    });

    it('should not have an explicit size', () => {
      expect(el).not.to.have.attribute('size');
      expect(el.size).to.be.undefined;
    });

    it('should have a large size when set', async () => {
      el.size = 'lg';
      await el.updateComplete;

      expect(el).to.have.attribute('size', 'lg');
    });

    it('should not have an explicit shape', () => {
      expect(el).not.to.have.attribute('shape');
      expect(el.shape).to.be.undefined;
    });

    it('should have a pill shape when set', async () => {
      el.shape = 'pill';
      await el.updateComplete;

      expect(el).to.have.attribute('shape', 'pill');
    });

    it('should not be readonly', () => {
      expect(el.readonly).not.to.be.true;
      expect(input.readOnly).to.be.false;
    });

    it('should be readonly when set', async () => {
      el.readonly = true;
      await el.updateComplete;

      expect(el).to.have.attribute('readonly');
      expect(input.readOnly).to.be.true;
    });

    it('should have autocomplete turned off', () => {
      expect(el.autocomplete).to.be.undefined;
      expect(input).to.have.attribute('autocomplete', 'off');
    });

    it('should have autocomplete when set', async () => {
      el.autocomplete = 'on';
      await el.updateComplete;

      expect(input).to.have.attribute('autocomplete', 'on');
    });

    it('should not have a placeholder', () => {
      expect(el.placeholder).to.be.undefined;
      expect(input).not.to.have.attribute('placeholder');
    });

    it('should have a placeholder when set', async () => {
      el.placeholder = 'my placeholder';
      await el.updateComplete;

      expect(input).to.have.attribute('placeholder', 'my placeholder');
    });

    it('should have a text type', () => {
      expect(el.type).to.equal('text');
      expect(input.type).to.equal('text');
    });

    it('should have a type when set', async () => {
      el.type = 'email';
      await el.updateComplete;

      expect(input.type).to.equal('email');
    });

    it('should not have a focus ring attribute', () => {
      expect(el).not.to.have.attribute('has-focus-ring');
      expect(el.hasFocusRing).not.to.be.true;
    });

    it('should have a focus ring attribute when the input has focus', async () => {
      input.focus();
      await el.updateComplete;

      expect(el).to.have.attribute('has-focus-ring');
      expect(el.hasFocusRing).to.be.true;
    });

    it('should not have a pattern by default', () => {
      expect(el.pattern).to.be.undefined;
      expect(input).not.to.have.attribute('pattern');
    });

    it('should have a pattern when set', async () => {
      el.pattern = '.{3,5}';
      await el.updateComplete;

      expect(input).to.have.attribute('pattern', '.{3,5}');
    });

    it('should not have a maxlength', () => {
      expect(el.maxLength).to.be.undefined;
      expect(el).not.to.have.attribute('maxlength');
    });

    it('should have a maxlength when set', async () => {
      el.maxLength = 3;
      await el.updateComplete;

      expect(input).to.have.attribute('maxlength', '3');
    });

    it('should not have a minlength', () => {
      expect(el.minLength).to.be.undefined;
      expect(el).not.to.have.attribute('minlength');
    });

    it('should have a minlength when set', async () => {
      el.minLength = 3;
      await el.updateComplete;

      expect(input).to.have.attribute('minlength', '3');
    });

    it('should not have a custom input size', () => {
      expect(el.inputSize).to.be.undefined;
    });

    it('should have a custom input size when set', async () => {
      el.inputSize = 10;
      await el.updateComplete;

      expect(el).to.have.attribute('input-size', '10');
      expect(input).to.have.attribute('size', '10');
    });

    it('should proxy the aria-disabled attribute to the input element', async () => {
      el.setAttribute('aria-disabled', 'true');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-disabled');
      expect(el.input).to.have.attribute('aria-disabled', 'true');
    });

    it('should proxy the aria-label attribute to the input element', async () => {
      el.setAttribute('aria-label', 'Label');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-label');
      expect(el.input).to.have.attribute('aria-label', 'Label');
    });

    it('should proxy the aria-labelledby attribute to the input element', async () => {
      el.setAttribute('aria-labelledby', 'id');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-labelledby');
      expect(el.input).to.have.attribute('aria-labelledby', 'id');
    });

    it('should proxy the aria-required attribute to the input element', async () => {
      el.setAttribute('aria-required', 'true');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-required');
      expect(el.input).to.have.attribute('aria-required', 'true');
    });

    it('should be pristine', () => {
      expect(el.dirty).not.to.be.true;
    });

    it('should be dirty after typing in the input', async () => {
      el.focus();
      await userEvent.keyboard('L');

      expect(el.dirty).to.be.true;
    });

    it('should emit an sl-update-state event after typing in the input', async () => {
      const onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);

      el.focus();
      await userEvent.keyboard('L');

      expect(onUpdateState).to.have.been.calledOnce;
    });

    it('should be untouched', () => {
      expect(el.touched).not.to.be.true;
    });

    it('should be touched after input loses focus', () => {
      input.focus();
      input.blur();

      expect(el.touched).to.be.true;
    });

    it('should emit an sl-update-state event after losing focus', () => {
      const onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);

      input.focus();
      input.blur();

      expect(onUpdateState).to.have.been.calledOnce;
    });

    it('should focus the input when focusing the element', () => {
      el.focus();

      expect(document.activeElement).to.equal(input);
    });

    it('should emit an sl-focus event when focusing the input', () => {
      const onFocus = spy();

      el.addEventListener('sl-focus', onFocus);
      input.focus();

      expect(onFocus).to.have.been.calledOnce;
    });

    it('should emit an sl-blur event when blurring the input', async () => {
      const onBlur = spy();

      el.addEventListener('sl-blur', onBlur);
      input.focus();
      await userEvent.tab();

      expect(onBlur).to.have.been.calledOnce;
    });

    it('should emit an sl-change event when typing in the input', async () => {
      const onInput = spy();

      el.addEventListener('sl-change', onInput);
      input.focus();
      await userEvent.keyboard('Lorem');

      expect(onInput.callCount).to.equal(5);
    });

    it('should emit an sl-validate event when calling reportValidity', () => {
      const onValidate = spy();

      el.addEventListener('sl-validate', onValidate);
      el.reportValidity();

      expect(onValidate).to.have.been.calledOnce;
    });

    it('should emit an sl-validate event when typing text', async () => {
      const onValidate = spy();

      el.addEventListener('sl-validate', onValidate);
      el.focus();
      await userEvent.keyboard('Lorem');

      expect(onValidate).to.have.been.callCount(5);
    });

    it('should not throw an error when querying state after the element has been disconnected', () => {
      const onError = spy();

      el.remove();

      try {
        el.updateValidity();
      } catch (error) {
        onError(error);
      }

      expect(onError).not.to.have.been.called;
    });
  });

  describe('aria attributes', () => {
    beforeEach(async () => {
      el = await fixture(
        html`<sl-text-field aria-label="my label" aria-disabled="true"></sl-text-field>`
      );
      input = el.querySelector('input')!;

      // Give time to rewrite arias
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should have an input with proper arias', () => {
      expect(el).not.to.have.attribute('aria-label', 'my label');
      expect(el).not.to.have.attribute('aria-disabled', 'true');
      expect(input).to.have.attribute('aria-label', 'my label');
      expect(input).to.have.attribute('aria-disabled', 'true');
    });
  });

  describe('invalid', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-text-field required></sl-text-field>`);
      input = el.querySelector('input')!;
    });

    it('should have an invalid input', () => {
      expect(input.matches(':invalid')).to.be.true;
      expect(input.validity.valid).to.be.false;
      expect(input.validity.valueMissing).to.be.true;
    });

    it('should have a validation message', () => {
      expect(el.validationMessage).to.equal('Please fill out this field.');
    });

    it('should have a custom validation message after calling setCustomValidity', () => {
      el.setCustomValidity('Custom validation message');

      expect(el.validationMessage).to.equal('Custom validation message');
    });

    it('should have a custom validation message if calling setCustomValidity in the sl-validate handler', async () => {
      el.addEventListener('sl-validate', () => el.setCustomValidity('Custom validation message'));

      el.focus();
      await userEvent.keyboard('L');

      expect(el.validationMessage).to.equal('Custom validation message');
    });

    it('should have a show-validity attribute when reported', async () => {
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

    it('should no longer show it is invalid after removing required', async () => {
      el.reportValidity();
      await el.updateComplete;

      el.required = false;
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(el.valid).to.be.true;
      expect(el).not.to.have.attribute('show-validity');
      expect(input).not.to.have.attribute('aria-invalid');
    });

    it('should show it is invalid after adding a pattern the value does not match', async () => {
      el.value = 'abc';
      await el.updateComplete;
      el.reportValidity();
      await el.updateComplete;

      expect(el).not.to.have.attribute('show-validity');

      el.pattern = '[0-9]+';
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(el.valid).to.be.false;
      expect(el).to.have.attribute('show-validity', 'invalid');
    });
  });

  describe('tooShort validation', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-text-field minlength="5"></sl-text-field>`);
      input = el.querySelector('input')!;
    });

    it('should return a localized tooShort message with plural forms', async () => {
      el.focus();
      await userEvent.keyboard('ab');

      expect(input.validity.tooShort).to.be.true;
      expect(el.getLocalizedValidationMessage()).to.equal(
        'Please enter at least 5 characters (you currently have 2 characters).'
      );
    });

    it('should use singular form when current length is 1', async () => {
      el.focus();
      await userEvent.keyboard('a');

      expect(input.validity.tooShort).to.be.true;
      expect(el.getLocalizedValidationMessage()).to.equal(
        'Please enter at least 5 characters (you currently have 1 character).'
      );
    });
  });

  describe('valid', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-text-field required value="foo"></sl-text-field>`);
      input = el.querySelector('input')!;
    });

    it('should have an valid input', () => {
      expect(input.matches(':valid')).to.be.true;
      expect(input.validity.valid).to.be.true;
      expect(input.validity.valueMissing).to.be.false;
    });

    it('should not have a validation message', () => {
      expect(el.validationMessage).to.equal('');
    });

    it('should have a valid show-validity attribute when reported and showValid is set', async () => {
      el.showValid = true;
      el.reportValidity();
      await el.updateComplete;

      expect(el).to.have.attribute('show-validity', 'valid');
    });

    it('should not show a correct icon when reported', async () => {
      el.reportValidity();
      await el.updateComplete;

      expect(el.renderRoot.querySelector('sl-icon')).not.to.exist;
    });

    it('should show a correct icon when show-valid and reported', async () => {
      el.showValid = true;
      el.reportValidity();
      await el.updateComplete;

      const icon = el.renderRoot.querySelector('sl-icon');
      expect(icon).to.exist;
      expect(icon).to.have.attribute('name', 'circle-check-solid');
    });
  });

  describe('slotted input', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-text-field>
          <input id="foo" slot="input" placeholder="I am a custom input" type="color" />
        </sl-text-field>
      `);

      input = el.querySelector('input')!;
    });

    it('should use the slotted input', () => {
      expect(el.input).to.equal(input);
    });

    it('should overwrite text field properties except for "type"', () => {
      expect(input).not.to.have.attribute('placeholder');
      expect(input.type).to.equal('color');
    });
  });

  describe('slotted prefix / suffix', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-text-field>
          <span slot="prefix">prefix example</span>
          <span slot="suffix">suffix example</span>
        </sl-text-field>
      `);
    });

    it('should use the slotted prefix', () => {
      const prefix = el.querySelector('[slot="prefix"]');

      expect(prefix).to.exist;
      expect(prefix).to.have.trimmed.text('prefix example');
    });

    it('should use the slotted suffix', () => {
      const prefix = el.querySelector('[slot="suffix"]');

      expect(prefix).to.exist;
      expect(prefix).to.have.trimmed.text('suffix example');
    });
  });

  describe('form integration', () => {
    let el: FormIntegrationTestComponent;

    class FormIntegrationTestComponent extends LitElement {
      onFormControl: (event: SlFormControlEvent) => void = spy();

      override render(): TemplateResult {
        return html`
          <sl-form>
            <sl-form-field label="Label">
              <sl-text-field @sl-form-control=${this.onFormControl}></sl-text-field>
            </sl-form-field>
          </sl-form>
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

    it('should focus the input when the label is clicked', async () => {
      const input = el.renderRoot.querySelector('input'),
        label = el.renderRoot.querySelector('label');

      label?.click();
      await el.updateComplete;

      expect(el.shadowRoot!.activeElement).to.equal(input);
    });

    it('should call requestSubmit after pressing Enter in the text-field', async () => {
      const form = el.renderRoot.querySelector('sl-form')!;

      spy(form, 'requestSubmit');

      el.renderRoot.querySelector('input')?.focus();
      await userEvent.keyboard('{Enter}');

      expect(form.requestSubmit).to.have.been.calledOnce;
    });

    it('should not call requestSubmit after pressing Enter if the keydown was default-prevented', async () => {
      const form = el.renderRoot.querySelector('sl-form')!,
        input = el.renderRoot.querySelector('input')!;

      spy(form, 'requestSubmit');

      input.addEventListener('keydown', event => event.preventDefault());
      input.focus();
      await userEvent.keyboard('{Enter}');

      expect(form.requestSubmit).not.to.have.been.called;
    });

    it('should not call requestSubmit after pressing Enter if readonly', async () => {
      const form = el.renderRoot.querySelector('sl-form')!;

      spy(form, 'requestSubmit');

      el.renderRoot.querySelector('sl-text-field')?.setAttribute('readonly', '');

      el.renderRoot.querySelector('input')?.focus();
      await userEvent.keyboard('{Enter}');

      expect(form.requestSubmit).not.to.have.been.called;
    });
  });

  describe('native form', () => {
    let form: HTMLFormElement, onSubmit: SinonSpy<[SubmitEvent], void>;

    const setup = async (content: TemplateResult): Promise<void> => {
      onSubmit = spy((event: SubmitEvent) => event.preventDefault());
      form = await fixture(html`<form @submit=${onSubmit}>${content}</form>`);
      el = form.querySelector('sl-text-field')!;
      input = el.querySelector('input')!;
      input.focus();
    };

    it('should submit once when it is the only field', async () => {
      await setup(html`<sl-text-field></sl-text-field>`);
      await userEvent.keyboard('Hello{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
    });

    it('should submit once when there is a single field and an sl-button', async () => {
      await setup(html`
        <sl-text-field></sl-text-field>
        <sl-button type="submit">Submit</sl-button>
      `);
      await userEvent.keyboard('Hello{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
    });

    it('should submit once when there are multiple fields and an sl-button', async () => {
      await setup(html`
        <sl-text-field></sl-text-field>
        <sl-text-field></sl-text-field>
        <sl-button type="submit">Submit</sl-button>
      `);
      await userEvent.keyboard('Hello{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
    });

    it('should submit once using the first native submit button', async () => {
      await setup(html`
        <sl-text-field></sl-text-field>
        <sl-text-field></sl-text-field>
        <button type="button">Other</button>
        <button name="action" value="save">Save</button>
        <button name="action" value="delete">Delete</button>
      `);
      await userEvent.keyboard('Hello{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
      expect(onSubmit.firstCall.args[0].submitter).to.equal(form.querySelector('[value="save"]'));
    });

    it('should submit once using an image button', async () => {
      await setup(html`
        <sl-text-field></sl-text-field>
        <input type="image" alt="Search" />
        <button>Submit</button>
      `);
      await userEvent.keyboard('Hello{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
      expect(onSubmit.firstCall.args[0].submitter).to.equal(
        form.querySelector('input[type="image"]')
      );
    });

    it('should submit once using a submit button outside the form', async () => {
      await setup(html`<sl-text-field></sl-text-field>`);
      form.id = 'outside-button-form';

      const button = document.createElement('button');
      button.setAttribute('form', form.id);
      form.after(button);

      await userEvent.keyboard('Hello{Enter}');
      button.remove();

      expect(onSubmit).to.have.been.calledOnce;
      expect(onSubmit.firstCall.args[0].submitter).to.equal(button);
    });

    it('should not submit when the image button is disabled', async () => {
      await setup(html`
        <sl-text-field></sl-text-field>
        <input type="image" alt="Search" disabled />
      `);
      await userEvent.keyboard('Hello{Enter}');

      expect(onSubmit).not.to.have.been.called;
    });

    it('should not submit when the native submit button is disabled', async () => {
      await setup(html`
        <sl-text-field></sl-text-field>
        <button disabled>Submit</button>
      `);
      await userEvent.keyboard('Hello{Enter}');

      expect(onSubmit).not.to.have.been.called;
    });

    it('should not submit when the form is invalid', async () => {
      await setup(html`<sl-text-field required></sl-text-field>`);
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).not.to.have.been.called;
    });

    it('should not submit when disabled', async () => {
      await setup(html`<sl-text-field disabled></sl-text-field>`);
      await userEvent.keyboard('{Enter}');
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

      expect(onSubmit).not.to.have.been.called;
    });

    it('should not submit when the keydown was default-prevented', async () => {
      await setup(html`<sl-text-field></sl-text-field>`);
      input.addEventListener('keydown', event => event.preventDefault());
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).not.to.have.been.called;
    });

    // Browsers cannot simulate an IME using real key presses
    it('should ignore Enter during IME composition', async () => {
      await setup(html`<sl-text-field></sl-text-field>`);

      const composing = new KeyboardEvent('keydown', {
          key: 'Enter',
          isComposing: true,
          bubbles: true,
          cancelable: true
        }),
        // Safari ends the composition before dispatching the keydown
        safari = new KeyboardEvent('keydown', {
          key: 'Enter',
          keyCode: 229,
          bubbles: true,
          cancelable: true
        });

      input.dispatchEvent(composing);
      input.dispatchEvent(safari);

      expect(onSubmit).not.to.have.been.called;
      expect(composing.defaultPrevented).to.be.false;
      expect(safari.defaultPrevented).to.be.false;
    });
  });

  describe('sl-form', () => {
    let onSubmit: SinonSpy;

    beforeEach(async () => {
      onSubmit = spy();

      const form = await fixture(html`
        <sl-form @sl-submit=${onSubmit}>
          <sl-text-field></sl-text-field>
          <sl-text-field></sl-text-field>
        </sl-form>
      `);

      input = form.querySelector('input')!;
      input.focus();
    });

    it('should submit once after pressing Enter', async () => {
      await userEvent.keyboard('Hello{Enter}');

      expect(onSubmit).to.have.been.calledOnce;
    });

    it('should ignore Enter during IME composition', () => {
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })
      );

      expect(onSubmit).not.to.have.been.called;
    });
  });
});
