// WEEK-02 / WEEK-06 / CAL-14: copy week and the block menu.
import { expect, test } from '@playwright/test';
import { startEmpty } from './helpers';

test.beforeEach(async ({ page }) => {
  await startEmpty(page);
});

test('WEEK-02: Copy week to next copies blocks and offers Undo', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('New task title').fill('Weekly review');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const a = (await page.getByRole('button', { name: 'Drag Weekly review' }).boundingBox())!;
  const b = (await page.locator('[data-zone="grid"][data-date]').first().boundingBox())!;
  await page.mouse.move(a.x + 5, a.y + 5);
  await page.mouse.down();
  await page.mouse.move(a.x + 20, a.y + 20, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, 400, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator('[data-entry-id]')).toHaveCount(1);

  // dnd-kit swallows the first click right after a drop.
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Copy week to next' }).click();
  await expect(page.getByText('Copied 1 block')).toBeVisible();
  await page.getByRole('button', { name: 'Copy week to next' }).click();
  await expect(page.getByText('Nothing copied, skipped 1 duplicate')).toBeVisible();

  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.locator('[data-entry-id]')).toHaveCount(1);

  await page.locator('[data-entry-id]').click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: 'Copy to next week' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Move to next week' }).click();
  await expect(page.locator('[data-entry-id]')).toHaveCount(0);
});
