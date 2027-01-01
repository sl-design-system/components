import '@sl-design-system/checkbox/register.js';
import '@sl-design-system/combobox/register.js';
import '@sl-design-system/date-field/register.js';
import '@sl-design-system/date-range-field/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/number-field/register.js';
import '@sl-design-system/radio-group/register.js';
import '@sl-design-system/search-field/register.js';
import '@sl-design-system/select/register.js';
import '@sl-design-system/text-area/register.js';
import '@sl-design-system/text-field/register.js';
import '@sl-design-system/time-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { type FormControl } from './form-control-mixin.js';
import { type Form } from './form.js';
import './register.js';

type Control = LitElement & FormControl & { readonly?: boolean };

const CONTROLS: Record<string, TemplateResult> = {
  'sl-checkbox': html`<sl-checkbox required>Label</sl-checkbox>`,
  'sl-checkbox-group': html`
    <sl-checkbox-group required><sl-checkbox value="1">One</sl-checkbox></sl-checkbox-group>
  `,
  'sl-combobox': html`
    <sl-combobox required>
      <sl-listbox><sl-option>One</sl-option></sl-listbox>
    </sl-combobox>
  `,
  'sl-date-field': html`<sl-date-field required></sl-date-field>`,
  'sl-date-range-field': html`<sl-date-range-field required></sl-date-range-field>`,
  'sl-number-field': html`<sl-number-field required></sl-number-field>`,
  'sl-radio-group': html`
    <sl-radio-group required><sl-radio value="1">One</sl-radio></sl-radio-group>
  `,
  'sl-search-field': html`<sl-search-field required></sl-search-field>`,
  'sl-select': html`<sl-select required><sl-option value="1">One</sl-option></sl-select>`,
  'sl-text-area': html`<sl-text-area required></sl-text-area>`,
  'sl-text-field': html`<sl-text-field required></sl-text-field>`,
  'sl-time-field': html`<sl-time-field required></sl-time-field>`
};

const READONLY = [
  'sl-date-field',
  'sl-date-range-field',
  'sl-number-field',
  'sl-search-field',
  'sl-text-area',
  'sl-text-field',
  'sl-time-field'
];

describe('validity of controls that are not validated', () => {
  let control: Control, fieldset: HTMLFieldSetElement, form: Form;

  const settle = async (): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 50));
    await control.updateComplete;
  };

  const setup = async (tag: string): Promise<void> => {
    form = await fixture<Form>(html`
      <sl-form>
        <fieldset>
          <sl-form-field label="Label">${CONTROLS[tag]}</sl-form-field>
        </fieldset>
      </sl-form>
    `);

    control = form.querySelector<Control>(tag)!;
    fieldset = form.querySelector('fieldset')!;

    await settle();
  };

  Object.keys(CONTROLS).forEach(tag => {
    describe(tag, () => {
      beforeEach(() => setup(tag));

      it('should be invalid when it is required and empty', () => {
        expect(control.valid).to.be.false;
        expect(form.valid).to.be.false;
      });

      it('should be valid while it is disabled', async () => {
        control.disabled = true;
        await settle();

        expect(control.valid).to.be.true;
        expect(form.valid).to.be.true;
        expect(form.reportValidity()).to.be.true;

        control.disabled = false;
        await settle();

        expect(control.valid).to.be.false;
        expect(form.valid).to.be.false;
      });

      it('should be valid inside a disabled fieldset', async () => {
        fieldset.disabled = true;
        await settle();

        expect(form.valid).to.be.true;
        expect(form.reportValidity()).to.be.true;

        fieldset.disabled = false;
        await settle();

        expect(form.valid).to.be.false;
      });

      it('should only show the error while it is not disabled', async () => {
        form.reportValidity();
        await settle();
        expect(control.showValidity).to.equal('invalid');

        control.disabled = true;
        await settle();
        expect(control.showValidity).to.be.undefined;

        control.disabled = false;
        await settle();
        expect(control.showValidity).to.equal('invalid');
      });
    });
  });

  READONLY.forEach(tag => {
    describe(`readonly ${tag}`, () => {
      beforeEach(() => setup(tag));

      it('should be valid while it is readonly', async () => {
        control.readonly = true;
        await settle();

        expect(control).to.have.attribute('readonly');
        expect(form.valid).to.be.true;
        expect(form.reportValidity()).to.be.true;

        control.readonly = false;
        await settle();

        expect(form.valid).to.be.false;
      });

      it('should only show the error while it is not readonly', async () => {
        form.reportValidity();
        await settle();

        control.readonly = true;
        await settle();
        expect(control.showValidity).to.be.undefined;

        control.readonly = false;
        await settle();
        expect(control.showValidity).to.equal('invalid');
      });
    });
  });
});
