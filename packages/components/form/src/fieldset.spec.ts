import { type Button } from '@sl-design-system/button';
import '@sl-design-system/button/register.js';
import '@sl-design-system/checkbox/register.js';
import '@sl-design-system/combobox/register.js';
import '@sl-design-system/date-field/register.js';
import '@sl-design-system/date-range-field/register.js';
import '@sl-design-system/editor/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/number-field/register.js';
import '@sl-design-system/radio-group/register.js';
import '@sl-design-system/search-field/register.js';
import '@sl-design-system/select/register.js';
import '@sl-design-system/switch/register.js';
import '@sl-design-system/text-area/register.js';
import '@sl-design-system/text-field/register.js';
import '@sl-design-system/time-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, html } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type FormControl } from './form-control-mixin.js';
import './register.js';

type Control = LitElement & FormControl & { readonly isDisabled: boolean };

const CONTROLS: Record<string, TemplateResult> = {
  'sl-checkbox': html`<sl-checkbox checked value="1">Label</sl-checkbox>`,
  'sl-checkbox-group': html`
    <sl-checkbox-group .value=${['1']}>
      <sl-checkbox value="1">One</sl-checkbox>
      <sl-checkbox value="2">Two</sl-checkbox>
    </sl-checkbox-group>
  `,
  'sl-combobox': html`
    <sl-combobox multiple .value=${['One']}>
      <sl-listbox>
        <sl-option>One</sl-option>
        <sl-option>Two</sl-option>
      </sl-listbox>
    </sl-combobox>
  `,
  'sl-date-field': html`<sl-date-field value="2025-06-01"></sl-date-field>`,
  'sl-date-range-field': html`
    <sl-date-range-field value="2025-06-01/2025-06-07"></sl-date-range-field>
  `,
  'sl-editor': html`<sl-editor .value=${'<p>Text</p>'}></sl-editor>`,
  'sl-number-field': html`<sl-number-field step-buttons="end" value="1"></sl-number-field>`,
  'sl-radio-group': html`
    <sl-radio-group value="1">
      <sl-radio value="1">One</sl-radio>
      <sl-radio value="2">Two</sl-radio>
    </sl-radio-group>
  `,
  'sl-search-field': html`<sl-search-field value="Text"></sl-search-field>`,
  'sl-select': html`
    <sl-select clearable value="1">
      <sl-option value="1">One</sl-option>
      <sl-option value="2">Two</sl-option>
    </sl-select>
  `,
  'sl-switch': html`<sl-switch checked value="1">Label</sl-switch>`,
  'sl-text-area': html`<sl-text-area value="Text"></sl-text-area>`,
  'sl-text-field': html`<sl-text-field value="Text"></sl-text-field>`,
  'sl-time-field': html`<sl-time-field value="12:00"></sl-time-field>`
};

/**
 * Returns the number of elements that can be reached using the Tab key. The start and end are
 * inputs, because Safari skips buttons by default.
 */
const countTabStops = async (container: HTMLElement): Promise<number> => {
  const start = container.querySelector<HTMLInputElement>('.start')!,
    end = container.querySelector<HTMLInputElement>('.end')!;

  start.focus();

  let count = 0;
  while (count < 20) {
    await userEvent.keyboard('{Tab}');

    if (document.activeElement === end) {
      return count;
    }

    count++;
  }

  return count;
};

describe('fieldset disabled', () => {
  Object.entries(CONTROLS).forEach(([tag, template]) => {
    describe(tag, () => {
      let container: HTMLElement, control: Control, fieldset: HTMLFieldSetElement;

      const settle = async (): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 50));
        await control.updateComplete;
      };

      beforeEach(async () => {
        container = await fixture(html`
          <div>
            <input aria-label="Start" class="start" />
            <fieldset disabled>
              <sl-form-field label="Label">${template}</sl-form-field>
            </fieldset>
            <input aria-label="End" class="end" />
          </div>
        `);

        control = container.querySelector<Control>(tag)!;
        fieldset = container.querySelector('fieldset')!;

        await settle();
      });

      it('should be disabled without changing its own disabled property', () => {
        expect(control.isDisabled).to.be.true;
        expect(control.matches(':state(disabled)')).to.be.true;
        expect(control.disabled).not.to.be.true;
        expect(control).not.to.have.attribute('disabled');
      });

      it('should disable the label', () => {
        expect(container.querySelector('sl-label')).to.have.attribute('disabled');
      });

      it('should not have any tab stops', async () => {
        expect(await countTabStops(container)).to.equal(0);
      });

      it('should have tab stops after enabling the fieldset', async () => {
        fieldset.disabled = false;
        await settle();

        expect(control.isDisabled).to.be.false;
        expect(control.matches(':state(disabled)')).to.be.false;
        expect(container.querySelector('sl-label')).not.to.have.attribute('disabled');
        expect(await countTabStops(container)).to.be.greaterThan(0);
      });

      it('should have the same tab stops after disabling and enabling the fieldset', async () => {
        fieldset.disabled = false;
        await settle();
        const count = await countTabStops(container);

        fieldset.disabled = true;
        await settle();
        fieldset.disabled = false;
        await settle();

        expect(await countTabStops(container)).to.equal(count);
      });

      it('should not change the value when clicking anything visible inside the control', async () => {
        const value = JSON.stringify(control.formValue);

        const clickAll = (root: ParentNode): void => {
          root.querySelectorAll<HTMLElement>('*').forEach(el => {
            // Skip anything the user can't click, such as the options in a closed popover
            if (el.isConnected && el.checkVisibility() && typeof el.click === 'function') {
              el.click();
            }

            if (el.shadowRoot) {
              clickAll(el.shadowRoot);
            }
          });
        };

        clickAll(control);
        clickAll(control.renderRoot);
        control.click();
        await settle();

        expect(JSON.stringify(control.formValue)).to.equal(value);
      });

      it('should stay disabled if it was disabled before the fieldset', async () => {
        control.disabled = true;
        await settle();
        fieldset.disabled = false;
        await settle();

        expect(control.isDisabled).to.be.true;
        expect(await countTabStops(container)).to.equal(0);

        control.disabled = false;
        await settle();

        expect(control.isDisabled).to.be.false;
        expect(await countTabStops(container)).to.be.greaterThan(0);
      });
    });
  });

  describe('open pickers', () => {
    ['sl-combobox', 'sl-date-field', 'sl-date-range-field', 'sl-select', 'sl-time-field'].forEach(
      tag => {
        it(`should close the picker of ${tag} when the fieldset is disabled`, async () => {
          const fieldset = await fixture<HTMLFieldSetElement>(html`
            <fieldset>${CONTROLS[tag]}</fieldset>
          `);

          const control = fieldset.querySelector<Control>(tag)!,
            isOpen = () =>
              !!control.renderRoot.querySelector(':popover-open, dialog[open]:not([popover])');

          await new Promise(resolve => setTimeout(resolve, 50));

          (
            control.querySelector<HTMLElement>('sl-select-button') ??
            control.renderRoot.querySelector<HTMLElement>('sl-field-button, button[slot="suffix"]')!
          ).click();
          await expect.poll(isOpen).toBe(true);

          fieldset.disabled = true;
          await expect.poll(isOpen).toBe(false);
        });
      }
    );
  });

  describe('sl-button', () => {
    let button: Button, form: HTMLFormElement;

    beforeEach(async () => {
      form = await fixture(html`
        <form>
          <fieldset disabled><sl-button type="submit">Submit</sl-button></fieldset>
        </form>
      `);
      button = form.querySelector('sl-button')!;
    });

    it('should not submit the form', () => {
      const onSubmit = vi.fn<(event: Event) => void>(event => event.preventDefault());

      form.addEventListener('submit', onSubmit);
      button.click();
      button.button.click();

      expect(button.button.disabled).to.be.true;
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('should submit the form after enabling the fieldset', async () => {
      const onSubmit = vi.fn<(event: Event) => void>(event => event.preventDefault());

      form.addEventListener('submit', onSubmit);
      form.querySelector('fieldset')!.disabled = false;
      await expect.poll(() => button.button.disabled).toBe(false);
      button.button.click();

      expect(onSubmit).toHaveBeenCalledOnce();
    });
  });
});
