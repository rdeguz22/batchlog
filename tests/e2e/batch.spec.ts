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
    await expect(next).toBeDisabled();
    await page.locator('[data-action="T27"]').click();
    await addFood(page, 'Penne', '500');
    await page.locator('[data-action="T35"]').click();
    await expect(next).toBeEnabled();
    await next.click();
    await expect(page.getByRole('heading', { name: 'Weigh the batch' })).toBeVisible();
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

  test('F33: a label with decimals is saved, and its values show rounded', async ({ page }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.getByLabel('Batch name').fill('Pesto pasta');
    await page.locator('[data-action="T27"]').click();
    await page.getByLabel('Search foods').fill('pesto');
    await page.getByRole('button', { name: 'Add from label' }).click();
    await page.getByLabel('Food name').fill('Basil pesto');
    await page.getByLabel('Serving size (g)').fill('60');
    await page.getByLabel('Calories').fill('250');
    await page.getByLabel('Protein (g)').fill('3');
    await page.getByLabel('Carbs (g)').fill('5.5');
    await page.getByLabel('Fat (g)').fill('24');
    await page.getByLabel('Amount used (g)').fill('190');
    await page.locator('[data-action="T36"]').click();
    await expect(page.getByText('In this batch: 1')).toBeVisible();
    // 5.5 g per 60 g serving is 9.1666… g per 100 g
    await expect(page.getByText('P 5, C 9.2, F 40')).toBeVisible();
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

  test('T75: the amount of a food already added can be changed', async ({ page }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await addFood(page, 'Penne', '500');
    await expect(page.getByText('Penne 500 g')).toBeVisible();
    // The food's row now shows its amount; tapping it opens the field filled in.
    await page.getByRole('button', { name: 'Change Penne, 500 g' }).click();
    await expect(page.getByLabel('Grams of Penne')).toHaveValue('500');
    await page.getByLabel('Grams of Penne').fill('300');
    await page.getByRole('button', { name: 'Update', exact: true }).click();
    await expect(page.getByText('Penne 300 g')).toBeVisible(); // replaced, not 800 g
    await expect(page.getByText('In this batch: 1')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Change Penne, 300 g' })).toBeVisible();
  });

  test('T75: a food used in an earlier batch can be added in one tap, then changed', async ({
    page,
  }) => {
    await saveBatch(page); // remembers 1,000 g of chicken breast (D7)
    await page.locator('footer [data-action="T49"]').click();
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await page.getByRole('button', { name: 'Add 1,000 g of Chicken breast' }).click();
    await expect(page.getByText('Chicken breast 1,000 g')).toBeVisible();
    await page.getByRole('button', { name: 'Change Chicken breast, 1,000 g' }).click();
    await page.getByLabel('Grams of Chicken breast').fill('750');
    await page.getByRole('button', { name: 'Update', exact: true }).click();
    await expect(page.getByText('Chicken breast 750 g')).toBeVisible();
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

  test('F37: a batch runs from the day it is saved, shown on Batch, Home and Summary', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 14, 12)); // a Monday: a 3-day batch is Mon–Wed
    await page.reload();
    await fillNewBatch(page);
    await page.getByRole('button', { name: 'Fewer days' }).click();
    await page.getByRole('button', { name: 'Fewer days' }).click(); // 3 days
    await page.locator('[data-action="T29"]').click();
    await page.getByLabel('Scale reading (g)').fill('4000');
    await page.locator('[data-action="T41"]').click();
    await expect(page.getByText('Planned through Wed, Dec 16')).toBeVisible();
    await page.locator('footer [data-action="T49"]').click();
    const card = page.locator('[data-action="T19"]', { hasText: 'Chicken penne' });
    await expect(card).toContainText('Planned through Wed, Dec 16');
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('button', { name: 'Summary' })
      .click();
    const row = page.locator('[data-action="T51"]', { hasText: 'Chicken penne' });
    await expect(row).toContainText('Planned through Wed, Dec 16');
  });

  test('F36: Save batch explains why it is greyed out', async ({ page }) => {
    await fillNewBatch(page);
    await page.locator('[data-action="T29"]').click();
    const save = page.locator('[data-action="T41"]');
    await page.getByLabel('Scale reading (g)').fill('1500');
    await expect(save).toBeDisabled();
    await expect(page.getByRole('alert')).toContainText(
      'The scale reading must be more than the large pot (1,850 g).',
    );
    await expect(page.getByText(/must be more than/)).toHaveCount(1); // said once, not twice
    await page.getByLabel('Scale reading (g)').fill('4000');
    await expect(page.getByText('2,150 g', { exact: true })).toBeVisible();
    await expect(save).toBeEnabled();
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

test.describe('batch screens', () => {
  test('F17: tapping a batch card in “In your fridge” opens that batch', async ({ page }) => {
    await page.locator('[data-action="T62"]').click();
    await page.locator('[data-action="T19"]', { hasText: 'Turkey sweet potato chili' }).click();
    await expect(page.getByRole('heading', { name: 'Turkey sweet potato chili' })).toBeVisible();
  });

  test('F28: Search and Label tabs on Add Ingredients swap their panels', async ({ page }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await expect(page.getByLabel('Search foods')).toBeVisible();
    await page.getByRole('tab', { name: 'Label' }).click();
    await expect(page.getByLabel('Serving size (g)')).toBeVisible();
    await expect(page.getByLabel('Search foods')).toBeHidden();
    await page.getByRole('tab', { name: 'Search' }).click();
    await expect(page.getByLabel('Serving size (g)')).toBeHidden();
  });

  test('I9: after Add, keyboard focus stays on that food instead of jumping to the top', async ({
    page,
  }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await page.getByRole('button', { name: 'Add Onion', exact: true }).click();
    await page.getByLabel('Grams of Onion').fill('250');
    await page.getByLabel('Grams of Onion').press('Enter'); // keyboard only
    await expect(page.getByText('In this batch: 1')).toBeVisible();
    // Onion moved into "Used in your last batches"; focus followed it there.
    await expect(
      page.locator('[data-food="Onion"] [data-action="grams-open"]').first(),
    ).toBeFocused();
  });

  test('F39: Show details reveals per-100 g values; tapping again hides them', async ({ page }) => {
    await fillNewBatch(page);
    await page.locator('[data-action="T29"]').click();
    await page.getByLabel('Scale reading (g)').fill('4000');
    await page.locator('[data-action="T40"]').click();
    await expect(page.getByText('Per 100 g cooked')).toBeVisible();
    await page.locator('[data-action="T40"]').click();
    await expect(page.getByText('Per 100 g cooked')).toBeHidden();
  });

  test('C2: after the first load, a whole batch works with the network off', async ({
    page,
    context,
  }) => {
    await context.setOffline(true);
    await saveBatch(page);
    await logGrams(page, 410);
    await expect(page.getByRole('status', { name: 'Portion logged' })).toBeVisible();
  });
});

test.describe('undo', () => {
  test('T66: Undo after ✕ on New Batch puts the ingredient back', async ({ page }) => {
    await fillNewBatch(page);
    await page.getByRole('button', { name: 'Remove Penne' }).click();
    await expect(page.getByText('Removed Penne.')).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('button', { name: 'Remove Penne' })).toBeVisible();
  });

  test('T67: Ctrl/⌘+Z after ✕ on a tray chip puts the ingredient back', async ({ page }) => {
    await page.locator('[data-action="T18"]').first().click();
    await page.locator('[data-action="T27"]').click();
    await addFood(page, 'Penne', '500');
    await page.getByRole('button', { name: 'Remove Penne' }).click();
    await expect(page.getByText('In this batch: 0')).toBeVisible();
    await page.keyboard.press('ControlOrMeta+z');
    await expect(page.getByText('In this batch: 1')).toBeVisible();
  });

  test('F47: Ctrl/⌘+Z undoes the last portion, but not while typing in a field', async ({
    page,
  }) => {
    await saveBatch(page);
    await logGrams(page, 410);
    await expect(page.getByRole('status', { name: 'Portion logged' })).toBeVisible();
    await page.getByLabel('Portion weight (g)').fill('12');
    await page.getByLabel('Portion weight (g)').press('ControlOrMeta+z'); // text undo, not T46
    await expect(page.getByRole('status', { name: 'Portion logged' })).toBeVisible();
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('ControlOrMeta+z');
    await expect(page.getByRole('status', { name: 'Portion logged' })).toBeHidden();
    await expect(page.getByText('2,150 g', { exact: true })).toBeVisible();
  });

  test('T70: after Undo on New Batch, Redo takes the ingredient out again', async ({ page }) => {
    await fillNewBatch(page);
    await page.getByRole('button', { name: 'Remove Penne' }).click();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('Put back Penne.')).toBeVisible();
    await page.getByRole('button', { name: 'Redo' }).click();
    await expect(page.getByRole('button', { name: 'Remove Penne' })).toBeHidden();
    await expect(page.getByText('Removed Penne.')).toBeVisible();
  });

  test('T68: Ctrl+Y and Ctrl/⌘+Shift+Z log an undone portion again', async ({ page }) => {
    await saveBatch(page);
    await logGrams(page, 410);
    const card = page.getByRole('status', { name: 'Portion logged' });
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('ControlOrMeta+z');
    await expect(page.getByText('Took back 410 g.')).toBeVisible();
    await page.keyboard.press('Control+y');
    await expect(card).toContainText('410 g');
    await page.keyboard.press('ControlOrMeta+z');
    await page.keyboard.press('ControlOrMeta+Shift+z');
    await expect(card).toContainText('1,740 g, 81%');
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

  test('the suggested portion fills the field only when tapped, and updates as you eat', async ({
    page,
  }) => {
    await saveBatch(page); // 2,150 g over 5 meals
    const field = page.getByLabel('Portion weight (g)');
    await expect(page.getByText('Suggested: what’s left ÷ 5 meals left')).toBeVisible();
    await expect(field).toHaveValue('');
    await page.getByRole('button', { name: 'Use 430 g' }).click();
    await expect(field).toHaveValue('430');
    await expect(page.getByText(/^430 g is /)).toBeVisible();
    await page.getByLabel('Portion weight (g)').fill('600');
    await page.locator('[data-action="T44"]').click();
    // 1,550 g left over 4 meals
    await expect(page.getByRole('button', { name: 'Use 388 g' })).toBeVisible();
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
    // With no container saved yet, the Container tab is where you save one.
    await expect(page.getByRole('heading', { name: 'Save a container' })).toBeVisible();
    await expect(page.locator('[data-action="T44"]')).toHaveCount(0);
  });

  test('F48 / F44: a saved container is selected and can be logged', async ({ page }) => {
    await saveBatch(page);
    await page.getByRole('tab', { name: 'Container' }).click();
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

  test('F48: another container can be saved from the Container tab, or cancelled', async ({
    page,
  }) => {
    await saveBatch(page);
    await page.getByRole('tab', { name: 'Container' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Glass box');
    await page.getByLabel('Empty (g)').fill('350');
    await page.getByLabel('Full (g)').fill('750');
    await page.locator('[data-action="T47"]').click();
    await page.getByRole('button', { name: 'Save another container' }).click();
    await expect(page.getByRole('heading', { name: 'Save a container' })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Glass box, 400 g' })).toBeVisible();
    await expect(page.locator('[data-action="T44"]')).toBeVisible();
  });

  test('Home shows the percent left as a whole number, like Batch and Summary', async ({
    page,
  }) => {
    await saveBatch(page);
    await logGrams(page, 400); // 1,750 of 2,150 g: 81.4% left
    await page.locator('footer [data-action="T49"]').click();
    await expect(page.getByText('81% left')).toBeVisible();
    await expect(page.getByText(/81\.4/)).toHaveCount(0);
  });

  test('F49 / I8: above 10% there is only a "close early" link', async ({ page }) => {
    await saveBatch(page);
    await logGrams(page, 1300); // 40% left
    await expect(page.getByRole('button', { name: 'Close this batch early' })).toBeVisible();
    await expect(page.getByText('Almost gone')).toHaveCount(0);
  });

  test('I8: the gauge turns orange with "Almost gone" at 10% or less', async ({ page }) => {
    await saveBatch(page);
    const gauge = page.locator('.gauge');
    const fill = page.locator('.gauge-fill');
    const colour = () => fill.evaluate((el) => getComputedStyle(el).backgroundColor);
    await logGrams(page, 1000); // 1,150 g, 53% left
    await expect(gauge).not.toHaveClass(/low/);
    const normal = await colour();
    await logGrams(page, 1000); // 150 g, 7% left
    await expect(gauge).toHaveClass(/low/);
    await expect(page.getByText('Almost gone')).toBeVisible();
    expect(await colour()).not.toBe(normal);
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

  test('once everything is logged it offers to close; Not yet keeps it open', async ({ page }) => {
    await saveBatch(page);
    await logGrams(page, 2150);
    const offer = page.getByRole('region', { name: 'All logged. Close Chicken penne?' });
    await expect(offer).toBeVisible();
    await expect(page.getByLabel('Portion weight (g)')).toHaveCount(0);
    await offer.getByRole('button', { name: 'Not yet' }).click();
    await expect(offer).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Close batch' })).toBeVisible();
  });

  test('Close batch on the offer opens Closed Batch', async ({ page }) => {
    await saveBatch(page);
    await logGrams(page, 2150);
    await page
      .getByRole('region', { name: /All logged/ })
      .locator('[data-action="T48"]')
      .click();
    await expect(page.getByText('100% logged')).toBeVisible();
  });

  test('closing asks first, and "Keep it open" leaves the batch alone', async ({ page }) => {
    await saveBatch(page);
    await page.getByRole('button', { name: 'Close this batch early' }).click();
    await page.getByRole('button', { name: 'Keep it open' }).click();
    await expect(page.getByRole('button', { name: 'Close this batch early' })).toBeVisible();
  });
});
