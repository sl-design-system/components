import { type Button } from '@sl-design-system/button';
import { type TextField } from '@sl-design-system/text-field';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { type Grid } from './grid.js';
import { type GridTextFieldColumn } from './text-field-column.js';
import './register.js';
import { waitForAriaForwarding, waitForGridToRenderData } from './utils.js';

type Person = { firstName: string; lastName: string; address: { zip: string } };

describe('sl-grid-text-field-column', () => {
  let el: Grid;
  const personLabel = ({ firstName, lastName }: Person): string => `${firstName} ${lastName}`;

  beforeEach(async () => {
    el = await fixture(html`
      <sl-grid
        .items=${[
          { firstName: 'John', lastName: 'Doe', address: { zip: '12345' } },
          { firstName: 'Jane', lastName: 'Smith', address: { zip: '54321' } }
        ]}>
        <sl-grid-column path="firstName"></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
        <sl-grid-text-field-column
          path="address.zip"
          .formControlLabel=${personLabel}></sl-grid-text-field-column>
      </sl-grid>
    `);

    await waitForGridToRenderData(el);
  });

  it('should add an accessible name to the text field', async () => {
    const textField = el.renderRoot.querySelector<TextField>(
      'tbody tr:first-of-type sl-text-field'
    );

    expect(textField).to.exist;
    await textField!.updateComplete;
    await waitForAriaForwarding();

    expect(textField!.input).to.have.attribute('aria-label', 'Zip John Doe');
  });

  describe('required', () => {
    let column: GridTextFieldColumn;

    beforeEach(() => {
      column = el.querySelector('sl-grid-text-field-column')!;
    });

    it('should not have required text fields by default', () => {
      const textFields = Array.from(el.renderRoot.querySelectorAll<TextField>('sl-text-field'));

      expect(textFields).to.have.length(2);
      expect(textFields.every(textField => !textField.required)).to.be.true;
    });

    it('should make the text fields required when set', async () => {
      column.required = true;
      await column.updateComplete;
      await el.updateComplete;

      const textFields = Array.from(el.renderRoot.querySelectorAll<TextField>('sl-text-field'));

      expect(textFields.every(textField => textField.required)).to.be.true;
    });

    it('should make an empty text field invalid when required', async () => {
      column.required = true;
      await column.updateComplete;
      await el.updateComplete;

      const textField = el.renderRoot.querySelector<TextField>('sl-text-field')!;
      textField.value = '';
      await textField.updateComplete;

      expect(textField.valid).to.be.false;
    });

    it('should no longer require the text fields when unset', async () => {
      column.required = true;
      await column.updateComplete;
      await el.updateComplete;

      column.required = false;
      await column.updateComplete;
      await el.updateComplete;

      const textFields = Array.from(el.renderRoot.querySelectorAll<TextField>('sl-text-field'));

      expect(textFields.every(textField => !textField.required)).to.be.true;
    });

    it('should no longer show an empty text field is invalid after unsetting required', async () => {
      column.required = true;
      await column.updateComplete;
      await el.updateComplete;

      const textField = el.renderRoot.querySelector<TextField>('sl-text-field')!;
      textField.value = '';
      await textField.updateComplete;
      textField.reportValidity();
      await textField.updateComplete;

      expect(textField).to.have.attribute('show-validity', 'invalid');

      column.required = false;
      await column.updateComplete;
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));
      await textField.updateComplete;

      expect(textField.valid).to.be.true;
      expect(textField).not.to.have.attribute('show-validity');
    });
  });

  describe('maxlength', () => {
    let column: GridTextFieldColumn;

    beforeEach(() => {
      column = el.querySelector('sl-grid-text-field-column')!;
    });

    it('should not have a max length by default', () => {
      const textFields = Array.from(el.renderRoot.querySelectorAll<TextField>('sl-text-field'));

      expect(textFields.every(textField => textField.maxLength === undefined)).to.be.true;
    });

    it('should set the max length on the text fields when set', async () => {
      column.maxLength = 5;
      await column.updateComplete;
      await el.updateComplete;

      const textFields = Array.from(el.renderRoot.querySelectorAll<TextField>('sl-text-field'));

      expect(textFields.every(textField => textField.maxLength === 5)).to.be.true;
    });

    it('should set the maxlength attribute on the inputs when set', async () => {
      column.maxLength = 5;
      await column.updateComplete;
      await el.updateComplete;

      const textField = el.renderRoot.querySelector<TextField>('sl-text-field')!;
      await textField.updateComplete;

      expect(textField.input).to.have.attribute('maxlength', '5');
    });

    it('should set the max length from the maxlength attribute', async () => {
      column.setAttribute('maxlength', '3');
      await column.updateComplete;
      await el.updateComplete;

      const textField = el.renderRoot.querySelector<TextField>('sl-text-field')!;

      expect(textField.maxLength).to.equal(3);
    });

    it('should remove the max length from the text fields when unset', async () => {
      column.maxLength = 5;
      await column.updateComplete;
      await el.updateComplete;

      column.maxLength = undefined;
      await column.updateComplete;
      await el.updateComplete;

      const textField = el.renderRoot.querySelector<TextField>('sl-text-field')!;
      await textField.updateComplete;

      expect(textField.maxLength).to.be.undefined;
      expect(textField.input).not.to.have.attribute('maxlength');
    });
  });
  it.each([false, true])(
    'should update mounted placeholders when arrow navigation is %s',
    async arrows => {
      el = await fixture<Grid>(html`
        <sl-grid ?arrow-navigation=${arrows} .items=${[{ note: '' }]}>
          <sl-grid-text-field-column
            path="note"
            placeholder="Old hint"
            width="240"></sl-grid-text-field-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const column = el.querySelector<GridTextFieldColumn>('sl-grid-text-field-column')!;

      column.placeholder = 'New hint';
      await column.updateComplete;
      await el.updateComplete;

      const field = el.tbody.querySelector<TextField>('sl-text-field')!;
      await field.updateComplete;

      expect(field.placeholder).toBe('New hint');
      expect(field.input.placeholder).toBe('New hint');

      if (arrows) {
        const entry = el.tbody.querySelector<Button>('[data-grid-edit]')!;
        await entry.updateComplete;
        await waitForAriaForwarding();

        expect(entry.textContent?.trim()).toBe('New hint');
        expect(entry.button.ariaLabel).toBe('New hint');
      }

      column.placeholder = undefined;
      await column.updateComplete;
      await el.updateComplete;
      await field.updateComplete;

      expect(field.input.placeholder).toBe('');

      if (arrows) {
        const entry = el.tbody.querySelector<Button>('[data-grid-edit]')!;
        await entry.updateComplete;
        await waitForAriaForwarding();

        expect(entry.button.ariaLabel).toBe('Edit empty cell');
      }
    }
  );

  it.each([false, true])(
    'should update mounted required and maxlength when arrow navigation is %s',
    async arrows => {
      el = await fixture<Grid>(html`
        <sl-grid ?arrow-navigation=${arrows} .items=${[{ note: '' }]}>
          <sl-grid-text-field-column path="note" width="240"></sl-grid-text-field-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const column = el.querySelector<GridTextFieldColumn>('sl-grid-text-field-column')!,
        field = el.tbody.querySelector<TextField>('sl-text-field')!;

      column.required = true;
      column.maxLength = 5;
      await column.updateComplete;
      await el.updateComplete;
      await field.updateComplete;

      expect(field.required).toBe(true);
      expect(field.valid).toBe(false);
      expect(field.input).to.have.attribute('maxlength', '5');

      column.required = false;
      column.maxLength = undefined;
      await column.updateComplete;
      await el.updateComplete;
      await field.updateComplete;

      expect(field.required).toBe(false);
      expect(field.input).not.to.have.attribute('maxlength');
    }
  );
});
