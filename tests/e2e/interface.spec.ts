// Interface requirements (I1, I2, I7, I12) and accessibility, checked on every built screen. One tour
// walks first launch -> setup -> Home -> a whole batch -> Log Other Food -> Macros Explainer
// -> Summary,
// and each test runs its check at every stop, so a new screen only needs adding to the tour.
// Accessibility uses axe-core, the engine behind most automated WCAG checkers, at WCAG 2.1 AA.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Check = (page: Page, screen: string) => Promise<void>;

async function tour(page: Page, check: Check) {
  // Animations off, so sizes and colours are measured at rest (users can ask for this too).
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await check(page, 'About You');
  await page.getByRole('button', { name: 'Skip' }).click();
  await check(page, 'Daily Goal');
  await page.getByRole('button', { name: /^Maintain/ }).click();
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await check(page, 'Home (empty)');
  await page.locator('[data-action="T62"]').click();
  await page.locator('[data-action="T17"]').click();
  await check(page, 'Home (demo data, macros open)');
  await page.getByRole('button', { name: 'More options' }).click();
  await page.getByRole('button', { name: 'Reset all data' }).click();
  await check(page, 'Reset confirmation');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.locator('[data-action="T18"]').first().click();
  await page.getByLabel('Batch name').fill('Chicken penne');
  await check(page, 'New Batch');
  await page.locator('[data-action="T27"]').click();
  await page.getByRole('button', { name: 'Add Penne', exact: true }).click();
  await page.getByLabel('Grams of Penne').fill('500');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await check(page, 'Add Ingredients');
  await page.getByRole('tab', { name: 'Label' }).click();
  await check(page, 'Add Ingredients, Label tab');
  await page.locator('[data-action="T35"]').click();
  await page.locator('[data-action="T29"]').click();
  await page.getByLabel('Scale reading (g)').fill('2500');
  await check(page, 'Weigh Batch');
  await page.locator('[data-action="T41"]').click();
  await check(page, 'Batch');
  await page.getByLabel('Portion weight (g)').fill('600');
  await page.locator('[data-action="T44"]').click();
  await check(page, 'Batch, portion logged (almost gone)');
  await page.getByRole('tab', { name: 'Container' }).click();
  await check(page, 'Batch, Container tab');
  await page.locator('section [data-action="close-ask"]').click();
  await check(page, 'Close confirmation');
  await page.getByRole('button', { name: 'Keep it open' }).click();
  await page.getByRole('tab', { name: 'Weigh rest' }).click();
  await page.getByLabel('What’s left now weighs (g)').fill('0');
  await page.locator('[data-action="T44"]').click();
  await check(page, 'Batch, all logged (offer to close)');
  await page.locator('[data-action="T48"]').click();
  await check(page, 'Closed Batch');
  await page.locator('[data-action="T50"]').click();
  await page.locator('[data-action="T22"]').click();
  await page.getByRole('tab', { name: 'Quick add' }).click();
  await page.getByRole('button', { name: 'Log it' }).click(); // shows its error
  await check(page, 'Log Other Food, Quick add error');
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Macros' }).click();
  await page.getByRole('button', { name: 'What are macros?' }).click();
  await check(page, 'Macros Explainer');
  await page.getByRole('button', { name: 'Got it' }).click();
  await page.locator('[data-action="T21"]').click();
  await check(page, 'Daily Goal (editing)');
  await page.locator('[data-action="T72"]').click();
  await check(page, 'Your details');
  await page.locator('[data-action="T74"]').click();
  await page.locator('[data-action="T14b"]').click();
  await page.locator('[data-action="T23"]').click();
  await check(page, 'Summary');
  await page.getByText('Show as table').click();
  await check(page, 'Summary, week as a table');
}

test.describe('every screen', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`has no automatic WCAG 2.1 AA violations (${scheme} theme)`, async ({ page }) => {
      test.slow(); // axe runs on every screen of the tour
      // Without motion each screen is checked as it settles: mid-animation, faded text can
      // fail colour contrast for a moment.
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await tour(page, async (p, screen) => {
        const { violations } = await new AxeBuilder({ page: p })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        const found = violations.map(
          (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
        );
        expect(found, `on ${screen}`).toEqual([]);
      });
    });
  }

  test('I1: is usable at 375 px with no horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await tour(page, async (p, screen) => {
      const width = await p.evaluate(() => document.documentElement.scrollWidth);
      expect(width, `on ${screen}`).toBeLessThanOrEqual(375);
    });
  });

  test('I2: every tap target is at least 44 × 44 px', async ({ page }) => {
    await tour(page, async (p, screen) => {
      const small = await p.locator('[data-action]').evaluateAll((els) =>
        els
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44))
          .map(({ el, r }) => `${el.getAttribute('data-action')} ${r.width}×${r.height}`),
      );
      expect(small, `on ${screen}`).toEqual([]);
    });
  });

  test('I7: a down or up chevron appears only on a control that opens a panel', async ({
    page,
  }) => {
    await tour(page, async (p, screen) => {
      const stray = await p
        .locator('svg[data-icon="chevronDown"], svg[data-icon="chevronUp"]')
        .evaluateAll((els) =>
          els
            .filter((el) => !el.closest('[aria-expanded], summary'))
            .map((el) => el.parentElement?.textContent),
        );
      expect(stray, `on ${screen}`).toEqual([]);
      // No ▾ or ▼ typed as text outside a disclosure control either.
      const text = await p.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) =>
            [...el.childNodes].some((n) => n.nodeType === 3 && /[▾▼▴▲]/.test(n.textContent ?? '')),
          )
          .filter((el) => !el.closest('[aria-expanded], summary'))
          .map((el) => el.textContent),
      );
      expect(text, `on ${screen}`).toEqual([]);
    });
  });

  test('I12: only elements with a data-action are styled as buttons', async ({ page }) => {
    await tour(page, async (p, screen) => {
      const unnamed = await p
        .locator('button:visible:not([data-action])')
        .evaluateAll((els) => els.map((el) => el.textContent || el.getAttribute('aria-label')));
      expect(unnamed, `on ${screen}`).toEqual([]);
    });
  });
});

// A returning user: setup is done, so the app opens on Home.
const returning = (page: Page) =>
  page.addInitScript(() => {
    if (localStorage.getItem('batchlog')) return;
    const goal = { calories: 2600, protein: 195, carbs: 293, fat: 72 };
    localStorage.setItem('batchlog', JSON.stringify({ goal }));
  });

test.describe('interface requirements', () => {
  test('I3: Save batch is grey with a one-line reason until the batch can be saved', async ({
    page,
  }) => {
    await returning(page);
    await page.goto('./');
    await page.locator('[data-action="T18"]').first().click();
    await page.getByLabel('Batch name').fill('Chili');
    await page.locator('[data-action="T27"]').click();
    await page.getByRole('button', { name: 'Add Onion', exact: true }).click();
    await page.getByLabel('Grams of Onion').fill('250');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.locator('[data-action="T35"]').click();
    await page.locator('[data-action="T29"]').click();
    const save = page.locator('[data-action="T41"]');
    await expect(save).toBeDisabled();
    await expect(page.locator('#save-reason')).toBeVisible();
    await expect(save).toHaveAttribute('aria-describedby', 'save-reason');
  });

  test('I5: calorie figures on Home and New Batch say eaten, goal, left or estimated', async ({
    page,
  }) => {
    await returning(page);
    await page.goto('./');
    const hero = page.getByRole('region', { name: "Today's calorie progress" });
    for (const label of ['Eaten', 'Goal', 'kcal left']) {
      await expect(hero.getByText(label, { exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: /Chicken & rice bowls/ }).click();
    await expect(page.getByText('Estimated batch total')).toBeVisible();
    await expect(page.getByText(/kcal each \(estimated\)/)).toBeVisible();
  });

  test('I6: an error sits next to its field, uses role="alert" and says how to fix it', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.getByLabel('Calories (kcal)').fill('900');
    await page.getByRole('button', { name: 'Finish setup' }).click();
    const field = page.locator('.field', { has: page.getByLabel('Calories (kcal)') });
    await expect(field.getByRole('alert')).toHaveText(/between 1,000 and 6,000/);
  });

  test('I9: the keyboard reaches Start a new batch with a visible focus outline', async ({
    page,
    browserName,
  }) => {
    await returning(page);
    await page.goto('./');
    const start = page.locator('.home-new');
    // Safari's Tab only visits form fields by default; Option+Tab visits buttons too.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    for (let i = 0; i < 10 && !(await start.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press(tab);
    }
    await expect(start).toBeFocused();
    const outline = await start.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'New Batch' })).toBeVisible();
  });

  test('I10: setup screens show the step count and mark About You optional', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('Step 1 of 2 · Optional')).toBeVisible();
    await page.getByRole('button', { name: 'Skip' }).click();
    await expect(page.getByText('Step 2 of 2')).toBeVisible();
  });

  test('I11: Start a new batch is full width and visible without scrolling at 375 × 667', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await returning(page);
    await page.goto('./');
    const start = page.locator('.home-new');
    await expect(start).toBeInViewport({ ratio: 1 });
    const box = (await start.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(375 - 2 * 20 - 1); // the page's side padding
  });
});

test('I4: the portion preview updates within 300 ms of typing', async ({ page }) => {
  await returning(page);
  await page.goto('./');
  await page.locator('[data-action="T62"]').click();
  await page.locator('[data-action="T19"]').first().click();
  const input = page.getByLabel('Portion weight (g)');
  // Time inside the page: from the input event to the preview text changing.
  const ms = await input.evaluate(
    (el: HTMLInputElement) =>
      new Promise<number>((resolve) => {
        const preview = el.closest('section')!.querySelector('[aria-live="polite"]')!;
        const start = performance.now();
        new MutationObserver((_, obs) => {
          if (preview.textContent?.startsWith('410 g is')) {
            obs.disconnect();
            resolve(performance.now() - start);
          }
        }).observe(preview, { childList: true, subtree: true, characterData: true });
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setValue.call(el, '410');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }),
  );
  expect(ms).toBeLessThan(300);
});
