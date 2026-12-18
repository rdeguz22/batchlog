// End-to-end tests for Summary (S10, F13, F21, F52, F53, F57, F59) in a 390 px viewport.
// Each test starts with setup done (a 2,600 kcal goal) and two demo batches, one of which is
// logged down and closed where a test needs a closed batch.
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
  await page.locator('[data-action="T62"]').click(); // demo batches
});

const openSummary = (page: Page) => page.locator('[data-action="T23"]').click();

async function logFromBatch(page: Page, name: string, grams: number) {
  await page.locator('[data-action="T19"]', { hasText: name }).click();
  await page.getByLabel('Portion weight (g)').fill(String(grams));
  await page.locator('[data-action="T44"]').click();
  await expect(page.getByRole('status', { name: 'Portion logged' })).toBeVisible();
  await page.locator('footer [data-action="T49"]').click();
}

test('F21: the Summary tab opens Summary and is highlighted; Home goes back', async ({ page }) => {
  await openSummary(page);
  await expect(page.getByRole('heading', { name: 'Summary', level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('button', { name: 'Summary' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await nav.getByRole('button', { name: 'Home' }).click();
  await expect(page.getByRole('heading', { name: 'Today', level: 1 })).toBeVisible();
});

test('F52: after two portions, Summary shows calories, macros, each portion and each batch', async ({
  page,
}) => {
  await logFromBatch(page, 'Chicken & rice bowls', 400);
  await logFromBatch(page, 'Turkey sweet potato chili', 300);
  await openSummary(page);

  const today = page.getByRole('region', { name: 'Today', exact: true });
  await expect(today.getByText('kcal eaten so far')).toBeVisible();
  await expect(today.getByText(/of 2,600 kcal goal · [\d,]+ kcal left/)).toBeVisible();
  for (const macro of ['Protein', 'Carbs', 'Fat']) {
    await expect(today.getByRole('progressbar', { name: `${macro} eaten today` })).toBeVisible();
  }

  const portions = page.getByRole('region', { name: 'Today’s portions' }).getByRole('listitem');
  await expect(portions).toHaveCount(2);
  await expect(portions.first()).toContainText('Chicken & rice bowls');
  await expect(portions.first()).toContainText('By weight, 400 g');
  await expect(portions.first()).toContainText(/\d{1,2}:\d{2} (AM|PM)/);

  const batches = page.getByRole('region', { name: 'Your batches' });
  await expect(batches.getByText(/3,200 g left · 89% left/)).toBeVisible();
});

test('F52: with nothing logged today, Summary says so instead of an empty list', async ({
  page,
}) => {
  await openSummary(page);
  await expect(page.getByText('Nothing logged yet today.', { exact: false })).toBeVisible();
});

test('F53 / F51: View summary opens an open batch and a closed one; Done returns', async ({
  page,
}) => {
  // Close the chili first: log all 2,800 g, then close it.
  await page.locator('[data-action="T19"]', { hasText: 'Turkey sweet potato chili' }).click();
  await page.getByLabel('Portion weight (g)').fill('2800');
  await page.locator('[data-action="T44"]').click();
  // All logged: the Batch screen offers to close, and Close batch on the offer closes it.
  await page
    .getByRole('region', { name: /All logged/ })
    .locator('[data-action="T48"]')
    .click();
  await page.locator('[data-action="T50"]').click();
  await openSummary(page);

  await page.locator('[data-action="T51"]', { hasText: 'Chicken & rice bowls' }).click();
  await expect(page.getByRole('heading', { name: 'Chicken & rice bowls' })).toBeVisible();
  await expect(page.getByText('Left in batch')).toBeVisible();
  await page.locator('footer [data-action="T49"]').click();
  await expect(page.getByRole('heading', { name: 'Summary', level: 1 })).toBeVisible();

  await page.locator('[data-action="T52"]', { hasText: 'Turkey sweet potato chili' }).click();
  await expect(page.getByText('100% logged')).toBeVisible();
  await page.locator('[data-action="T50"]').click();
  await expect(page.getByRole('heading', { name: 'Summary', level: 1 })).toBeVisible();
});

test('F13: editing the goal from Summary returns to Summary measured against the new goal', async ({
  page,
}) => {
  await openSummary(page);
  await page.locator('[data-action="T53"]').click();
  await expect(page.getByLabel('Calories (kcal)')).toHaveValue('2600'); // F19
  await page.getByLabel('Calories (kcal)').fill('3000');
  await page.getByRole('button', { name: 'Save goal' }).click();
  await expect(page.getByRole('heading', { name: 'Summary', level: 1 })).toBeVisible();
  await expect(page.getByText(/of 3,000 kcal goal/)).toBeVisible();
  await expect(page.getByText(/of 21,000 kcal/)).toBeVisible(); // the week is 7 × the new goal
});

test('F57: Log other food from Summary, then Done, returns to Summary with it counted', async ({
  page,
}) => {
  await openSummary(page);
  await page.locator('[data-action="T54"]').click();
  await page.getByRole('tab', { name: 'Quick add' }).click();
  await page.getByLabel('Name').fill('Granola bar');
  await page.getByLabel('Calories (kcal)').fill('190');
  await page.getByRole('button', { name: 'Log it' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('heading', { name: 'Summary', level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Today’s portions' })).toContainText('Granola bar');
  await expect(page.getByText('Quick add', { exact: true })).toBeVisible();
});

test('F59: the week shows eaten against 7 × the goal, and each day can be read out', async ({
  page,
}) => {
  await logFromBatch(page, 'Chicken & rice bowls', 400);
  await openSummary(page);
  const week = page.getByRole('region', { name: 'This week' });
  await expect(week.getByText(/of 18,200 kcal/)).toBeVisible();
  await expect(week.getByText(/kcal left for the week/)).toBeVisible();
  await expect(week.getByText(/on \w+day \(today\)/)).toBeVisible();

  // Another day's column updates the readout (the chart's tooltip).
  const days = week.locator('[data-action="week-day"]');
  await expect(days).toHaveCount(7);
  const other = (await days.nth(0).getAttribute('aria-pressed')) === 'true' ? 1 : 0;
  await days.nth(other).click();
  await expect(days.nth(other)).toHaveAttribute('aria-pressed', 'true');
  await expect(week.getByText(/^0 kcal on \w+day/)).toBeVisible();

  // Every value is also in the table, so nothing depends on reading the chart.
  await week.getByText('Show as table').click();
  await expect(week.getByRole('table')).toBeVisible();
  await expect(week.getByRole('row')).toHaveCount(8); // header + 7 days
});
