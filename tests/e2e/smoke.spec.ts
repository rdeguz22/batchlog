import { expect, test, type Page } from '@playwright/test';

// A returning user: setup is done, so the app opens on Home.
const returning = (page: Page) =>
  page.addInitScript(() => {
    const goal = { calories: 2600, protein: 195, carbs: 293, fat: 72 };
    localStorage.setItem('batchlog', JSON.stringify({ goal }));
  });

test('first launch opens About You; setup ends on Home and is not shown again', async ({
  page,
}) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'About You' })).toBeVisible();
  await expect(page.getByText('Step 1 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByLabel('Calories (kcal)').fill('2800');
  await expect(page.getByLabel('Protein (g)')).toHaveValue('210'); // F10
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await expect(page.getByText('of 2,800 kcal goal')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
});

test('F12: an out-of-range goal shows an error next to the field', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByLabel('Calories (kcal)').fill('900');
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await expect(page.getByRole('alert')).toHaveText(/1,000 and 6,000/);
});

test('Reset all data asks first, then starts setup again', async ({ page }) => {
  await returning(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'More options' }).click();
  await page.getByRole('button', { name: 'Reset all data' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset all data' }).click();
  await page.getByRole('button', { name: 'Erase all' }).click();
  await expect(page.getByRole('heading', { name: 'About You' })).toBeVisible();
});

test('I1: no horizontal scrolling at phone width', async ({ page }) => {
  await returning(page);
  await page.goto('./');
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test('T18: Start a new batch opens New Batch', async ({ page }) => {
  await returning(page);
  await page.goto('./');
  await page.locator('[data-action="T18"]').first().click();
  await expect(page.getByRole('heading', { name: 'New Batch' })).toBeVisible();
});

test.describe('F14: Macros Explainer', () => {
  test('from Home it explains each macro with your goal, and Got it returns Home', async ({
    page,
  }) => {
    await returning(page);
    await page.goto('./');
    await page.locator('[data-action="T17"]').click();
    await page.getByRole('button', { name: 'What are macros?' }).click();
    await expect(page.getByRole('heading', { name: 'What are macros?' })).toBeVisible();
    for (const macro of ['Protein', 'Carbs', 'Fat']) {
      await expect(page.getByRole('heading', { name: macro })).toBeVisible();
    }
    await expect(page.getByText('9 kcal per gram')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your daily goal' })).toBeVisible();
    await expect(page.getByText('195 g × 4 = 780 kcal · 30%')).toBeVisible();
    await page.getByRole('button', { name: 'Got it' }).click();
    await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  });

  test('during setup it explains the goal being typed, and Got it keeps what was typed', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.getByLabel('Calories (kcal)').fill('2800');
    await page.getByRole('button', { name: 'What are macros?' }).click();
    await expect(page.getByRole('heading', { name: 'The goal you’re setting' })).toBeVisible();
    await expect(page.getByText('210 g × 4 = 840 kcal · 30%')).toBeVisible();
    await page.getByRole('button', { name: 'Got it' }).click();
    await expect(page.getByRole('heading', { name: 'Daily Goal' })).toBeVisible();
    await expect(page.getByLabel('Calories (kcal)')).toHaveValue('2800');
  });

  test('with no calories entered yet it shows the suggested split instead of NaN', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.getByRole('button', { name: 'What are macros?' }).click();
    await expect(page.getByRole('heading', { name: 'The suggested split' })).toBeVisible();
    await expect(page.getByText(/30% protein, 45% carbs and 25% fat/)).toBeVisible();
    await expect(page.getByText('NaN')).toHaveCount(0);
  });

  test('the Back arrow also returns to the screen that opened it', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.getByRole('button', { name: 'What are macros?' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('heading', { name: 'Daily Goal' })).toBeVisible();
  });
});
