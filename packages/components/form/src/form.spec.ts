import { ScopedElementsMap, ScopedElementsMixin } from '@open-wc/scoped-elements/lit-element.js';
import '@sl-design-system/checkbox/register.js';
import '@sl-design-system/date-field/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/select/register.js';
import { TextField } from '@sl-design-system/text-field';
import '@sl-design-system/text-field/register.js';
import '@sl-design-system/time-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FormField } from './form-field.js';
import { Form } from './form.js';
import { type Label } from './label.js';
import './register.js';

// The form field waits 250 ms, and `ariaNotify()` in the shared package another 150 ms
const waitForAnnouncement = (delay = 450): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, delay));

describe('sl-form', () => {
  let el: Form;
  let restoreAriaNotify: (() => void) | undefined;

  const listenForAnnouncements = (): SinonSpy<Parameters<Document['ariaNotify']>> => {
    const ariaNotify = spy(Document.prototype, 'ariaNotify');
    restoreAriaNotify = () => ariaNotify.restore();

    return ariaNotify;
  };

  interface SegmentedField extends HTMLElement {
    renderRoot: ShadowRoot;
    showValidity?: string;
    updateComplete: Promise<boolean>;
  }

  interface SelectField extends HTMLElement {
    dirty?: boolean;
    renderRoot: ShadowRoot;
    showValidity?: string;
    updateComplete: Promise<boolean>;
  }

  afterEach(() => {
    restoreAriaNotify?.();
    restoreAriaNotify = undefined;
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Foo">
            <sl-text-field name="foo" value="lorem"></sl-text-field>
          </sl-form-field>

          <sl-form-field label="Bar">
            <sl-text-field name="bar" required></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      // Give the form time to register the controls
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should register the form controls', () => {
      expect(el.controls).to.have.length(2);
      expect(el.controls[0]).to.equal(el.querySelector('sl-text-field[name="foo"]'));
      expect(el.controls[1]).to.equal(el.querySelector('sl-text-field[name="bar"]'));
    });

    it('should automatically register new form controls', async () => {
      const field = document.createElement('sl-form-field'),
        textField = document.createElement('sl-text-field');
      field.appendChild(textField);
      el.appendChild(field);

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.controls).to.have.length(3);
      expect(el.controls[2]).to.equal(textField);
    });

    it('should automatically unregister removed form controls', async () => {
      el.querySelector('sl-form-field')?.remove();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.controls).to.have.length(1);
      expect(el.controls[0]).to.equal(el.querySelector('sl-text-field[name="bar"]'));
    });

    it('should register the form fields', () => {
      expect(el.fields).to.have.length(2);
      expect(el.fields[0]).to.equal(el.querySelector('sl-form-field[label="Foo"]'));
      expect(el.fields[1]).to.equal(el.querySelector('sl-form-field[label="Bar"]'));
    });

    it('should automatically register new form fields', async () => {
      const field = document.createElement('sl-form-field'),
        textField = document.createElement('sl-text-field');
      field.appendChild(textField);
      el.appendChild(field);

      await el.updateComplete;

      expect(el.fields).to.have.length(3);
      expect(el.fields[2]).to.equal(field);
    });

    it('should automatically unregister removed form fields', async () => {
      el.querySelector('sl-form-field')?.remove();
      await el.updateComplete;

      expect(el.fields).to.have.length(1);
      expect(el.fields[0]).to.equal(el.querySelector('sl-form-field[label="Bar"]'));
    });

    it('should be valid if all controls are valid', async () => {
      expect(el.valid).to.be.false;

      el.querySelector<HTMLElement>('sl-text-field[name="bar"]')?.focus();
      await userEvent.keyboard('asdf');

      expect(el.valid).to.be.true;
    });

    it('should report validity of all form controls', async () => {
      const controls = el.querySelectorAll('sl-text-field');

      controls.forEach(c => spy(c, 'reportValidity'));

      expect(el.reportValidity()).to.be.false;
      expect(controls[0].reportValidity).to.have.been.calledOnce;
      expect(controls[1].reportValidity).to.have.been.calledOnce;
      await waitForAnnouncement(1000);
    });

    it('should announce all invalid required fields with context on reportValidity', async () => {
      const ariaNotify = listenForAnnouncements(),
        form = await fixture<Form>(html`
          <sl-form>
            <sl-form-field label="First name">
              <sl-text-field name="firstName" required></sl-text-field>
            </sl-form-field>
            <sl-form-field label="Last name">
              <sl-text-field name="lastName" required></sl-text-field>
            </sl-form-field>
          </sl-form>
        `);

      await new Promise(resolve => setTimeout(resolve, 50));

      form.reportValidity();
      await form.updateComplete;
      await waitForAnnouncement(1000);

      const messages = ariaNotify.getCalls().map(call => call.args[0]);

      expect(messages).to.eql([
        'First name: Please fill in this field.',
        'Last name: Please fill in this field.'
      ]);
    });

    it('should not announce field validation messages when announce-errors is false on the form', async () => {
      const ariaNotify = listenForAnnouncements(),
        form = await fixture<Form>(html`
          <sl-form announce-errors="false">
            <sl-form-field label="First name">
              <sl-text-field name="firstName" required></sl-text-field>
            </sl-form-field>
            <sl-form-field label="Last name">
              <sl-text-field name="lastName" required></sl-text-field>
            </sl-form-field>
          </sl-form>
        `);

      await new Promise(resolve => setTimeout(resolve, 50));

      form.reportValidity();
      await form.updateComplete;
      await waitForAnnouncement(1000);

      expect(ariaNotify).not.to.have.been.called;
      expect(form.querySelectorAll('sl-error')).to.have.length(2);
    });

    it('should have a value for the form', async () => {
      expect(el.value).to.deep.equal({ foo: 'lorem', bar: '' });

      el.querySelector<HTMLElement>('sl-text-field[name="bar"]')?.focus();
      await userEvent.keyboard('asdf');

      expect(el.value).to.deep.equal({ foo: 'lorem', bar: 'asdf' });
    });

    it('should mark required fields', () => {
      const allRequired = Array.from(el.querySelectorAll('sl-form-field')).every(
        field => field.mark === 'required'
      );

      expect(allRequired).to.be.true;
    });

    it('should highlight required fields in the label', () => {
      const labels = Array.from(el.querySelectorAll<Label>('sl-label')).map(label =>
        label.shadowRoot?.textContent?.trim()
      );

      expect(labels).to.eql(['', '(required)']);
    });

    it('should have a value', () => {
      expect(el.value).to.deep.equal({ foo: 'lorem', bar: '' });
    });

    it('should update the value when a field changes', async () => {
      el.querySelector<HTMLElement>('sl-text-field[name="bar"]')?.focus();
      await userEvent.keyboard('asdf');

      expect(el.value).to.deep.equal({ foo: 'lorem', bar: 'asdf' });
    });

    it('should be pristine', () => {
      expect(el.dirty).to.be.false;
      expect(el.pristine).to.be.true;
    });

    it('should be dirty after modifying a field', async () => {
      el.querySelector<HTMLElement>('sl-text-field[name="foo"]')?.focus();
      await userEvent.keyboard('asdf');

      expect(el.dirty).to.be.true;
      expect(el.pristine).to.be.false;
    });

    it('should be invalid', () => {
      expect(el.invalid).to.be.true;
      expect(el.valid).to.be.false;
    });

    it('should be valid after modifying a field', async () => {
      el.querySelector<HTMLElement>('sl-text-field[name="bar"]')?.focus();
      await userEvent.keyboard('asdf');

      expect(el.invalid).to.be.false;
      expect(el.valid).to.be.true;
    });

    it('should be untouched', () => {
      expect(el.touched).to.be.false;
      expect(el.untouched).to.be.true;
    });

    it('should be touched after focusing a field', () => {
      const input = el.querySelector<HTMLElement>('sl-text-field[name="bar"] input');

      input?.focus();
      input?.blur();

      expect(el.touched).to.be.true;
      expect(el.untouched).to.be.false;
    });

    it('should emit an sl-submit event when requestSubmit() is called and the form is valid', async () => {
      const onSubmit = spy();

      el.addEventListener('sl-submit', onSubmit);
      el.requestSubmit();
      await waitForAnnouncement(1000);

      expect(onSubmit).to.not.have.been.calledOnce;

      el.querySelector<HTMLElement>('sl-text-field[name="bar"]')?.focus();
      await userEvent.keyboard('asdf');

      el.requestSubmit();

      expect(onSubmit).to.have.been.calledOnce;
    });

    it('should not validate on blur by default', async () => {
      const textField = el.querySelector<TextField>('sl-text-field[name="bar"]'),
        input = textField?.formControlElement as HTMLInputElement | undefined;

      input!.value = 'invalid';
      input?.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      input?.focus();
      input?.blur();
      await new Promise(resolve => requestAnimationFrame(resolve));
      await textField?.updateComplete;

      expect(textField?.showValidity).to.be.undefined;
    });
  });

  describe('validate on blur', () => {
    it('should announce validation errors on blur when validate-on-blur is enabled', async () => {
      const ariaNotify = listenForAnnouncements();

      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Code">
            <sl-text-field name="code" required></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const textField = el.querySelector<TextField>('sl-text-field[name="code"]')!,
        input = textField.formControlElement as HTMLInputElement;

      input.focus();
      await userEvent.keyboard('x');
      await userEvent.keyboard('{Backspace}');

      input.blur();
      await new Promise(resolve => requestAnimationFrame(resolve));
      await textField.updateComplete;
      await waitForAnnouncement(1000);

      const messages = ariaNotify.getCalls().map(call => call.args[0]);

      expect(messages).to.eql(['Code: Please fill in this field.']);
    });

    it('should show format errors on blur, not while typing, after a previous valid blur', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Email">
            <sl-text-field name="email" type="email"></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const textField = el.querySelector<TextField>('sl-text-field[name="email"]')!,
        input = textField.formControlElement as HTMLInputElement;

      input.focus();
      input.blur();
      await new Promise(resolve => requestAnimationFrame(resolve));
      await textField.updateComplete;

      expect(textField.showValidity).to.be.undefined;

      input.focus();
      await userEvent.keyboard('abc');
      await textField.updateComplete;

      expect(textField.valid).to.be.false;
      expect(textField.showValidity).to.be.undefined;

      input.blur();
      await new Promise(resolve => requestAnimationFrame(resolve));
      await textField.updateComplete;

      expect(textField.showValidity).to.equal('invalid');
    });

    it('should validate invalid non-empty values on blur when opt-in is enabled', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Code">
            <sl-text-field name="code" required type="email"></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.validateOnBlur).to.be.true;
      expect(el.controls).to.have.length(1);

      const textField = el.controls[0] as TextField,
        input = textField.formControlElement as HTMLInputElement,
        reportValiditySpy = spy(textField, 'reportValidity');

      input.type = 'email';
      input.value = 'abc';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      textField.updateState({ dirty: true, touched: true });
      textField.updateValidity();
      await textField.updateComplete;

      expect(textField.dirty).to.be.true;
      expect(textField.formValue).to.equal('abc');
      expect(textField.validity.valueMissing).to.be.false;
      expect(textField.valid).to.be.false;
      reportValiditySpy.resetHistory();
      textField.dispatchEvent(new CustomEvent('sl-blur', { bubbles: true, composed: true }));
      await new Promise(resolve => requestAnimationFrame(resolve));
      await textField.updateComplete;

      expect(reportValiditySpy).to.have.been.calledOnce;
      expect(textField.showValidity).to.equal('invalid');
    });

    it('should validate pristine required non-empty invalid values on blur', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Email">
            <sl-text-field name="email" required type="email" value="abc"></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));
      await new Promise(resolve => requestAnimationFrame(resolve));

      const textField = el.querySelector<TextField>('sl-text-field[name="email"]')!,
        input = textField.formControlElement as HTMLInputElement,
        reportValiditySpy = spy(textField, 'reportValidity');

      expect(textField.dirty).to.be.false;
      expect(textField.formValue).to.equal('abc');
      expect(textField.valid).to.be.false;

      input.focus();
      input.blur();
      await new Promise(resolve => requestAnimationFrame(resolve));
      await textField.updateComplete;

      expect(reportValiditySpy).to.have.been.calledOnce;
      expect(textField.showValidity).to.equal('invalid');
    });

    it('should not validate empty required values on blur when only tabbing through', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Code">
            <sl-text-field name="code" required></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const textField = el.querySelector<TextField>('sl-text-field[name="code"]'),
        input = textField?.formControlElement as HTMLInputElement | undefined;

      input?.focus();
      input?.blur();
      await new Promise(resolve => requestAnimationFrame(resolve));
      await textField?.updateComplete;

      expect(textField?.showValidity).to.be.undefined;
    });

    it('should validate empty required values on blur when touched and then cleared', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Code">
            <sl-text-field name="code" required></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.validateOnBlur).to.be.true;
      expect(el.controls).to.have.length(1);

      const textField = el.controls[0] as TextField,
        input = textField.formControlElement as HTMLInputElement,
        reportValiditySpy = spy(textField, 'reportValidity');

      input.value = 'something';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      textField.updateState({ dirty: true, touched: true });
      textField.updateValidity();
      await textField.updateComplete;

      expect(textField.dirty).to.be.true;
      expect(textField.formValue).to.equal('something');

      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      textField.updateValidity();
      await textField.updateComplete;

      expect(textField.formValue).to.equal('');
      expect(textField.dirty).to.be.true;
      expect(textField.validity.valueMissing).to.be.true;

      reportValiditySpy.resetHistory();
      textField.dispatchEvent(new CustomEvent('sl-blur', { bubbles: true, composed: true }));
      await new Promise(resolve => requestAnimationFrame(resolve));
      await textField.updateComplete;

      expect(reportValiditySpy).to.have.been.calledOnce;
      expect(textField.showValidity).to.equal('invalid');
    });

    it('should validate a required checkbox on blur after checking and unchecking with mouse', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Checkbox">
            <sl-checkbox name="checkbox" required>Check me</sl-checkbox>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const checkbox = el.querySelector<
          HTMLElement & {
            checked?: boolean;
            showValidity?: string;
            updateComplete: Promise<boolean>;
          }
        >('sl-checkbox[name="checkbox"]')!,
        label = checkbox.querySelector('label')!;

      await userEvent.click(label);
      await userEvent.click(label);
      await userEvent.click(document.body);
      await new Promise(resolve => requestAnimationFrame(resolve));
      await checkbox.updateComplete;

      expect(checkbox.checked).to.be.false;
      expect(checkbox.showValidity).to.equal('invalid');
    });

    it('should validate a required checkbox group on blur after checking and unchecking with mouse', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Checkbox group">
            <sl-checkbox-group name="checkboxGroup" required>
              <sl-checkbox value="1">Check me</sl-checkbox>
              <sl-checkbox value="2">No me</sl-checkbox>
            </sl-checkbox-group>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const checkboxGroup = el.querySelector<
          HTMLElement & { showValidity?: string; updateComplete: Promise<boolean> }
        >('sl-checkbox-group[name="checkboxGroup"]')!,
        checkbox = checkboxGroup.querySelector('sl-checkbox')!,
        label = checkbox.querySelector('label')!;

      await userEvent.click(label);
      await userEvent.click(label);
      await userEvent.click(document.body);
      await new Promise(resolve => requestAnimationFrame(resolve));
      await checkboxGroup.updateComplete;

      expect(checkboxGroup.showValidity).to.equal('invalid');
    });

    it('should not validate a required select immediately after clearing', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Select">
            <sl-select clearable required value="1">
              <sl-option value="1">Option 1</sl-option>
              <sl-option value="2">Option 2</sl-option>
              <sl-option value="3">Option 3</sl-option>
            </sl-select>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const select = el.querySelector<SelectField>('sl-select')!,
        clearButton = select.renderRoot.querySelector('button[aria-label]') as HTMLButtonElement;

      await userEvent.click(clearButton);
      await select.updateComplete;

      expect(select.dirty).to.be.true;
      expect(select.showValidity).to.be.undefined;
    });

    it('should validate a required select on blur after clearing', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Select">
            <sl-select clearable required value="1">
              <sl-option value="1">Option 1</sl-option>
              <sl-option value="2">Option 2</sl-option>
              <sl-option value="3">Option 3</sl-option>
            </sl-select>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const select = el.querySelector<SelectField>('sl-select')!,
        clearButton = select.renderRoot.querySelector('button[aria-label]') as HTMLButtonElement;

      await userEvent.click(clearButton);
      await userEvent.click(document.body);
      await new Promise(resolve => requestAnimationFrame(resolve));
      await select.updateComplete;

      expect(select.dirty).to.be.true;
      expect(select.showValidity).to.equal('invalid');
    });

    it('should not validate partial date input on blur by default', async () => {
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Date">
            <sl-date-field name="date" required></sl-date-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const dateField = el.querySelector<SegmentedField>('sl-date-field')!,
        firstPart = dateField.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')!;

      firstPart.focus();
      await userEvent.keyboard('1');
      await userEvent.click(document.body);
      await new Promise(resolve => requestAnimationFrame(resolve));
      await dateField.updateComplete;

      expect(dateField.showValidity).to.be.undefined;
    });

    it('should validate partial date input on blur when opt-in is enabled', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Date">
            <sl-date-field name="date" required></sl-date-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const dateField = el.querySelector<SegmentedField>('sl-date-field')!,
        firstPart = dateField.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')!;

      firstPart.focus();
      await userEvent.keyboard('1');
      await userEvent.click(document.body);
      await new Promise(resolve => requestAnimationFrame(resolve));
      await dateField.updateComplete;

      expect(dateField.showValidity).to.equal('invalid');
    });

    it('should not validate partial time input on blur by default', async () => {
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Time">
            <sl-time-field name="time" required></sl-time-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const timeField = el.querySelector<SegmentedField>('sl-time-field')!,
        firstPart = timeField.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')!;

      firstPart.focus();
      await userEvent.keyboard('1');
      await userEvent.click(document.body);
      await new Promise(resolve => requestAnimationFrame(resolve));
      await timeField.updateComplete;

      expect(timeField.showValidity).to.be.undefined;
    });

    it('should validate partial time input on blur when opt-in is enabled', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Time">
            <sl-time-field name="time" required></sl-time-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const timeField = el.querySelector<SegmentedField>('sl-time-field')!,
        firstPart = timeField.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')!;

      firstPart.focus();
      await userEvent.keyboard('1');
      await userEvent.click(document.body);
      await new Promise(resolve => requestAnimationFrame(resolve));
      await timeField.updateComplete;

      expect(timeField.showValidity).to.equal('invalid');
    });

    it('should still validate empty required values on submit when opt-in is enabled', async () => {
      el = await fixture(html`
        <sl-form validate-on-blur>
          <sl-form-field label="Code">
            <sl-text-field name="code" required></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));

      const textField = el.querySelector<TextField>('sl-text-field[name="code"]');

      expect(el.reportValidity()).to.be.false;
      await textField?.updateComplete;

      expect(textField?.showValidity).to.equal('invalid');
    });
  });

  describe('reset', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Foo">
            <sl-text-field name="foo" value="lorem"></sl-text-field>
          </sl-form-field>

          <sl-form-field label="Bar">
            <sl-text-field name="bar" required></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);
      // Give the form time to register the controls
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should reset the form', async () => {
      expect(el.value).to.deep.equal({ foo: 'lorem', bar: '' });
      el.querySelector<HTMLElement>('sl-text-field[name="foo"]')?.focus();
      await userEvent.keyboard('{Backspace}');
      await userEvent.keyboard('{Backspace}');
      await userEvent.keyboard('{Backspace}');
      await userEvent.keyboard('{Backspace}');
      await userEvent.keyboard('{Backspace}');

      el.querySelector<HTMLElement>('sl-text-field[name="bar"]')?.focus();
      await userEvent.keyboard('asdf');

      expect(el.value).to.deep.equal({ foo: '', bar: 'asdf' });

      el.reset();

      expect(el.value).to.deep.equal({ foo: 'lorem', bar: '' });
    });

    it('should emit an sl-reset event when reset() is called', () => {
      const onReset = spy();

      el.addEventListener('sl-reset', onReset);
      el.reset();

      expect(onReset).to.have.been.calledOnce;
    });
  });

  describe('autofocus', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Foo">
            <sl-text-field name="foo" autofocus></sl-text-field>
          </sl-form-field>

          <sl-form-field label="Bar">
            <sl-text-field name="bar"></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);
      // Give the form time to register the controls
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should have focus on the first field', () => {
      expect(el.querySelector('sl-text-field[name="foo"] input')).to.have.focus;
    });
  });

  describe('array values', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Items">
            <sl-text-field name="items[0]" value="Lorem"></sl-text-field>
            <sl-text-field name="items[1]" value="Ipsum"></sl-text-field>
            <sl-text-field name="items[2]" value="Dolar"></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      // Give the form time to register the controls
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should have an array value', () => {
      expect(el.value).to.deep.equal({ items: ['Lorem', 'Ipsum', 'Dolar'] });
    });

    it('should update the value when a control is added', async () => {
      const textField = document.createElement('sl-text-field');
      textField.name = 'items[3]';
      textField.value = 'Sit';

      el.querySelector('sl-form-field')?.appendChild(textField);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.value).to.deep.equal({ items: ['Lorem', 'Ipsum', 'Dolar', 'Sit'] });
    });

    it('should update the value when a control is removed', async () => {
      el.querySelector('sl-text-field[name="items[2]"]')?.remove();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.value).to.deep.equal({ items: ['Lorem', 'Ipsum'] });
    });
  });

  describe('mark optional fields', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Foo">
            <sl-text-field name="foo" value="lorem"></sl-text-field>
          </sl-form-field>

          <sl-form-field label="Bar">
            <sl-text-field name="bar" required></sl-text-field>
          </sl-form-field>

          <sl-form-field label="Baz">
            <sl-text-field name="baz" required></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);
    });

    it('should mark optional fields', () => {
      const allOptional = Array.from(el.querySelectorAll('sl-form-field')).every(
        field => field.mark === 'optional'
      );

      expect(allOptional).to.be.true;
    });

    it('should highlight optional fields in the label', () => {
      const labels = Array.from(el.querySelectorAll<Label>('sl-label')).map(label =>
        label.shadowRoot?.textContent?.trim()
      );

      expect(labels).to.eql(['(optional)', '', '']);
    });
  });

  describe('mark', () => {
    // Nested updates: form -> form field -> label
    const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 50));

    const getMarks = (): Array<string | undefined> =>
      Array.from(el.querySelectorAll<Label>('sl-label')).map(label =>
        label.renderRoot.querySelector('.optional, .required')?.textContent?.trim()
      );

    const addField = (required: boolean): FormField => {
      const field = document.createElement('sl-form-field'),
        control = document.createElement('sl-text-field');

      field.label = 'Added';
      control.required = required;
      field.append(control);
      el.append(field);

      return field;
    };

    describe('automatic', () => {
      beforeEach(async () => {
        el = await fixture(html`
          <sl-form>
            <sl-form-field label="Optional">
              <sl-text-field></sl-text-field>
            </sl-form-field>
            <sl-form-field label="Required">
              <sl-text-field required></sl-text-field>
            </sl-form-field>
          </sl-form>
        `);
        await settle();
      });

      it('should not have a mark by default', () => {
        expect(el.mark).to.be.undefined;
      });

      it('should mark the required fields when there are as many required as optional fields', () => {
        expect(getMarks()).to.deep.equal([undefined, '(required)']);
      });

      it('should update all labels when the majority changes', async () => {
        const field = addField(true);
        await settle();

        expect(getMarks()).to.deep.equal(['(optional)', undefined, undefined]);

        field.remove();
        await settle();

        expect(getMarks()).to.deep.equal([undefined, '(required)']);
      });
    });

    describe('explicit', () => {
      beforeEach(async () => {
        el = await fixture(html`
          <sl-form mark="required">
            <sl-form-field label="Optional">
              <sl-text-field></sl-text-field>
            </sl-form-field>
            <sl-form-field label="Required">
              <sl-text-field required></sl-text-field>
            </sl-form-field>
            <sl-form-field label="Also required">
              <sl-text-field required></sl-text-field>
            </sl-form-field>
          </sl-form>
        `);
        await settle();
      });

      it('should mark the required fields, even if they are the majority', () => {
        expect(getMarks()).to.deep.equal([undefined, '(required)', '(required)']);
      });

      it('should mark the optional fields, even if they are the majority', async () => {
        el.mark = 'optional';
        addField(false);
        addField(false);
        await settle();

        expect(getMarks()).to.deep.equal([
          '(optional)',
          undefined,
          undefined,
          '(optional)',
          '(optional)'
        ]);
      });

      it('should keep marking the same kind of fields when fields are added or removed', async () => {
        const fields = [addField(true), addField(true)];
        await settle();

        expect(getMarks()).to.deep.equal([
          undefined,
          '(required)',
          '(required)',
          '(required)',
          '(required)'
        ]);

        fields.forEach(field => field.remove());
        await settle();

        expect(getMarks()).to.deep.equal([undefined, '(required)', '(required)']);
      });

      it('should update all labels when the mark changes', async () => {
        el.mark = 'optional';
        await settle();

        expect(getMarks()).to.deep.equal(['(optional)', undefined, undefined]);
      });

      it('should mark the smallest group again when the mark is removed', async () => {
        el.removeAttribute('mark');
        await settle();

        expect(getMarks()).to.deep.equal(['(optional)', undefined, undefined]);
      });

      it('should not override the mark of a slotted label', async () => {
        const field = document.createElement('sl-form-field');
        field.innerHTML =
          '<sl-label mark="optional">Slotted</sl-label><sl-text-field></sl-text-field>';
        el.append(field);
        await settle();

        expect(getMarks().at(-1)).to.equal('(optional)');

        el.mark = undefined;
        await settle();
        el.mark = 'required';
        await settle();

        expect(getMarks().at(-1)).to.equal('(optional)');
      });
    });
  });

  describe('custom components', () => {
    class customComponent extends ScopedElementsMixin(LitElement) {
      static override get scopedElements(): ScopedElementsMap {
        return {
          'sl-form-field': FormField,
          'sl-text-field': TextField
        };
      }

      override render() {
        return html`
          blaaa
          <sl-form-field label="Text field">
            <sl-text-field name="customTextField" required></sl-text-field>
          </sl-form-field>
        `;
      }
    }

    beforeEach(async () => {
      try {
        customElements.define('custom-component', customComponent);
      } catch {
        /* empty */
      }
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Text field">
            <sl-text-field name="textField" placeholder="Placeholder" required></sl-text-field>
          </sl-form-field>
          <custom-component></custom-component>
        </sl-form>
      `);
    });

    it('should register the form controls INSIDE custom components', async () => {
      const customComponent = el.querySelector('custom-component');
      expect(customComponent).to.exist;

      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 200));

      const types = el.controls.map(c => c.constructor.name);
      expect(types).to.deep.equal(['TextField', 'TextField']);
    });
  });

  describe('updateComplete', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-form>
          <sl-form-field label="Foo">
            <sl-text-field name="foo" value="lorem"></sl-text-field>
          </sl-form-field>

          <sl-form-field label="Bar">
            <sl-text-field name="bar" value="ipsum" required></sl-text-field>
          </sl-form-field>
        </sl-form>
      `);

      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should be valid when the form is valid', async () => {
      expect(el.valid).to.be.true;

      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should be invalid when the form is invalid', async () => {
      const textField = el.querySelector<TextField>('sl-text-field[name="bar"]');
      if (textField) {
        textField.value = '';
      }

      await el.updateComplete;

      expect(el.valid).to.be.false;
    });

    it('should wait for form controls to update before returning validity', async () => {
      const textField = el.querySelector<TextField>('sl-text-field[name="bar"]');
      expect(el.valid).to.be.true;

      if (textField) {
        textField.value = '';
      }

      expect(el.valid).to.be.true;
      await el.updateComplete;
      expect(el.valid).to.be.false;
    });

    it('should handle multiple controls changing at once', async () => {
      const fooField = el.querySelector<TextField>('sl-text-field[name="foo"]');
      const barField = el.querySelector<TextField>('sl-text-field[name="bar"]');

      if (fooField) {
        fooField.value = '';
      }
      if (barField) {
        barField.value = '';
      }

      await el.updateComplete;
      expect(el.valid).to.be.false;
    });

    it('should return correct validity after field becomes valid again', async () => {
      const barField = el.querySelector<TextField>('sl-text-field[name="bar"]');

      if (barField) {
        barField.value = '';
      }
      await el.updateComplete;
      expect(el.valid).to.be.false;

      if (barField) {
        barField.value = 'new value';
      }
      await el.updateComplete;
      expect(el.valid).to.be.true;
    });
  });
});
