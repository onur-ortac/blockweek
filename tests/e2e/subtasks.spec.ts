// M9 (section 20): subtask labels, weights and the weighted progress bar.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { startEmpty } from './helpers';

test.beforeEach(async ({ page }) => {
  await startEmpty(page);
  await page.goto('./');
});

async function dragTo(page: Page, from: Locator, target: Locator, y: number) {
  const a = (await from.boundingBox())!;
  const b = (await target.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2 + 10, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, y, { steps: 10 });
  await page.mouse.up();
}

test('DATA-18 / SUB-06 / SUB-08: name two blocks, weigh one, tick it, reload', async ({ page }) => {
  const title = 'AutoCAD HW';
  await page.getByLabel('New task title').fill(title);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const card = page.getByRole('listitem', { name: new RegExp(`^${title}, `) });
  await expect(card).toBeVisible();

  // Drop the task on the calendar twice.
  const handle = page.getByRole('button', { name: `Drag ${title}` });
  const column = (i: number) => page.locator('[data-zone="grid"][data-date]').nth(i);
  await dragTo(page, handle, column(0), 400);
  await expect(page.locator('[data-entry-id]')).toHaveCount(1);
  await dragTo(page, handle, column(1), 400);
  await expect(page.locator('[data-entry-id]')).toHaveCount(2);

  const subRows = card.getByRole('list', { name: `Subtasks of ${title}` }).getByRole('listitem');
  await expect(subRows).toHaveCount(2);

  // LIST-24: double-click the first sub-row to name it. Enter saves and starts
  // a new subtask (SUB-02); Esc on that empty new one removes it again.
  await subRows.nth(0).getByTitle('Double-click to name this subtask').dblclick();
  await page.getByLabel(/^Subtask name/).fill('HW1');
  await page.keyboard.press('Enter');
  await expect(subRows).toHaveCount(3);
  await expect(page.getByLabel(/^Subtask name/)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(subRows).toHaveCount(2);

  // CAL-18: Rename… from the block menu names the second block.
  const second = page.locator('[data-entry-id]').nth(1);
  await second.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Rename…' }).click();
  await expect(page.getByLabel('Label')).toBeFocused();
  await page.getByLabel('Label').fill('HW2');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-entry-id]').nth(1)).toContainText('HW2');
  await expect(page.locator('[data-entry-id]').nth(0)).toContainText('HW1');
  // SUB-01: numbers on blocks.
  await expect(page.locator('[data-entry-id]').nth(0)).toContainText('1.1');

  // SUB-06: 25 % on HW1, then tick it.
  const hw1 = subRows.filter({ hasText: 'HW1' });
  await hw1.getByRole('button', { name: 'No weight set. Set weight' }).click();
  await page.getByRole('button', { name: '25 %' }).click();
  await hw1.getByRole('checkbox', { name: /^Tick block/ }).click();

  const bar = card.getByRole('progressbar', { name: `Weighted progress of ${title}` });
  await expect(bar).toHaveAttribute('aria-valuenow', '25');

  await page.reload();
  await expect(page.locator('[data-entry-id]').nth(0)).toContainText('HW1');
  await expect(page.locator('[data-entry-id]').nth(1)).toContainText('HW2');
  await expect(bar).toHaveAttribute('aria-valuenow', '25');
  await expect(
    subRows.filter({ hasText: 'HW1' }).getByRole('button', { name: 'Weight 25 %. Edit' }),
  ).toBeVisible();
});

test('ORDER-01 / ORDER-03: numbers stay when a task is completed', async ({ page }) => {
  for (const t of ['Third', 'Second', 'First']) {
    await page.getByLabel('New task title').fill(t);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
  }
  const row = (t: string) => page.getByRole('listitem', { name: new RegExp(`^${t}, `) });
  await expect(row('First')).toHaveAccessibleName(/number 1, next up/);
  await expect(row('Third')).toHaveAccessibleName(/number 3/);
  await row('First').getByRole('checkbox', { name: 'Complete First' }).click();
  await expect(row('First')).toHaveAccessibleName(/^First, Done, number 1/);
  await expect(row('Second')).toHaveAccessibleName(/number 2, next up/);
  await expect(page.getByText('1/3 completed')).toBeVisible();
  await page.getByRole('tab', { name: 'Completed (1)' }).click();
  await expect(row('First')).toBeVisible();
});
