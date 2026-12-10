import { type Button } from '@sl-design-system/button';
import { type TextField } from '@sl-design-system/text-field';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { type GridTextFieldColumn } from './text-field-column.js';
import { type Grid } from './grid.js';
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
});
