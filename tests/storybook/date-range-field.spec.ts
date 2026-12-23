import { expect, test } from '@playwright/test';

test('announces the range after Next 7 days closes the picker', async ({ page }) => {
  await page.goto('/iframe.html?id=form-date-range-field--hide-picker&globals=locale:en-GB');

  const opener = page.getByRole('button', { name: 'Select date range', exact: true });
  await opener.press('Enter');
  await page.getByRole('button', { name: 'Next 7 days', exact: true }).press('Enter');

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page.locator('body > sl-announcer [aria-live="polite"]')).toContainText(
    /You selected range from .+ to .+\./
  );
});

test('announces that Next 7 days needs confirmation while the picker stays open', async ({
  page
}) => {
  await page.goto('/iframe.html?id=form-date-range-field--extra-controls&globals=locale:en-GB');
  await page.getByRole('button', { name: 'Select date range', exact: true }).press('Enter');

  const picker = page.getByRole('dialog'),
    action = page.getByRole('button', { name: 'Next 7 days', exact: true });
  await action.press('Enter');

  await expect(action).toBeFocused();
  await expect(picker.locator('sl-announcer [aria-live="polite"]')).toContainText(
    'Next 7 days selected. Confirm to apply.'
  );

  await picker.getByRole('button', { name: 'Confirm', exact: true }).press('Enter');

  await expect(picker).toBeHidden();
  await expect(
    page.locator('sl-date-range-field #range-announcer [aria-live="polite"]')
  ).toContainText(/You selected range from .+ to .+\./);
});

test('switches date segment labels and empty values back to English', async ({ page }) => {
  await page.goto('/?path=/story/form-date-range-field--basic&globals=locale:en-GB');

  const preview = page.frameLocator('#storybook-preview-iframe');

  async function expectSegments(groupNames: string[], segmentNames: string[], empty: string) {
    for (const groupName of groupNames) {
      const group = preview.getByRole('group', { name: groupName, exact: true });

      await expect(group.getByRole('spinbutton')).toHaveCount(3);

      for (const name of segmentNames) {
        await expect(group.getByRole('spinbutton', { name, exact: true })).toHaveAttribute(
          'aria-valuetext',
          empty
        );
      }
    }
  }

  async function switchLocale(from: string, to: string) {
    await page.getByRole('button', { name: `Internationalization locale ${from}` }).click();
    await page.getByText(to, { exact: true }).click();
  }

  await expectSegments(['Start date', 'End date'], ['Day', 'Month', 'Year'], 'Empty');

  await switchLocale('English (UK)', 'Polski');

  await expectSegments(['Data początkowa', 'Data końcowa'], ['Dzień', 'Miesiąc', 'Rok'], 'Puste');

  await switchLocale('Polski', 'English (UK)');

  await expect(preview.locator('html')).toHaveAttribute('lang', 'en-GB');
  await expectSegments(['Start date', 'End date'], ['Day', 'Month', 'Year'], 'Empty');
});

test('shows the full outside focus ring on calendar navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/iframe.html?id=form-date-range-field--selected-range&globals=locale:en-GB');
  await page.getByRole('button', { name: 'Select date range', exact: true }).click();

  const picker = page.getByRole('dialog');

  for (const [openView, navigation] of [
    [undefined, /^(Previous|Next) month,/],
    [/change month$/i, /^(Previous|Next) year,/],
    [/change year$/i, /^Go (back|forward) \d+ years$/]
  ] as const) {
    if (openView) {
      await picker.getByRole('button', { name: openView }).click();
    }

    const arrows = picker.getByRole('button', { name: navigation });

    await expect(arrows).toHaveCount(2);

    await page.keyboard.press('Tab');

    for (const arrow of await arrows.all()) {
      await arrow.focus();
      const { clearance, focusVisible, offset, width } = await arrow.evaluate(button => {
        const dialog = document
            .querySelector('sl-date-range-field')!
            .shadowRoot!.querySelector('dialog')!,
          panel = dialog.getBoundingClientRect(),
          bounds = button.getBoundingClientRect(),
          style = getComputedStyle(button),
          panelStyle = getComputedStyle(dialog);

        return {
          clearance: Math.min(
            bounds.top - panel.top - parseFloat(panelStyle.borderTopWidth),
            bounds.left - panel.left - parseFloat(panelStyle.borderLeftWidth),
            panel.right - bounds.right - parseFloat(panelStyle.borderRightWidth)
          ),
          focusVisible: button.matches(':focus-visible'),
          offset: parseFloat(style.outlineOffset),
          width: parseFloat(style.outlineWidth)
        };
      });

      expect(focusVisible).toBe(true);
      expect(width).toBeGreaterThan(0);
      expect(offset).toBeGreaterThan(0);
      expect(offset + width).toBeLessThanOrEqual(clearance);
    }
  }
});
