import { expect, test } from '@playwright/test';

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
