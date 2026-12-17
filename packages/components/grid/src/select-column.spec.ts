import { configureLocalization } from '@lit/localize';
import { type Button } from '@sl-design-system/button';
import { Select } from '@sl-design-system/select';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type Grid } from './grid.js';
import './register.js';
import {
  getSelectControl,
  isSelectOpen,
  selectImplementations,
  waitForAriaForwarding,
  waitForGridToRenderData
} from './utils.js';

type Person = { firstName: string; lastName: string; status: string };

describe('sl-grid-select-column', () => {
  const { native } = Select;

  let el: Grid;

  const personLabel = ({ firstName, lastName }: Person): string => `${firstName} ${lastName}`;

  beforeEach(async () => {
    el = await fixture(html`
      <sl-grid
        .items=${[
          { firstName: 'John', lastName: 'Doe', status: 'Available' },
          { firstName: 'Jane', lastName: 'Smith', status: 'Busy' }
        ]}>
        <sl-grid-column path="firstName"></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
        <sl-grid-select-column
          .options=${['Available', 'Busy']}
          .formControlLabel=${personLabel}
          path="status"></sl-grid-select-column>
      </sl-grid>
    `);

    await waitForGridToRenderData(el);
  });

  afterEach(() => {
    Select.native = native;
  });

  it('should add an accessible name to the select button', async () => {
    const select = el.renderRoot.querySelector<Select>('tbody tr:first-of-type sl-select');

    expect(select).to.exist;
    await select!.updateComplete;
    await waitForAriaForwarding();

    // The label is forwarded to the native select, or to the button in the fallback
    expect(select!.nativeSelect ?? select!.button).to.have.attribute(
      'aria-label',
      'Status John Doe'
    );
  });

  it.each(
    selectImplementations.flatMap(implementation => [
      [implementation, 'keyboard'],
      [implementation, 'pointer']
    ])
  )(
    'should show the selected option of a %s select as a value button after %s selection',
    async (implementation, action) => {
      Select.native = implementation === 'native';

      el = await fixture<Grid>(html`
        <sl-grid arrow-navigation .items=${[{ status: 1 }]}>
          <sl-grid-select-column
            header="Status"
            path="status"
            width="240"
            .options=${[
              { value: 1, label: 'Needs review' },
              { value: 2, label: 'Complete' }
            ]}>
          </sl-grid-select-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const select = el.tbody.querySelector<Select<number>>('sl-select')!;
      await select.updateComplete;

      const entry = el.tbody.querySelector<Button>('[data-grid-access]')!;
      await entry.updateComplete;

      await expect.element(entry.button).toHaveAccessibleName('Needs review');

      expect(entry.textContent?.trim()).toBe('Needs review');
      expect(entry.fill).toBe('ghost');
      expect(getSelectControl(select).checkVisibility({ visibilityProperty: true })).toBe(false);

      entry.focus();

      await userEvent.keyboard('{Enter}');

      expect(el.shadowRoot!.activeElement).toBe(select.button ?? select);
      expect(getSelectControl(select).checkVisibility({ visibilityProperty: true })).toBe(true);
      expect(entry.hidden).toBe(true);

      await userEvent.keyboard('{ArrowDown}');

      await expect.poll(() => isSelectOpen(select)).toBe(true);

      if (action === 'keyboard') {
        await userEvent.keyboard('{ArrowDown}{Enter}');
      } else {
        await userEvent.click(select.options[1]);
      }

      await expect.poll(() => select.value).toBe(2);
      await expect.poll(() => el.shadowRoot!.activeElement).toBe(select.button ?? select);

      await userEvent.keyboard('{Escape}');

      await expect.element(entry.button).toHaveAccessibleName('Complete');

      expect(entry.textContent?.trim()).toBe('Complete');
      expect(el.shadowRoot!.activeElement).toBe(entry);
      expect(getSelectControl(select).checkVisibility({ visibilityProperty: true })).toBe(false);
    }
  );

  it('should use the current Dutch edit instructions for both editable column types', async () => {
    const { setLocale } = configureLocalization({
      sourceLocale: 'en',
      targetLocales: ['nl'],
      loadLocale: () => import('@sl-design-system/locales/nl.js')
    });

    try {
      await setLocale('nl');

      el = await fixture<Grid>(html`
        <sl-grid arrow-navigation .items=${[{ status: 'Complete', note: '' }]}>
          <sl-grid-select-column
            header="Status"
            path="status"
            width="240"
            .options=${['Complete']}></sl-grid-select-column>
          <sl-grid-text-field-column
            header="Note"
            path="note"
            width="240"></sl-grid-text-field-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const entries = el.tbody.querySelectorAll<Button>('[data-grid-access], [data-grid-edit]'),
        instructions =
          'Druk op Enter of de spatiebalk om te bewerken. Druk op Escape om terug te keren naar de tabelnavigatie.';

      expect(entries).toHaveLength(2);

      for (const entry of entries) {
        await entry.updateComplete;
        await waitForAriaForwarding();

        expect(entry.button.ariaDescribedByElements?.[0]?.textContent?.trim()).toBe(instructions);
      }
    } finally {
      await setLocale('en');
    }
  });
});
