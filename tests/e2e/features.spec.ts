// Pre-release features: status menu (STATUS-15), inline categories (LAYOUT-05a),
// list panel (LAYOUT-07), block details (CAL-17), shortcuts (KEY-08).
import { expect, test } from '@playwright/test';
import { startEmpty } from './helpers';

test.beforeEach(async ({ page }) => {
  await startEmpty(page);
  await page.goto('./');
});

test('LAYOUT-05a: a new category is created from the quick-add picker and used', async ({
  page,
}) => {
  await page.getByRole('button', { name: /^Category for the new task/ }).click();
  await page.getByLabel('New category name').fill('Side project');
  await page.getByLabel('New category name').press('Enter');
  await expect(
    page.getByRole('button', { name: 'Category for the new task: Side project' }),
  ).toBeVisible();
  await page.getByLabel('New task title').fill('Sketch logo');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const card = page.getByRole('listitem', { name: /^Sketch logo, / });
  await expect(card.getByRole('button', { name: /^Category: Side project/ })).toBeVisible();
});

test('STATUS-15: the status badge opens a menu that sets the status', async ({ page }) => {
  await page.getByLabel('New task title').fill('Call bank');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const card = page.getByRole('listitem', { name: /^Call bank, / });
  await card.getByRole('button', { name: /^Status of Call bank: Backlog/ }).click();
  const menu = page.getByRole('menu', { name: 'Status' });
  await expect(menu.getByRole('menuitem', { name: /Overdue/ })).toHaveAttribute(
    'data-disabled',
    '',
  );
  await menu.getByRole('menuitem', { name: /^Done/ }).click();
  await expect(page.getByRole('button', { name: /^Completed \(1\)/ })).toBeVisible();
});

test('LAYOUT-07 / KEY-08: L hides the task list, ? lists the shortcuts', async ({ page }) => {
  await expect(page.getByLabel('New task title')).toBeVisible();
  await page.keyboard.press('l');
  await expect(page.getByLabel('New task title')).not.toBeInViewport();
  await page.getByRole('button', { name: 'Show task list' }).click();
  await expect(page.getByLabel('New task title')).toBeInViewport();

  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
});
