// End-to-end tests for the batch part (S5–S9) in a 390 px phone viewport.
// Each test starts with setup done (a saved goal) and no batches, so the app opens on Home and
// tests don't depend on each other.
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Runs before the app's own code on every load. Only seeds an empty browser, so a reload
  // keeps whatever the app saved.
  await page.addInitScript(() => {
    if (localStorage.getItem('batchlog')) return;
    const goal = { calories: 2600, protein: 195, carbs: 293, fat: 72 };
    localStorage.setItem('batchlog', JSON.stringify({ goal }));
  });
  await page.goto('./');
});

// Add Ingredients: tap a food's +, type grams, and Add.
async function addFood(page: Page, name: string, grams: string) {
  await page.getByRole('button', { name: `Add ${name}`, exact: true }).click();
  await page.getByLabel(`Grams of ${name}`).fill(grams);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
}

// Home -> New Batch -> Add Ingredients -> Done with penne and chicken.
async function fillNewBatch(page: Page) {
  await page.locator('[data-action="T18"]').first().click();
  await page.getByLabel('Batch name').fill('Chicken penne');
  await page.locator('[data-action="T27"]').click();
  await addFood(page, 'Penne', '500');
  await addFood(page, 'Chicken breast', '1000');
  await page.locator('[data-action="T35"]').click();
}

// ...then weigh 4,000 g in the large pot (2,150 g cooked) and save.
async function saveBatch(page: Page) {
  await fillNewBatch(page);
  await page.locator('[data-action="T29"]').click();
  await page.getByLabel('Scale reading (g)').fill('4000');
  await page.locator('[data-action="T41"]').click();
  await expect(page.getByRole('heading', { name: 'Chicken penne' })).toBeVisible();
}

async function logGrams(page: Page, grams: number) {
  await page.getByLabel('Portion weight (g)').fill(String(grams));
  await page.locator('[data-action="T44"]').click();
}

test.describe('creating a batch', () => {
  test('F26: Next is greyed out with a reason until there is a name and an ingredient', async ({
    page,
  }) => {
    await page.locator('[data-action="T18"]').first().click();
    const next = page.locator('[data-action="T29"]');
    await expect(next).toBeDisabled();
    await expect(
      page.getByText('Add a name and at least one ingredient to continue.'),
    ).toBeVisible();
    await page.getByLabel('Batch name').fill('Chili');
    await expect(page.getByText('Add at least one ingredient to continue.')).toBeVisible();
  });

  test('F23: the plan line updates when the pickers change', async ({ page }) => {
    await fillNewBatch(page);
    await expect(page.getByText('5 meals, about 611 kcal each')).toBeVisible();
    await page.getByRole('button', { name: 'More meals per day' }).click();
    await expect(page.getByText('10 meals, about 306 kcal each')).toBeVisible();
  });

  test('F29: a search with no match offers the label form', async ({ page }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await page.getByLabel('Search foods').fill('dragonfruit');
    await expect(page.getByText('No match for “dragonfruit”')).toBeVisible();
    await page.getByRole('button', { name: 'Add from label' }).click();
    await expect(page.getByLabel('Serving size (g)')).toBeVisible();
  });

  test('F30–F31: an open food shows its calories for the grams and state', async ({ page }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await page.getByRole('button', { name: 'Add Chicken breast', exact: true }).click();
    await page.getByLabel('Grams of Chicken breast').fill('1500');
    await expect(page.getByText('g raw, 1,800 kcal')).toBeVisible();
    await page.getByRole('group', { name: 'Chicken breast state' }).getByText('cooked').click();
    await expect(page.getByText('g cooked, 2,475 kcal')).toBeVisible();
  });

  test('T33 / T63: Add puts a food in the tray and ✕ takes it out', async ({ page }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await addFood(page, 'Penne', '500');
    await expect(page.getByText('In this batch: 1')).toBeVisible();
    await page.getByRole('button', { name: 'Remove Penne' }).click();
    await expect(page.getByText('In this batch: 0')).toBeVisible();
  });

  test('F34: Back drops grams that were typed but not added', async ({ page }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await page.getByRole('button', { name: 'Add Penne', exact: true }).click();
    await page.getByLabel('Grams of Penne').fill('500');
    await page.locator('[data-action="T37"]').click();
    await expect(page.getByText('No ingredients yet.')).toBeVisible();
  });

  test('F36 / F38: Save batch explains why it is greyed out', async ({ page }) => {
    await fillNewBatch(page);
    await page.locator('[data-action="T29"]').click();
    const save = page.locator('[data-action="T41"]');
    await page.getByLabel('Scale reading (g)').fill('1500');
    await expect(save).toBeDisabled();
    await expect(page.getByRole('alert')).toContainText('must be more than the large pot');
    await page.getByLabel('Scale reading (g)').fill('4000');
    await expect(page.getByText('2,150 g', { exact: true })).toBeVisible();
    await expect(save).toBeEnabled();
    for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
      await page.getByRole('button', { name: day, exact: true }).click();
    }
    await expect(save).toBeDisabled();
    await expect(page.getByRole('alert')).toHaveText('Pick at least one day.');
  });

  test('F40 / D1: a saved batch opens at 100%, shows on Home, and survives a reload', async ({
    page,
  }) => {
    await saveBatch(page);
    await expect(page.getByText('2,150 g', { exact: true })).toBeVisible();
    await page.locator('[data-action="T49"]').last().click();
    await expect(page.getByText('2,150 g remaining · 100% left')).toBeVisible();
    await page.reload();
    await expect(page.getByText('2,150 g remaining · 100% left')).toBeVisible();
  });
});

test.describe('F18: reusing a batch', () => {
  test('an example recipe opens New Batch already filled in', async ({ page }) => {
    await page.getByRole('button', { name: /Chicken & rice bowls/ }).click();
    await expect(page.getByRole('heading', { name: 'New Batch' })).toBeVisible();
    await expect(page.getByLabel('Batch name')).toHaveValue('Chicken & rice bowls');
    for (const food of ['Chicken breast', 'White rice', 'Broccoli', 'Olive oil']) {
      await expect(page.getByRole('button', { name: `Remove ${food}` })).toBeVisible();
    }
  });

  test('a saved batch shows under Recent batches and reuses its name and ingredients', async ({
    page,
  }) => {
    await saveBatch(page);
    await page.locator('footer [data-action="T49"]').click();
    await expect(page.getByRole('heading', { name: 'Recent batches' })).toBeVisible();
    await page.locator('[data-action="T20"]', { hasText: 'Chicken penne' }).click();
    await expect(page.getByLabel('Batch name')).toHaveValue('Chicken penne');
    await expect(page.getByRole('button', { name: 'Remove Penne' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove Chicken breast' })).toBeVisible();
  });
});

test.describe('logging and closing', () => {
  test('F43 / F47: logging shows a preview and a card with Undo', async ({ page }) => {
    await saveBatch(page);
    await page.getByLabel('Portion weight (g)').fill('410');
    await expect(page.getByText(/^410 g is 583 kcal/)).toBeVisible();
    await page.locator('[data-action="T44"]').click();
    const card = page.getByRole('status', { name: 'Portion logged' });
    await expect(card).toContainText('410 g, 583 kcal');
    await expect(card).toContainText('1,740 g, 81%');
    await page.locator('[data-action="T46"]').click();
    await expect(page.getByText('2,150 g', { exact: true })).toBeVisible();
  });

  test('F46: a portion larger than what is left shows an error', async ({ page }) => {
    await saveBatch(page);
    await logGrams(page, 5000);
    await expect(page.getByRole('alert')).toHaveText('Only 2,150 g is left in this batch.');
  });

  test('F42 / I13: each logging tab shows its own input and helper text', async ({ page }) => {
    await saveBatch(page);
    await page.getByRole('tab', { name: 'Weigh rest' }).click();
    await expect(page.getByText('Weigh what’s left and we’ll log the difference.')).toBeVisible();
    await expect(page.getByLabel('What’s left now weighs (g)')).toBeVisible();
    await page.getByRole('tab', { name: 'Container' }).click();
    await expect(page.getByText('No containers yet. Save one below.')).toBeVisible();
  });

  test('F48 / F44: a saved container is selected and can be logged', async ({ page }) => {
    await saveBatch(page);
    await page.getByLabel('Name', { exact: true }).fill('Glass box');
    await page.getByLabel('Empty (g)').fill('350');
    await page.getByLabel('Full (g)').fill('750');
    await expect(page.getByText('Holds 400 g')).toBeVisible();
    await page.locator('[data-action="T47"]').click();
    await expect(page.getByText('Saved Glass box. It holds 400 g.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Glass box, 400 g' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.locator('[data-action="T44"]').click();
    await expect(page.getByRole('status', { name: 'Portion logged' })).toContainText('400 g');
  });

  test('F49 / I8: above 10% there is only a "close early" link', async ({ page }) => {
    await saveBatch(page);
    await logGrams(page, 1300); // 40% left
    await expect(page.getByRole('button', { name: 'Close this batch early' })).toBeVisible();
    await expect(page.getByText('Almost gone')).toHaveCount(0);
  });

  test('F49–F51: at 10% or less, closing shows the summary and leaves the fridge', async ({
    page,
  }) => {
    await saveBatch(page);
    await logGrams(page, 2000); // 150 g, 7% left
    await expect(page.getByText('Almost gone')).toBeVisible();
    await page.getByRole('heading', { name: 'Close batch' }).waitFor();
    await page.locator('section [data-action="close-ask"]').click();
    await page.getByRole('alertdialog').locator('[data-action="T48"]').click();
    await expect(page.getByText('93% logged')).toBeVisible();
    await expect(
      page.getByText('About 1 portion never got logged.', { exact: false }),
    ).toBeVisible();
    await page.locator('[data-action="T50"]').click();
    await expect(page.getByText('Nothing in the fridge')).toBeVisible();
  });

  test('a batch logged down to 0 g stays on Home until it is closed', async ({ page }) => {
    await saveBatch(page);
    await logGrams(page, 2150); // all 2,150 g
    await page.locator('footer [data-action="T49"]').click();
    await expect(page.locator('[data-action="T19"]', { hasText: 'Chicken penne' })).toBeVisible();
    await expect(page.getByText('Almost gone')).toBeVisible();
  });

  test('closing asks first, and "Keep it open" leaves the batch alone', async ({ page }) => {
    await saveBatch(page);
    await page.getByRole('button', { name: 'Close this batch early' }).click();
    await page.getByRole('button', { name: 'Keep it open' }).click();
    await expect(page.getByRole('button', { name: 'Close this batch early' })).toBeVisible();
  });
});
