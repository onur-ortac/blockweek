// THEME-04 / THEME-05: the theme follows the system until chosen, one click switches it,
// and the choice survives a reload.
import { expect, test } from '@playwright/test';
import { startEmpty } from './helpers';

test.use({ colorScheme: 'light' });

test('THEME-04: follows the system, switches with one click and remembers it', async ({ page }) => {
  await startEmpty(page);
  await page.goto('./');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();

  await page.reload();
  // THEME-05: the stored choice wins over the light system setting, from the first paint.
  await expect(html).toHaveAttribute('data-theme', 'dark');
});
