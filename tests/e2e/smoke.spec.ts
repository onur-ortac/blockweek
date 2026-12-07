// TEST-03: smoke tests.
import { expect, test, type Locator, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

async function addTask(page: Page, title: string) {
  await page.getByLabel('New task title').fill(title);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('listitem', { name: new RegExp(`^${title}, `) })).toBeVisible();
}

/** The hour-grid column of the first day of the displayed week. */
function dayColumn(page: Page, index: number) {
  return page.locator('[data-zone="grid"][data-date]').nth(index);
}
const gridColumn = (page: Page) => dayColumn(page, 0);

/** Drags `from` to the column `target` at viewport height `y` (the grid is scrolled). */
async function dragTo(page: Page, from: Locator, target: Locator, y: number, alt = false) {
  const a = (await from.boundingBox())!;
  const b = (await target.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  if (alt) await page.keyboard.down('Alt');
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2 + 10, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, y, { steps: 10 });
  await page.mouse.up();
  if (alt) await page.keyboard.up('Alt');
}

async function scheduleViaDrag(page: Page, title: string) {
  await addTask(page, title);
  await dragTo(page, page.getByRole('button', { name: `Drag ${title}` }), gridColumn(page), 400);
  await expect(page.locator('[data-entry-id]')).toHaveCount(1);
}

test('TEST-03 (1): dragging a task to the calendar creates a block and a sub-row', async ({
  page,
}) => {
  await scheduleViaDrag(page, 'Write report');
  await expect(page.locator('[data-entry-id]').first()).toContainText('Write report');
  const card = page.getByRole('listitem', { name: /^Write report, / });
  await expect(card.getByRole('list', { name: 'Blocks of Write report this week' })).toBeVisible();
});

test('TEST-03 (2): ticking blocks ticks the sub-row; the last tick completes the task', async ({
  page,
}) => {
  await scheduleViaDrag(page, 'Plan trip');
  await dragTo(page, page.getByRole('button', { name: 'Drag Plan trip' }), dayColumn(page, 1), 400);
  await expect(page.locator('[data-entry-id]')).toHaveCount(2);

  const tick = async (nth: number) => {
    const block = page.locator('[data-entry-id]').nth(nth);
    await block.hover();
    await block.getByRole('checkbox', { name: /Tick block Plan trip/ }).click();
  };
  await tick(0);
  const subRows = page.getByRole('list', { name: 'Blocks of Plan trip this week' });
  await expect(subRows.getByRole('checkbox', { name: /^Untick block/ })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Completed \(0\)/ })).toBeVisible();

  await tick(1);
  await expect(page.getByRole('button', { name: /^Completed \(1\)/ })).toBeVisible();
});

test.fixme('TEST-03 (3): export, clear, import restores the data (needs M5)', () => {});

test('TEST-03 (4): a reload keeps the data', async ({ page }) => {
  await scheduleViaDrag(page, 'Persist me');
  await page.reload();
  await expect(page.getByRole('listitem', { name: /^Persist me, / })).toBeVisible();
  await expect(page.locator('[data-entry-id]')).toHaveCount(1);
});

test('TEST-03 (5): Alt-dragging a block copies it (DROP-08)', async ({ page }) => {
  await scheduleViaDrag(page, 'Copy me');
  const block = page.locator('[data-entry-id]').first();
  const column = dayColumn(page, 1);
  await dragTo(page, block, column, 600, true);
  await expect(page.locator('[data-entry-id]')).toHaveCount(2);
});
