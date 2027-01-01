import '@sl-design-system/combobox/register.js';
import '@sl-design-system/date-field/register.js';
import '@sl-design-system/date-range-field/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/search-field/register.js';
import { type SearchField } from '@sl-design-system/search-field';
import '@sl-design-system/select/register.js';
import '@sl-design-system/time-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

type Control = LitElement & {
  disabled?: boolean;
  readonly?: boolean;
  hidePicker?(): void;
  showPicker?(): void;
};

const PICKERS: Record<string, TemplateResult> = {
  'sl-date-field': html`<sl-date-field value="2025-06-01"></sl-date-field>`,
  'sl-date-range-field': html`
    <sl-date-range-field value="2025-06-01/2025-06-07"></sl-date-range-field>
  `,
  'sl-time-field': html`<sl-time-field value="12:00"></sl-time-field>`
};

const DROPDOWNS: Record<string, TemplateResult> = {
  'sl-combobox': html`
    <sl-combobox>
      <sl-listbox><sl-option>One</sl-option></sl-listbox>
    </sl-combobox>
  `,
  'sl-select': html`<sl-select><sl-option value="1">One</sl-option></sl-select>`
};

const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 100));

const isOpen = (control: Control): boolean =>
  !!control.renderRoot.querySelector('dialog[open], :popover-open');

describe('opening and closing pickers', () => {
  let control: Control;

  Object.entries(PICKERS).forEach(([tag, template]) => {
    describe(tag, () => {
      beforeEach(async () => {
        control = await fixture(template);
        await settle();
      });

      (['disabled', 'readonly'] as const).forEach(state => {
        it(`should not open when it is ${state}`, async () => {
          control[state] = true;
          await control.updateComplete;

          control.showPicker!();
          await settle();
          expect(isOpen(control)).to.be.false;

          expect(control.renderRoot.querySelector('sl-field-button')).to.have.attribute('disabled');
          control.renderRoot.querySelector<HTMLElement>('sl-field-button')!.click();
          await settle();
          expect(isOpen(control)).to.be.false;
        });

        it(`should close when it becomes ${state}`, async () => {
          control.showPicker!();
          await settle();
          expect(isOpen(control)).to.be.true;

          control[state] = true;
          await expect.poll(() => isOpen(control)).toBe(false);

          control[state] = false;
          await control.updateComplete;
          control.showPicker!();
          await expect.poll(() => isOpen(control)).toBe(true);
        });
      });
    });
  });

  Object.entries(DROPDOWNS).forEach(([tag, template]) => {
    describe(tag, () => {
      it('should close when it becomes disabled', async () => {
        control = await fixture(template);
        await settle();

        await userEvent.click(control);
        await expect.poll(() => isOpen(control)).toBe(true);

        control.disabled = true;
        await expect.poll(() => isOpen(control)).toBe(false);
        await settle();

        expect(control.matches(':focus-within')).to.be.false;
      });
    });
  });
});

describe('readonly search field', () => {
  it('should not be cleared by pressing Escape', async () => {
    const el = await fixture<SearchField>(
      html`<sl-search-field readonly value="Text"></sl-search-field>`
    );

    el.focus();
    await userEvent.keyboard('{Escape}');
    expect(el.value).to.equal('Text');

    el.readonly = false;
    await el.updateComplete;
    await userEvent.keyboard('{Escape}');
    expect(el.value).to.equal('');
  });
});
