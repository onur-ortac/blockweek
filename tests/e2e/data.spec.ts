// IO-09 / IO-10 sample data, DATA-16 unreadable data, IO-11 multiple tabs.
import { expect, test } from '@playwright/test';

test('SHOW-02: Start with my own data clears the samples; Undo brings them back', async ({
  page,
}) => {
  await page.goto('./');
  const banner = page.getByRole('status', { name: 'Sample data' });
  await expect(banner).toContainText('This is sample data. Your data stays only in this browser.');
  await expect(page.locator('[data-entry-id]').first()).toBeVisible();
  const tasks = page.locator('[data-task-id]');
  const before = await tasks.count();
  expect(before).toBeGreaterThan(0);

  await banner.getByRole('button', { name: 'Start with my own data' }).click();
  await expect(page.locator('[data-entry-id]')).toHaveCount(0);
  await expect(tasks).toHaveCount(0);
  await expect(banner).toHaveCount(0);
  await expect(page.getByLabel('New task title')).toBeFocused();
  await page.getByRole('button', { name: 'App menu' }).click();
  await expect(page.getByRole('menuitem', { name: 'Clear sample data' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(tasks).toHaveCount(before);
});

test('IO-10: dismissing the sample banner keeps the menu item', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Dismiss Sample data' }).click();
  await expect(page.getByRole('status', { name: 'Sample data' })).toHaveCount(0);
  await page.getByRole('button', { name: 'App menu' }).click();
  await expect(page.getByRole('menuitem', { name: 'Clear sample data' })).toBeVisible();
});

test('DATA-16: unreadable data shows a blocking screen and is not overwritten', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded') === null) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('blockweek:data', '{"schemaVersion":1,"tasks":"broken"}');
    }
  });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: "Saved data can't be read" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('blockweek:data'))).toBe(
    '{"schemaVersion":1,"tasks":"broken"}',
  );

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export raw data' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^blockweek-raw-data-/);

  await page.getByRole('button', { name: 'Reset' }).click();
  await page
    .getByRole('alertdialog', { name: 'Reset all data?' })
    .getByRole('button', { name: 'Reset' })
    .click();
  await expect(page.getByLabel('New task title')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('New task title')).toBeVisible();
});

test('IO-11: another tab’s change is picked up', async ({ page, context }) => {
  await page.goto('./');
  await page
    .getByRole('status', { name: 'Sample data' })
    .getByRole('button', { name: 'Start with my own data' })
    .click();
  await expect(page.locator('[data-entry-id]')).toHaveCount(0);

  const other = await context.newPage();
  await other.goto('./');
  await other.getByLabel('New task title').fill('From the other tab');
  await other.getByRole('button', { name: 'Add', exact: true }).click();

  await expect(page.getByRole('listitem', { name: /^From the other tab, / })).toBeVisible();
});
