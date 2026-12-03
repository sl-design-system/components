import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/iframe.html?id=grid-basics--menu-button&viewMode=story');
  await page.locator('sl-grid table').waitFor({ state: 'visible' });
});

test('keeps the row menu in place while closing with Escape', async ({ browserName, page }) => {
  test.skip(browserName !== 'chromium', 'Firefox does not currently animate popover closing');

  const menuButton = page.locator('sl-grid tbody sl-menu-button').first(),
    button = menuButton.locator('sl-button'),
    menu = menuButton.locator('sl-menu');

  await button.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('actual-placement', /.+/);
  await expect(menuButton.locator('sl-menu-item').first()).toBeFocused();
  await page.waitForTimeout(300);

  const position = await menu.boundingBox();
  if (!position) {
    throw new Error('The open menu has no bounding box');
  }

  await menu.evaluate(element => {
    const samples: { x: number; y: number; opacity: number }[] = [];

    Object.assign(element, { closeSamples: samples });
    element.addEventListener(
      'beforetoggle',
      () => {
        const sample = (): void => {
          const style = getComputedStyle(element);
          if (style.display !== 'none') {
            const rect = element.getBoundingClientRect();
            samples.push({ x: rect.x, y: rect.y, opacity: Number(style.opacity) });
            requestAnimationFrame(sample);
          }
        };
        requestAnimationFrame(sample);
      },
      { once: true }
    );
  });
  await page.keyboard.press('Escape');
  await expect(menu).not.toBeVisible();

  const samples = await menu.evaluate(
    element =>
      (element as HTMLElement & { closeSamples: { x: number; y: number; opacity: number }[] })
        .closeSamples
  );
  expect(samples.length).toBeGreaterThan(1);
  expect(samples.some(sample => sample.opacity > 0 && sample.opacity < 1)).toBe(true);
  for (const sample of samples) {
    expect(Math.abs(sample.x - position.x)).toBeLessThan(1);
    expect(Math.abs(sample.y - position.y)).toBeLessThan(1);
  }
});
