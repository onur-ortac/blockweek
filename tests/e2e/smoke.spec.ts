// TEST-03: smoke tests.
import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { startEmpty } from './helpers';

test.beforeEach(async ({ page }) => {
  await startEmpty(page);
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
  await expect(card.getByRole('list', { name: 'Subtasks of Write report' })).toBeVisible();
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
  const subRows = page.getByRole('list', { name: 'Subtasks of Plan trip' });
  await expect(subRows.getByRole('checkbox', { name: /^Untick block/ })).toHaveCount(1);
  await expect(page.getByRole('tab', { name: 'Completed', exact: true })).toBeVisible();

  await tick(1);
  // ORDER-03: the Done task stays in place for its week; it is also in the Completed tab.
  await expect(page.getByRole('listitem', { name: /^Plan trip, Done/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Completed (1)' })).toBeVisible();
});

test('TEST-03 (3): export, clear, import restores the data (IO-01..07)', async ({ page }) => {
  await scheduleViaDrag(page, 'Back me up');
  // dnd-kit swallows the first click right after a drop.
  await page.waitForTimeout(500);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export JSON' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^blockweek-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  const file = JSON.parse(await readFile(path, 'utf8'));
  expect(file).toMatchObject({ app: 'blockweek', schemaVersion: 2 });

  // Clear: delete the task.
  const card = page.getByRole('listitem', { name: /^Back me up, / });
  await card.hover();
  await card.getByRole('button', { name: 'Actions for Back me up' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('listitem', { name: /^Back me up, / })).toHaveCount(0);
  await expect(page.locator('[data-entry-id]')).toHaveCount(0);

  // Import with summary confirm (IO-03).
  await page.getByLabel('Import file').setInputFiles(path);
  const dialog = page.getByRole('alertdialog', { name: 'Replace all data?' });
  await expect(dialog).toContainText('1 task, 1 block, 0 categories');
  await dialog.getByRole('button', { name: 'Replace data' }).click();
  await expect(page.getByRole('listitem', { name: /^Back me up, / })).toBeVisible();
  await expect(page.locator('[data-entry-id]')).toHaveCount(1);
  await expect(page.getByText('Imported 1 task')).toBeVisible();

  // UNDO-06: Undo import, then IO-07: restore the pre-import backup.
  await page
    .locator('[data-sonner-toast]', { hasText: 'Imported 1 task' })
    .getByRole('button', { name: 'Undo' })
    .click();
  await expect(page.locator('[data-entry-id]')).toHaveCount(0);
  await page.getByRole('button', { name: 'App menu' }).click();
  await page.getByRole('menuitem', { name: 'Restore pre-import backup…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Restore' }).click();
  await expect(page.getByText('Restored pre-import backup')).toBeVisible();
  await expect(page.locator('[data-entry-id]')).toHaveCount(0);
});

test('IO-02: an invalid file shows an error and changes nothing', async ({ page }) => {
  await addTask(page, 'Keep me');
  await page.getByLabel('Import file').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"app":"blockweek","schemaVersion":99,"data":{}}'),
  });
  await expect(page.getByText(/newer version of Blockweek/)).toBeVisible();
  await expect(page.getByRole('listitem', { name: /^Keep me, / })).toBeVisible();
});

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
