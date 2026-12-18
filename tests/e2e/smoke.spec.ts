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

test.describe('Home', () => {
  test('F15: Macros opens a panel of protein, carbs and fat against the goal; again closes it', async ({
    page,
  }) => {
    await returning(page);
    await page.goto('./');
    const toggle = page.locator('[data-action="T17"]');
    await toggle.click();
    await expect(page.getByText('0 / 195 g')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await toggle.click();
    await expect(page.getByText('0 / 195 g')).toBeHidden();
  });

  test('F19: Edit daily goal opens Daily Goal filled in with the saved goal', async ({ page }) => {
    await returning(page);
    await page.goto('./');
    await page.locator('[data-action="T21"]').click();
    await expect(page.getByRole('heading', { name: 'Daily Goal' })).toBeVisible();
    await expect(page.getByLabel('Calories (kcal)')).toHaveValue('2600');
    await expect(page.getByLabel('Protein (g)')).toHaveValue('195');
    await expect(page.getByLabel('Fat (g)')).toHaveValue('72');
  });

  test('F21: the bottom navigation highlights the current tab and opens New batch', async ({
    page,
  }) => {
    await returning(page);
    await page.goto('./');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('button', { name: 'Home' })).toHaveClass(/active/);
    await nav.getByRole('button', { name: 'New batch' }).click();
    await expect(page.getByRole('heading', { name: 'New Batch' })).toBeVisible();
  });

  test('a tap below the floating tab bar, at the screen edge, still opens that tab', async ({
    page,
  }) => {
    await returning(page);
    await page.goto('./');
    const tab = page.getByRole('navigation', { name: 'Main' }).getByRole('button', {
      name: 'Summary',
    });
    const box = (await tab.boundingBox())!;
    const height = page.viewportSize()!.height;
    expect(box.y + box.height).toBeLessThan(height - 10); // it floats above the edge
    await page.mouse.click(box.x + box.width / 2, height - 1);
    await expect(page.getByRole('heading', { name: 'Summary' })).toBeVisible();
  });

  test('F58: examples show until the first batch; then recent batches show the date made', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 14, 12)); // the browser's "today"
    await returning(page);
    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'Start from an example' })).toBeVisible();
    await page.locator('[data-action="T62"]').click();
    await expect(page.getByRole('heading', { name: 'Start from an example' })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Recent batches' })).toBeVisible();
    await expect(page.getByText('Made Dec 14, 2026 · Reuse batch').first()).toBeVisible();
  });
});

// The phone's Back gesture (useHashBack) sends the same transition as the on-screen Back.
test.describe('phone Back gesture', () => {
  test('goes back from Macros Explainer to Home, like Got it', async ({ page }) => {
    await returning(page);
    await page.goto('./');
    await page.locator('[data-action="T17"]').click();
    await page.getByRole('button', { name: 'What are macros?' }).click();
    await expect(page.getByRole('heading', { name: 'What are macros?' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  });

  test('goes back a setup step from Daily Goal and keeps About You’s entries (F8)', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByLabel('Age').fill('21');
    await page.getByRole('button', { name: 'Save & next' }).click();
    await expect(page.getByRole('heading', { name: 'Daily Goal' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'About You' })).toBeVisible();
    await expect(page.getByLabel('Age')).toHaveValue('21');
  });

  test('is refused on New Batch, so a stray swipe never throws the draft away', async ({
    page,
  }) => {
    await returning(page);
    await page.goto('./');
    await page.locator('[data-action="T18"]').first().click();
    await page.getByLabel('Batch name').fill('Chili');
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'New Batch' })).toBeVisible();
    await expect(page.getByLabel('Batch name')).toHaveValue('Chili');
  });
});

test('phone Back gesture: after Done from a batch, one Back on Home leaves the app', async ({
  page,
}) => {
  await returning(page);
  await page.goto('./');
  await page.locator('[data-action="T62"]').click();
  await page.locator('[data-action="T19"]').first().click();
  await page.locator('footer [data-action="T49"]').click(); // Done, not Back
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('about:blank'); // the page before the app
});

test('F6: About You answers set the presets', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Height (in)').fill('70');
  await page.getByLabel('Weight (lb)').fill('170');
  await page.getByLabel('Age').fill('21');
  await page.getByRole('button', { name: 'Male', exact: true }).click();
  await page.getByRole('button', { name: 'Save & next' }).click();
  await expect(page.getByText('Presets from About You')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cut 2,350 kcal' })).toBeVisible();
  await page.getByRole('button', { name: 'Maintain 2,750 kcal' }).click();
  await expect(page.getByLabel('Calories (kcal)')).toHaveValue('2750');
  await expect(page.getByLabel('Protein (g)')).toHaveValue('206');
});

test('F7: skipping About You keeps the default presets', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByText('Presets from About You')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Maintain 2,600 kcal' })).toBeVisible();
});

test.describe('your details after setup (T72–T74)', () => {
  // A returning user who entered 70 in, 175 lb, 21, Male during setup: Maintain is 2,800 kcal.
  const withDetails = (page: Page) =>
    page.addInitScript(() => {
      if (localStorage.getItem('batchlog')) return;
      const goal = { calories: 2600, protein: 195, carbs: 293, fat: 72 };
      const profile = { height: 70, weight: 175, age: 21, sex: 'Male' };
      localStorage.setItem('batchlog', JSON.stringify({ goal, profile }));
    });

  async function openDetails(page: Page) {
    await withDetails(page);
    await page.goto('./');
    await page.locator('[data-action="T21"]').click();
    await expect(page.getByRole('button', { name: /^Maintain 2,800 kcal/ })).toBeVisible();
    await page.getByRole('button', { name: 'Edit your details' }).click();
    await expect(page.getByRole('heading', { name: 'Your details' })).toBeVisible();
  }

  test('T72 / T73: details can be changed later, and the presets follow them', async ({ page }) => {
    await openDetails(page);
    await expect(page.getByText('Step 1 of 2')).toHaveCount(0); // not a setup step any more
    await expect(page.getByRole('button', { name: 'Skip' })).toHaveCount(0);
    await expect(page.getByLabel('Weight (lb)')).toHaveValue('175');
    await page.getByLabel('Weight (lb)').fill('160');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Daily Goal' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Maintain 2,700 kcal/ })).toBeVisible();
    await page.reload(); // saved, not just shown
    await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  });

  test('T74: Back, or the phone Back gesture, returns to Daily Goal without saving', async ({
    page,
  }) => {
    await openDetails(page);
    await page.getByLabel('Weight (lb)').fill('160');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('button', { name: /^Maintain 2,800 kcal/ })).toBeVisible();
    await page.getByRole('button', { name: 'Edit your details' }).click();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Daily Goal' })).toBeVisible();
  });
});

test('D6: Home rolls over to the new day at midnight while it stays open', async ({ page }) => {
  await returning(page);
  await page.clock.install({ time: new Date(2026, 11, 17, 23, 59, 30) });
  await page.goto('./');
  await expect(page.getByText('Thursday, December 17')).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(page.getByText('Friday, December 18')).toBeVisible();
});
