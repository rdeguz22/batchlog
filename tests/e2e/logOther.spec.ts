// End-to-end tests for Log Other Food (S11, F54–F56) in a 390 px phone viewport. Each test
// starts on Home with setup done (a 2,600 kcal goal) and nothing logged.
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // A fixed day (a Monday), so dates and the week chart don't depend on when the tests run.
  await page.clock.setFixedTime(new Date(2026, 11, 14, 12));
  await page.addInitScript(() => {
    if (localStorage.getItem('batchlog')) return;
    const goal = { calories: 2600, protein: 195, carbs: 293, fat: 72 };
    localStorage.setItem('batchlog', JSON.stringify({ goal }));
  });
  await page.goto('./');
  await page.locator('[data-action="T22"]').click();
  await expect(page.getByRole('heading', { name: 'Log other food' })).toBeVisible();
});

async function quickAdd(page: Page, name: string, calories: string) {
  await page.getByRole('tab', { name: 'Quick add' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Calories (kcal)').fill(calories);
  await page.getByRole('button', { name: 'Log it' }).click();
}

const tray = (page: Page) => page.getByRole('region', { name: 'Logged today' });

test('T61: Done and the Back arrow both return Home', async ({ page }) => {
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await page.locator('[data-action="T22"]').click();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
});

test('F54: a weighed food from the list is logged and confirmed', async ({ page }) => {
  await page.getByLabel('Search foods').fill('chicken');
  await page.getByRole('button', { name: 'Add Chicken breast', exact: true }).click();
  await page.getByLabel('Grams of Chicken breast').fill('150');
  await expect(page.getByText('g raw, 180 kcal')).toBeVisible(); // live preview
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText(/Logged Chicken breast, 180 kcal/);
  await expect(tray(page)).toContainText('Chicken breast 150 g, 180 kcal');
  await expect(page.getByText('Logged today: 1')).toBeVisible();
});

test('F54: a food with no grams shows an error and logs nothing', async ({ page }) => {
  await page.getByRole('button', { name: 'Add Eggs', exact: true }).click();
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText(/how many grams/);
  await expect(page.getByText('Logged today: 0')).toBeVisible();
});

test('F55: quick add refuses a missing name or calories, then logs once fixed', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Quick add' }).click();
  await page.getByRole('button', { name: 'Log it' }).click();
  await expect(page.getByRole('alert')).toHaveText(/name/);
  await page.getByLabel('Name').fill('Granola bar');
  await page.getByRole('button', { name: 'Log it' }).click();
  await expect(page.getByRole('alert')).toHaveText(/calories/);
  await page.getByLabel('Calories (kcal)').fill('190');
  await page.getByRole('button', { name: 'Log it' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(tray(page)).toContainText('Granola bar 190 kcal');
});

test('F55: the quick add form clears after logging, ready for the next one', async ({ page }) => {
  await quickAdd(page, 'Latte', '120');
  await expect(page.getByLabel('Name')).toHaveValue('');
  await expect(page.getByLabel('Calories (kcal)')).toHaveValue('');
});

test('F33 on S11: a label food is logged and can be found in search afterwards', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Label' }).click();
  await page.getByLabel('Food name').fill('Greek yogurt');
  await page.getByLabel('Serving size (g)').fill('170');
  await page.getByLabel('Calories').fill('100');
  await page.getByLabel('Protein (g)').fill('17');
  await page.getByLabel('Carbs (g)').fill('6');
  await page.getByLabel('Fat (g)').fill('0');
  await page.getByLabel('Amount eaten (g)').fill('170');
  await page.getByRole('button', { name: 'Save and log' }).click();
  await expect(tray(page)).toContainText('Greek yogurt 170 g, 100 kcal');
  await page.getByRole('tab', { name: 'Search' }).click();
  await page.getByLabel('Search foods').fill('yogurt');
  await expect(page.getByRole('button', { name: 'Add Greek yogurt', exact: true })).toBeVisible();
});

test('F33 on S11: after fixing one field, the error names the field that is still wrong', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Label' }).click();
  await page.getByLabel('Food name').fill('Granola');
  await page.getByLabel('Serving size (g)').fill('0');
  await page.getByRole('button', { name: 'Save and log' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'Enter the serving size in grams (more than 0).',
  );
  await page.getByLabel('Serving size (g)').fill('40');
  await page.getByLabel('Calories').fill('-1');
  await page.getByRole('button', { name: 'Save and log' }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter calories per serving (0 or more).');
});

test('F55: a mistyped huge quick add is refused with a message', async ({ page }) => {
  await quickAdd(page, 'Typo', '1e9');
  await expect(page.getByRole('alert')).toHaveText('Enter 10,000 kcal or less.');
  await expect(tray(page)).not.toContainText('Typo');
});

test('F56: ✕ removes a logged food and lowers the total', async ({ page }) => {
  await quickAdd(page, 'Granola bar', '190');
  await quickAdd(page, 'Latte', '120');
  await expect(page.getByText('310 kcal', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Remove Granola bar' }).click();
  await expect(page.getByRole('button', { name: 'Remove Granola bar' })).toHaveCount(0);
  await expect(page.getByText('120 kcal', { exact: true })).toBeVisible();
});

test('F56 / T65: removing a food, or Undo, keeps what is half typed in Quick add', async ({
  page,
}) => {
  await quickAdd(page, 'Granola bar', '190');
  await page.getByLabel('Name').fill('Latte');
  await page.getByRole('button', { name: 'Remove Granola bar' }).click();
  await expect(page.getByLabel('Name')).toHaveValue('Latte');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(tray(page)).toContainText('Granola bar 190 kcal');
  await expect(page.getByLabel('Name')).toHaveValue('Latte');
});

test('food logged here counts on Home and survives a reload', async ({ page }) => {
  await quickAdd(page, 'Granola bar', '190');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('2,410', { exact: true })).toBeVisible(); // kcal left
  await page.reload();
  await expect(page.getByText('2,410', { exact: true })).toBeVisible();
});

test('T65: Undo after ✕ puts the food back, from the button or Ctrl/⌘+Z', async ({ page }) => {
  await quickAdd(page, 'Granola bar', '190');
  await page.getByRole('button', { name: 'Remove Granola bar' }).click();
  await expect(page.getByText('Removed Granola bar.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(tray(page)).toContainText('Granola bar 190 kcal');
  await expect(page.getByText('Removed Granola bar.')).toBeHidden();

  await page.getByRole('button', { name: 'Remove Granola bar' }).click();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(tray(page)).toContainText('Granola bar 190 kcal');
});
