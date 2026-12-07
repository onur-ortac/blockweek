import type { Page } from '@playwright/test';

/**
 * IO-09 seeds sample data on the first run. Tests that need an empty app
 * store empty data before the app loads (only if nothing is stored yet, so a
 * reload keeps what the test created).
 */
export async function startEmpty(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (localStorage.getItem('blockweek:data') === null) {
      localStorage.setItem(
        'blockweek:data',
        JSON.stringify({ schemaVersion: 1, categories: [], tasks: [], scheduleEntries: [] }),
      );
    }
  });
}
