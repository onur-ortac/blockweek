// RESP-01 / RESP-03 / RESP-05: no page-level horizontal overflow; the top bar stays one row.
import { expect, test } from '@playwright/test';

const LONG =
  'Prepare the quarterly business review presentation with all regional numbers and an appendix of supportingdatawithoutanyspacessoitcannotwrap';

for (const width of [390, 1024, 1440]) {
  test(`RESP-01: no horizontal overflow and the top bar fits at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./'); // IO-09: sample data on first run
    // MOB-02: on a phone the list is on the Tasks tab.
    if (width < 640) await page.getByRole('button', { name: 'Tasks', exact: true }).click();
    await page.getByLabel('New task title').fill(LONG);
    await page.getByLabel('New task title').press('Enter');
    await expect(
      page.getByRole('listitem', { name: new RegExp(`^${LONG.slice(0, 20)}`) }),
    ).toBeVisible();

    const metrics = await page.evaluate(() => {
      const header = document.querySelector('header')!;
      const box = header.getBoundingClientRect();
      const outside = [...header.querySelectorAll('button, nav, span')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 1 && (r.right > box.right + 0.5 || r.left < box.left - 0.5);
      }).length;
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        headerHeight: box.height,
        outside,
      };
    });
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
    expect(metrics.headerHeight).toBeLessThanOrEqual(49);
    expect(metrics.outside).toBe(0);

    // RESP-03: week navigation, list toggle, theme switch and the ⋯ menu are always visible.
    for (const name of ['Previous week', 'Next week', 'App menu']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeInViewport();
    }
    // MOB-02: phones have the tab bar instead of the list toggle.
    if (width >= 640) {
      await expect(page.getByRole('button', { name: /task list$/ })).toBeInViewport();
    }
    await expect(
      page.getByRole('button', { name: /^Switch to (dark|light) mode$/ }),
    ).toBeInViewport();
  });
}

test('RESP-03: in a narrow window the folded actions live in the ⋯ menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Export JSON' })).toHaveCount(0);
  await page.getByRole('button', { name: 'App menu' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitemcheckbox', { name: /Grid/ })).toBeChecked();
  await menu.getByRole('menuitemcheckbox', { name: /Grid/ }).click();
  await expect(page.locator('[data-zone="grid"]')).toHaveCount(0);
});

test('RESP-05: the calendar scrolls its day area with a sticky time column', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('./');
  const scroller = page.getByTestId('calendar-scroller');
  const canScroll = await scroller.evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(canScroll).toBe(true);
  const label = page.getByText('07:00', { exact: true });
  const before = (await label.boundingBox())!.x;
  await scroller.evaluate((el) => (el.scrollLeft = 200));
  await expect.poll(async () => (await label.boundingBox())!.x).toBe(before);
  // The day headers follow the day area.
  const header = page.locator('[role="row"] [aria-label^="Mon "]');
  await expect.poll(async () => (await header.boundingBox())!.x).toBeLessThan(before);
});
