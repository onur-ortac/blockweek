// MOB-14: the light phone experience, on iPhone 13 (WebKit) and Pixel 7 (Chromium).
import { expect, test, type Page } from '@playwright/test';
import { startEmpty } from './helpers';

// Thursday 10 Dec 2026, 09:20 in London.
const NOW = new Date('2026-12-10T09:20:00Z');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await startEmpty(page);
  await page.goto('./');
});

const tabBar = (page: Page) => page.getByRole('navigation', { name: 'Views' });
const tab = (page: Page, name: 'Tasks' | 'Calendar') =>
  tabBar(page).getByRole('button', { name, exact: true });

async function addTask(page: Page, title: string) {
  await tab(page, 'Tasks').click();
  await page.getByLabel('New task title').fill(title);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('listitem', { name: new RegExp(`^${title}, `) })).toBeVisible();
}

/** MOB-04: schedule from the Tasks tab with the Schedule… bottom sheet. */
async function scheduleFromList(page: Page, title: string) {
  await page.getByRole('button', { name: `Actions for ${title}` }).click();
  await page.getByRole('menuitem', { name: 'Schedule…' }).click();
  const sheet = page.getByRole('dialog', { name: 'Schedule…' });
  await expect(sheet).toBeVisible();
  // MOB-09: a bottom sheet across the full width.
  const viewport = page.viewportSize()!;
  // After the sheet has slid in.
  await expect
    .poll(async () => {
      const box = (await sheet.boundingBox())!;
      return [box.x, box.width, box.y + box.height].map(Math.round);
    })
    .toEqual([0, viewport.width, viewport.height]);
  // Today at the next free hour.
  await expect(sheet.getByLabel('Start time')).toHaveValue(String(10 * 60));
  await sheet.getByRole('button', { name: 'Schedule', exact: true }).click();
  await expect(sheet).toBeHidden();
}

test('MOB-14 (1): no sideways page overflow at 360 and 390 px; the tab bar switches panels', async ({
  page,
}) => {
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 780 });
    for (const name of ['Calendar', 'Tasks'] as const) {
      await tab(page, name).click();
      await expect(tab(page, name)).toHaveAttribute('aria-current', 'page');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${name} at ${width} px`).toBeLessThanOrEqual(0);
    }
  }
  await expect(page.getByTestId('phone-tasks')).toBeVisible();
  await expect(page.getByTestId('phone-calendar')).toBeHidden();
  await tab(page, 'Calendar').click();
  await expect(page.getByTestId('phone-calendar')).toBeVisible();
  await expect(page.getByTestId('phone-tasks')).toBeHidden();
  // MOB-02: the tab persists.
  await page.reload();
  await expect(tab(page, 'Calendar')).toHaveAttribute('aria-current', 'page');
  // MOB-03: one day at a time, opened on today.
  await expect(page.getByRole('button', { name: 'Thu 10 Dec' })).toBeInViewport({ ratio: 0.9 });
  await expect(page.getByRole('button', { name: 'Fri 11 Dec' })).not.toBeInViewport();
  // The day headers jump to a day.
  await page.getByRole('button', { name: 'Fri 11 Dec' }).click({ force: true });
  await expect(page.getByRole('button', { name: 'Fri 11 Dec' })).toBeInViewport({ ratio: 0.9 });
});

test('MOB-14 (2): a long press drags a block to another time and it persists', async ({
  page,
  browserName,
}) => {
  // Real touch input is sent through the Chrome DevTools protocol.
  test.skip(browserName !== 'chromium', 'touch events are dispatched with CDP (Chromium only)');
  await addTask(page, 'Run');
  await scheduleFromList(page, 'Run');
  await tab(page, 'Calendar').click();
  const block = page.locator('[data-entry-id]');
  await expect(block).toHaveCount(1);
  await expect(block).toContainText('10:00');
  await block.scrollIntoViewIfNeeded();

  const box = (await block.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + 10;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: string, points: { x: number; y: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await touch('touchStart', [{ x, y }]);
  await page.waitForTimeout(450); // MOB-05: the long press
  // Two hours down (72 px per hour).
  for (let i = 1; i <= 12; i++) await touch('touchMove', [{ x, y: y + (144 * i) / 12 }]);
  await touch('touchEnd', []);

  await expect(block).toContainText('12:00');
  await page.reload();
  await expect(page.locator('[data-entry-id]')).toContainText('12:00');
});

test('MOB-14 (3): schedule a task from the Tasks tab and see it on the Calendar tab', async ({
  page,
}) => {
  await addTask(page, 'Read paper');
  await scheduleFromList(page, 'Read paper');
  await tab(page, 'Calendar').click();
  const block = page.locator('[data-zone="grid"][data-date="2026-12-10"] [data-entry-id]');
  await expect(block).toContainText('Read paper');
  await expect(block).toBeInViewport();
});

test('MOB-14 (4): every visible control on the Tasks tab has a 44 px hit area', async ({
  page,
}) => {
  await addTask(page, 'Write essay');
  // Let the new card finish arriving (MOTION-*), so sizes are measured at rest.
  await page.waitForTimeout(800);
  const panel = page.getByTestId('phone-tasks');
  const controls = panel.locator(
    'button, input, select, textarea, a[href], [role="button"], [role="checkbox"], [role="tab"]',
  );
  const small = await controls.evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && style.visibility !== 'hidden';
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        // MOB-08: an invisible ::before may extend the hit area.
        const before = getComputedStyle(el, '::before');
        const extend =
          before.content !== 'none' && before.position === 'absolute'
            ? { w: parseFloat(before.width) || 0, h: parseFloat(before.height) || 0 }
            : { w: 0, h: 0 };
        const w = Math.max(r.width, extend.w);
        const h = Math.max(r.height, extend.h);
        return {
          name: el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName,
          w,
          h,
        };
      })
      .filter((c) => c.w < 43.5 || c.h < 43.5),
  );
  expect(small).toEqual([]);
});

test('MOB-15: the best-on-desktop hint shows on a phone and stays dismissed', async ({ page }) => {
  const hint = page.getByRole('status', { name: 'Desktop hint' });
  await expect(hint).toContainText('Best on a desktop.');
  await hint.getByRole('button', { name: 'Dismiss Desktop hint' }).click();
  await expect(hint).toBeHidden();
  await page.reload();
  await expect(tabBar(page)).toBeVisible();
  await expect(hint).toBeHidden();
});
