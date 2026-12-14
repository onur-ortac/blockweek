// RESIZE-01..07: resizable windows.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { startEmpty } from './helpers';

// Room below the card for the Details popover to grow.
test.use({ viewport: { width: 1440, height: 1100 } });

test.beforeEach(async ({ page }) => {
  await startEmpty(page);
  await page.goto('./');
  await page.getByLabel('New task title').fill('Write notes');
  await page.getByLabel('New task title').press('Enter');
});

async function openDetails(page: Page) {
  await page.getByRole('button', { name: 'Actions for Write notes' }).click();
  await page.getByRole('menuitem', { name: 'Details…' }).click();
  const dialog = page.locator('[data-window="details"]');
  await expect(dialog).toBeVisible();
  await settle(dialog);
  return dialog;
}

/** Waits for the open animation (a scale) to finish. */
async function settle(locator: Locator) {
  await locator.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
}

async function dragGrip(page: Page, dx: number, dy: number, release = true) {
  const grip = page.getByRole('button', { name: 'Resize window' });
  const box = (await grip.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 3 });
  await page.mouse.move(x + dx, y + dy, { steps: 3 });
  if (release) await page.mouse.up();
}

test('RESIZE-04: resize the Details popover, close, reopen: the size is kept', async ({ page }) => {
  let details = await openDetails(page);
  const before = (await details.boundingBox())!;
  await dragGrip(page, 120, 60);
  const after = (await details.boundingBox())!;
  expect(after.width).toBeCloseTo(before.width + 120, -1);
  expect(after.height).toBeCloseTo(before.height + 60, -1);

  await page.keyboard.press('Escape');
  await expect(details).toHaveCount(0);
  await page.reload();
  details = await openDetails(page);
  const reopened = (await details.boundingBox())!;
  expect(reopened.width).toBeCloseTo(after.width, 0);
  expect(reopened.height).toBeCloseTo(after.height, 0);

  // RESIZE-02: double-click restores the default size.
  await page.getByRole('button', { name: 'Resize window' }).dblclick();
  await expect.poll(async () => (await details.boundingBox())!.width).toBeCloseTo(320, 0);
});

test('RESIZE-05: Esc during a drag returns to the size before it and keeps the window open', async ({
  page,
}) => {
  const details = await openDetails(page);
  const before = (await details.boundingBox())!;
  await dragGrip(page, 100, 0, false);
  expect((await details.boundingBox())!.width).toBeGreaterThan(before.width + 50);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(details).toBeVisible();
  expect((await details.boundingBox())!.width).toBeCloseTo(before.width, 0);
});

test('RESIZE-06: the grip resizes with the keyboard; Home restores the default', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'App menu' }).click();
  await page.getByRole('menuitem', { name: 'Keyboard shortcuts' }).click();
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await settle(dialog);
  const before = (await dialog.boundingBox())!;
  const grip = dialog.getByRole('button', { name: 'Resize window' });
  await grip.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await expect
    .poll(async () => (await dialog.boundingBox())!.width)
    .toBeCloseTo(before.width + 80, 0);
  await page.keyboard.press('Home');
  await expect.poll(async () => (await dialog.boundingBox())!.width).toBeCloseTo(before.width, 0);
  await expect(dialog).toBeVisible();
});

test('RESIZE-07: no resizing under 640 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'App menu' }).click();
  await page.getByRole('menuitem', { name: 'Archive…' }).click();
  await expect(page.getByRole('dialog', { name: 'Archive' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resize window' })).toHaveCount(0);
  const box = (await page.getByRole('dialog', { name: 'Archive' }).boundingBox())!;
  expect(box.width).toBeCloseTo(390, 0); // RESP-07: the drawer takes the full width
});
