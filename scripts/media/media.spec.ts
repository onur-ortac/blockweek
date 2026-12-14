// SHOW-05 / SHOW-06 / SHOW-08: README screenshots, the social preview image and
// the demo video, made with a fixed clock and the sample data.
// Run with `npm run media` (not part of CI). Output: docs/media/ and public/og-image.png.
import { mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import {
  expect,
  test,
  type Browser,
  type BrowserContextOptions,
  type Locator,
  type Page,
} from '@playwright/test';
import { defaultUiState } from '../../src/domain/schema';

const OUT = 'docs/media';
/** A Wednesday afternoon, so the week shows done, running and planned blocks. */
const NOW = new Date('2026-10-21T14:30:00+01:00');

type Theme = 'light' | 'dark';
type Lang = 'en' | 'tr';

interface Shot {
  theme?: Theme;
  language?: Lang;
  phone?: boolean;
  width?: number;
  height?: number;
  video?: boolean;
}

mkdirSync(OUT, { recursive: true });

async function openApp(browser: Browser, shot: Shot = {}): Promise<Page> {
  const { theme = 'light', language = 'en', phone = false, width = 1440, height = 900 } = shot;
  const options: BrowserContextOptions = phone
    ? {
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      }
    : { viewport: { width, height }, deviceScaleFactor: 1 };
  if (shot.video) options.recordVideo = { dir: `${OUT}/video`, size: { width, height } };
  const context = await browser.newContext({
    ...options,
    locale: language === 'tr' ? 'tr-TR' : 'en-GB',
    timezoneId: 'Europe/London',
    colorScheme: theme,
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(NOW);
  const ui = {
    ...defaultUiState(),
    theme,
    language,
    // No banners in the pictures: the backup reminder and the sample banner are tested elsewhere.
    sampleBannerDismissed: true,
    desktopHintDismissed: true,
    firstRunAt: NOW.toISOString(),
    lastExportAt: NOW.toISOString(),
    tourDone: true,
    mobileTab: 'calendar',
  };
  await page.addInitScript((state) => {
    if (localStorage.getItem('blockweek:ui') === null) {
      localStorage.setItem('blockweek:ui', JSON.stringify({ state, version: 1 }));
    }
  }, ui);
  await page.goto('./');
  await expect(page.locator('[data-entry-id]').first()).toBeVisible();
  // Let the calendar scroll to the morning and the entry animations settle.
  await page.waitForTimeout(600);
  return page;
}

const save = (name: string) => ({ path: `${OUT}/${name}.png`, animations: 'disabled' as const });

test('README screenshots (SHOW-05)', async ({ browser }) => {
  for (const theme of ['light', 'dark'] as const) {
    const page = await openApp(browser, { theme });
    await page.screenshot(save(`desktop-${theme}`));
    if (theme === 'light') {
      // One crop per Features bullet.
      const study = page.locator('[data-task-id]').first();
      await study.screenshot(save('feature-subtasks'));
      await page.getByRole('region', { name: 'Calendar' }).screenshot(save('feature-calendar'));
      await study
        .getByRole('button', { name: /^Status of / })
        .first()
        .click();
      await expect(page.getByRole('menu')).toBeVisible();
      await page.waitForTimeout(300);
      const card = (await study.boundingBox())!;
      const menu = (await page.getByRole('menu').boundingBox())!;
      const x = Math.min(card.x, menu.x) - 8;
      const y = card.y - 8;
      await page.screenshot({
        ...save('feature-status'),
        clip: {
          x,
          y,
          width: Math.max(card.x + card.width, menu.x + menu.width) - x + 8,
          height: Math.max(card.y + card.height, menu.y + menu.height) - y + 8,
        },
      });
      await page.keyboard.press('Escape');
    }
    await page.context().close();
  }

  const tr = await openApp(browser, { language: 'tr' });
  await tr.screenshot(save('desktop-light-tr'));
  await tr.context().close();

  for (const tab of ['calendar', 'tasks'] as const) {
    const phone = await openApp(browser, { phone: true });
    if (tab === 'tasks') {
      await phone.getByRole('navigation', { name: 'Views' }).getByText('Tasks').click();
      await phone.waitForTimeout(400);
    }
    await phone.screenshot(save(`phone-${tab}`));
    await phone.context().close();
  }
});

test('social preview image (SHOW-08)', async ({ browser }) => {
  const app = await openApp(browser, { theme: 'dark', width: 1400, height: 980 });
  const shot = await app.screenshot({ type: 'png', animations: 'disabled' });
  await app.context().close();

  const svg = readFileSync('public/og-image.svg', 'utf8').replace(
    'href=""',
    `href="data:image/png;base64,${shot.toString('base64')}"`,
  );
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(
    `<!doctype html><html><body style="margin:0;background:#09090b">${svg}</body></html>`,
  );
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'public/og-image.png' });
  await page.close();
});

/** SHOW-06: slow pointer moves so they read on video. */
async function glide(page: Page, from: Locator, to: { x: number; y: number }) {
  const a = (await from.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2, { steps: 20 });
  await page.waitForTimeout(250);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 8, { steps: 6 });
  await page.mouse.move(to.x, to.y, { steps: 40 });
  await page.waitForTimeout(250);
  await page.mouse.up();
  await page.waitForTimeout(500);
}

test('demo video (SHOW-06)', async ({ browser }) => {
  const width = 1280;
  const height = 800;
  const page = await openApp(browser, { video: true, width, height });
  const pause = (ms = 700) => page.waitForTimeout(ms);
  await pause(1000);

  // 1. Add a task with a category and a priority.
  const title = 'Write the project report';
  await page.getByLabel('New task title').click();
  await page.getByLabel('New task title').pressSequentially(title, { delay: 45 });
  await page.getByRole('button', { name: /^Category for the new task/ }).click();
  await pause(400);
  await page.getByRole('option', { name: 'School' }).or(page.getByText('School').last()).click();
  await page.getByRole('button', { name: /^Priority for the new task/ }).click();
  await pause(400);
  await page.getByText('High', { exact: true }).last().click();
  await pause(400);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await pause();

  // 2. Drag it onto Friday afternoon.
  const friday = page.locator('[data-zone="grid"][data-date]').nth(4);
  const column = (await friday.boundingBox())!;
  await glide(page, page.getByRole('button', { name: `Drag ${title}` }), {
    x: column.x + column.width / 2,
    y: Math.min(column.y + column.height - 80, height - 160),
  });
  const block = page.locator('[data-entry-id]', { hasText: title }).first();
  await expect(block).toBeVisible();
  await pause();

  // 3. Make it longer with the resize handle.
  const handle = block.locator('[data-resize-handle]');
  const h = (await handle.boundingBox())!;
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2, { steps: 15 });
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2 + 60, { steps: 30 });
  await page.mouse.up();
  await pause();

  // 4. Tick it: the completion fill.
  await block.hover();
  await pause(300);
  await block.getByRole('checkbox').first().click();
  await pause(1400);

  // 5. The Completed tab, then back to Tasks.
  await page.getByRole('tab', { name: /^Completed/ }).click();
  await pause(1400);
  await page.getByRole('tab', { name: 'Tasks' }).click();
  await pause();

  // 6. Dark mode.
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await pause(1200);

  // 7. Türkçe.
  await page.getByRole('button', { name: 'App menu' }).click();
  await pause(400);
  await page.getByRole('menuitem', { name: 'Language' }).click();
  await pause(400);
  await page.getByRole('menuitemradio', { name: 'Türkçe' }).click();
  await pause(2000);

  const video = page.video()!;
  await page.context().close();
  renameSync(await video.path(), `${OUT}/demo.webm`);
  rmSync(`${OUT}/video`, { recursive: true, force: true });
});
