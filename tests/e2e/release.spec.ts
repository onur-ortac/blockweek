// M12: languages (I18N-03, I18N-04) and the link preview (SHOW-07).
import { expect, test } from '@playwright/test';

test.describe('I18N-03 / I18N-04', () => {
  test.use({ locale: 'tr-TR' });

  test('a Turkish browser opens in Turkish; English sticks after a reload', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Bugün' })).toBeVisible();
    // SHOW-01: the samples are written in Turkish.
    await expect(page.getByText('Algoritmalar finaline çalış').first()).toBeVisible();

    await page.getByRole('button', { name: 'Uygulama menüsü' }).click();
    await page.getByRole('menuitem', { name: 'Dil' }).click();
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Today' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    // I18N-06: user data is never translated.
    await expect(page.getByText('Algoritmalar finaline çalış').first()).toBeVisible();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('navigation').getByRole('button', { name: 'Today' })).toBeVisible();
  });
});

test('SHOW-07: the page head has absolute link-preview URLs', async ({ page }) => {
  await page.goto('./');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toMatch(/^https:\/\/[^/]+\/blockweek\/og-image\.png$/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  );
});

test('SHOW-03: About Blockweek shows the privacy note', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'App menu' }).click();
  await page.getByRole('menuitem', { name: 'About Blockweek' }).click();
  const dialog = page.getByRole('dialog', { name: 'About Blockweek' });
  await expect(dialog).toContainText('Your data stays only in this browser.');
  await expect(dialog.getByRole('link', { name: /GitHub/ })).toHaveAttribute(
    'href',
    'https://github.com/onur-ortac/blockweek',
  );
});
