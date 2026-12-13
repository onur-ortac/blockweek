// PRIO-01 / PRIO-02: priority when creating a task.
import { expect, test } from '@playwright/test';
import { startEmpty } from './helpers';

test.beforeEach(async ({ page }) => {
  await startEmpty(page);
  await page.goto('./');
});

test('PRIO-01: create a task with High priority from quick add; it persists', async ({ page }) => {
  await page.getByRole('button', { name: /^Priority for the new task/ }).click();
  await page
    .getByRole('list', { name: 'Priority' })
    .getByRole('button', { name: 'High', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Priority for the new task: High' })).toBeVisible();

  await page.getByLabel('New task title').fill('Ship the release');
  await page.getByLabel('New task title').press('Enter');
  const card = page.getByRole('listitem', { name: /^Ship the release, / });
  await expect(card.getByRole('button', { name: 'Priority: High. Edit' })).toBeVisible();

  await page.reload();
  await expect(
    page
      .getByRole('listitem', { name: /^Ship the release, / })
      .getByRole('button', { name: 'Priority: High. Edit' }),
  ).toBeVisible();
  // The picker keeps its value for the next task.
  await expect(page.getByRole('button', { name: 'Priority for the new task: High' })).toBeVisible();
});

test('PRIO-02: keyboard-only creation with a priority', async ({ page }) => {
  const title = page.getByLabel('New task title');
  await title.fill('Keyboard task');
  await page.keyboard.press('Tab'); // category
  await page.keyboard.press('Tab'); // priority
  await expect(page.getByRole('button', { name: /^Priority for the new task/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('list', { name: 'Priority' }).getByRole('button', { name: 'None' }),
  ).toBeFocused();
  await page.keyboard.press('ArrowDown'); // Very high
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Priority for the new task: Very high' }),
  ).toBeFocused();
  await title.press('Enter');
  await expect(
    page
      .getByRole('listitem', { name: /^Keyboard task, / })
      .getByRole('button', { name: 'Priority: Very high. Edit' }),
  ).toBeVisible();
});

test('PRIO-05: a new task hidden by a filter says so', async ({ page }) => {
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByRole('checkbox', { name: 'Low' }).click();
  await page.keyboard.press('Escape');
  await page.getByLabel('New task title').fill('Hidden one');
  await page.getByLabel('New task title').press('Enter');
  await expect(page.getByText('Task added, hidden by filters')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).first().click();
  await expect(page.getByRole('listitem', { name: /^Hidden one, / })).toBeVisible();
});
