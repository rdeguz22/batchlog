// Model tests for building a batch (S5–S7) and closing it (S9). Each is named by requirement.
import { describe, expect, it } from 'vitest';
import {
  addSelected,
  createBatch,
  draftCookedWeight,
  draftMealDates,
  emptyDraft,
  nextReason,
  OTHER_POT,
  pickFood,
  rememberAmounts,
  removeIngredient,
  saveReason,
  selectedCount,
  toggleMealDay,
  updateBasics,
  withWeighDefaults,
  type BatchDraft,
} from '../../src/model/batchDraft';
import { FOODS, POTS } from '../../src/model/foodRepository';
import { portionGrams } from '../../src/model/logMethods';
import { batchTotals, closeBatch, closedSummary, planText } from '../../src/model/nutrition';
import { validateContainer, validateLabel, type LabelForm } from '../../src/model/validate';
import type { LogEntry } from '../../src/model/types';
import { testBatch } from './fixtures';

const food = (name: string) => FOODS.find((f) => f.name === name)!;
const TODAY = '2026-11-13'; // a Friday

// A ready-to-save draft: 500 g dry penne and 1,000 g raw chicken, 4,000 g in the large pot.
function readyDraft(overrides: Partial<BatchDraft> = {}): BatchDraft {
  return {
    ...withWeighDefaults(
      {
        name: 'Chicken penne',
        days: 5,
        mealsPerDay: 1,
        ingredients: [
          { food: 'Penne', state: 'dry', grams: 500 },
          { food: 'Chicken breast', state: 'raw', grams: 1000 },
        ],
      },
      TODAY,
    ),
    scaleReading: 4000,
    ...overrides,
  };
}

describe('F16 / F23 days and meals per day', () => {
  it('a new draft starts empty with 5 days and 1 meal per day', () => {
    expect(emptyDraft()).toEqual({ name: '', days: 5, mealsPerDay: 1, ingredients: [] });
  });

  it('the pickers stay between 1–14 days and 1–6 meals', () => {
    const d = updateBasics(emptyDraft(), { days: 20, mealsPerDay: 0 });
    expect(d.days).toBe(14);
    expect(d.mealsPerDay).toBe(1);
  });

  it('with no ingredients the plan line shows only the meal count', () => {
    expect(planText(5, 2, 0)).toBe('10 meals');
  });
});

describe('F25 removing an ingredient', () => {
  it('removeIngredient() then batchTotals() drops by that item', () => {
    const d = readyDraft();
    const before = batchTotals(d.ingredients).kcal;
    const after = batchTotals(removeIngredient(d, 1).ingredients).kcal;
    expect(Math.round(before - after)).toBe(1200); // 1,000 g raw chicken at 120 kcal per 100 g
  });
});

describe('F26 Next needs a name and an ingredient', () => {
  it('names what is missing', () => {
    expect(nextReason(emptyDraft())).toBe('Add a name and at least one ingredient to continue.');
    expect(nextReason({ ...emptyDraft(), name: 'Chili' })).toBe(
      'Add at least one ingredient to continue.',
    );
    expect(nextReason({ ...readyDraft(), name: '   ' })).toBe('Add a name to continue.');
  });

  it('is empty once both exist', () => {
    expect(nextReason(readyDraft())).toBe('');
  });
});

describe('F30–F32 choosing several ingredients', () => {
  it('checking a food uses its first state and counts it as selected', () => {
    const p = pickFood({}, food('Penne'), { selected: true });
    expect(p.Penne.state).toBe('dry');
    expect(selectedCount(p)).toBe(1);
  });

  it('F31: switching to cooked keeps it checked', () => {
    let p = pickFood({}, food('Penne'), { selected: true, grams: 500 });
    p = pickFood(p, food('Penne'), { state: 'cooked' });
    expect(p.Penne).toEqual({ state: 'cooked', selected: true, grams: 500 });
  });

  it('F32: addSelected() adds every checked food with grams', () => {
    let p = pickFood({}, food('Penne'), { selected: true, grams: 500 });
    p = pickFood(p, food('Broccoli'), { selected: true, grams: 300 });
    p = pickFood(p, food('Onion'), { selected: false, grams: 100 }); // unchecked: ignored
    const result = addSelected(emptyDraft(), p);
    if (!result.ok) throw new Error(result.message);
    expect(result.draft.ingredients.map((i) => i.food)).toEqual(['Penne', 'Broccoli']);
  });

  it('F32: a checked food with no grams adds nothing and the error names it', () => {
    let p = pickFood({}, food('Penne'), { selected: true, grams: 500 });
    p = pickFood(p, food('Broccoli'), { selected: true, grams: NaN });
    expect(addSelected(emptyDraft(), p)).toMatchObject({
      ok: false,
      message: 'Enter how many grams of Broccoli you used.',
    });
  });

  it('F32: adding the same food and state again merges the grams', () => {
    const d = readyDraft();
    const result = addSelected(d, pickFood({}, food('Penne'), { selected: true, grams: 100 }));
    if (!result.ok) throw new Error(result.message);
    expect(result.draft.ingredients).toHaveLength(2);
    expect(result.draft.ingredients[0].grams).toBe(600);
  });

  it('D7: the last amount used for each food is remembered', () => {
    const last = rememberAmounts({ Penne: 400 }, [{ food: 'Penne', state: 'dry', grams: 500 }]);
    expect(last).toEqual({ Penne: 500 });
  });
});

describe('F33 nutrition label form', () => {
  const label: LabelForm = {
    name: 'Basmati rice',
    servingGrams: 400,
    kcal: 840,
    protein: 0,
    carbs: 100,
    fat: 2,
    grams: 400,
  };

  it('accepts zero for a macro', () => {
    expect(validateLabel(label, FOODS).ok).toBe(true);
  });

  it.each<[Partial<LabelForm>, string]>([
    [{ name: '' }, 'Enter the food’s name.'],
    [{ servingGrams: 0 }, 'Enter the serving size in grams (more than 0).'],
    [{ kcal: NaN }, 'Enter calories per serving (0 or more).'],
    [{ fat: -1 }, 'Enter fat per serving (0 or more).'],
    [{ grams: 0 }, 'Enter how many grams you used (more than 0).'],
    [{ name: 'penne' }, '“penne” is already in the food list. Search for it instead.'],
  ])('rejects %o', (change, message) => {
    expect(validateLabel({ ...label, ...change }, FOODS)).toMatchObject({ ok: false, message });
  });
});

describe('F35–F38 weigh and schedule', () => {
  it('F35: cooked weight is the reading minus the chosen pot', () => {
    expect(POTS[0]).toEqual({ name: 'Large pot', grams: 1850 });
    expect(draftCookedWeight(readyDraft())).toBe(2150);
    expect(draftCookedWeight(readyDraft({ potIndex: OTHER_POT, customPot: 500 }))).toBe(3500);
  });

  it('F36: a reading at or below the pot blocks Save batch', () => {
    expect(saveReason(readyDraft({ scaleReading: 1850 }))).toBe(
      'The scale reading must be more than the pot weight.',
    );
    expect(saveReason(readyDraft({ scaleReading: NaN }))).toBe('Enter the scale reading to save.');
  });

  it('F36: "Other" needs a container weight', () => {
    expect(saveReason(readyDraft({ potIndex: OTHER_POT, customPot: NaN }))).toBe(
      'Enter the container weight (0 g or more).',
    );
  });

  it('F37: Fri Nov 13, 5 days, Mon–Fri ends Thu Nov 19', () => {
    const d = readyDraft({ mealDays: [1, 2, 3, 4, 5] });
    const dates = draftMealDates(d);
    expect(dates).toHaveLength(5);
    expect(dates[4].toDateString()).toBe('Thu Nov 19 2026');
  });

  it('F38: turning every day off blocks Save batch', () => {
    let d = readyDraft();
    for (const day of [0, 1, 2, 3, 4, 5, 6]) d = toggleMealDay(d, day);
    expect(d.mealDays).toEqual([]);
    expect(saveReason(d)).toBe('Pick at least one day.');
  });

  it('a valid draft can be saved', () => {
    expect(saveReason(readyDraft())).toBe('');
  });
});

describe('D2 / F40 createBatch', () => {
  it('returns a batch with every field, open at 100%', () => {
    const b = createBatch(readyDraft(), 'b9', TODAY);
    for (const field of [
      'id',
      'name',
      'ingredients',
      'days',
      'mealsPerDay',
      'potWeight',
      'cookedWeight',
      'totals',
      'startDate',
      'mealDays',
      'createdDate',
      'closed',
      'closedDate',
    ]) {
      expect(b).toHaveProperty(field);
    }
    expect(b).toMatchObject({ potWeight: 1850, cookedWeight: 2150, closed: false });
    expect(Math.round(b.totals.kcal)).toBe(3055); // 1,855 kcal penne + 1,200 kcal chicken
  });
});

describe('F44 / F45 turning a request into grams', () => {
  const glass = { name: 'Glass', emptyWeight: 350, fullWeight: 750 };

  it('F44: a container logs its capacity', () => {
    expect(portionGrams({ method: 'container', containerName: 'Glass' }, [glass], 2000)).toEqual({
      ok: true,
      grams: 400,
    });
  });

  it('F44: no container picked is an error', () => {
    expect(portionGrams({ method: 'container', containerName: null }, [glass], 2000)).toMatchObject(
      { ok: false, message: 'Pick the container you filled.' },
    );
  });

  it('F45: weighing more than was left is an error', () => {
    expect(portionGrams({ method: 'weighRest', leftNow: 800 }, [], 800)).toMatchObject({
      ok: false,
      message: 'What’s left must weigh less than the 800 g that was left before.',
    });
  });

  it('F45: weighing 0 g logs everything that was left', () => {
    expect(portionGrams({ method: 'weighRest', leftNow: 0 }, [], 800)).toEqual({
      ok: true,
      grams: 800,
    });
  });
});

describe('F48 saving a container', () => {
  const ok = { name: 'Glass', emptyWeight: 350, fullWeight: 750 };

  it('accepts a name, empty above 0, and full above empty', () => {
    expect(validateContainer(ok, []).ok).toBe(true);
  });

  it.each<[Partial<typeof ok>, string]>([
    [{ name: ' ' }, 'Give the container a name.'],
    [{ emptyWeight: 0 }, 'Enter the empty weight (more than 0 g).'],
    [{ fullWeight: 350 }, 'The full weight must be more than the empty weight.'],
  ])('rejects %o', (change, message) => {
    expect(validateContainer({ ...ok, ...change }, [])).toMatchObject({ ok: false, message });
  });

  it('rejects a name that is already saved', () => {
    expect(validateContainer({ ...ok, name: 'glass' }, [ok])).toMatchObject({ ok: false });
  });
});

describe('F49–F50 closing a batch', () => {
  const entry = (grams: number): LogEntry => ({
    id: `e${grams}`,
    batchId: 'b1',
    foodName: null,
    grams,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    method: 'weight',
    timestamp: '2026-11-14T12:00:00.000Z',
  });

  it('F49: closeBatch() marks it closed with today’s date and keeps the log', () => {
    expect(closeBatch(testBatch(), TODAY)).toMatchObject({ closed: true, closedDate: TODAY });
  });

  it('F50: 3% unlogged is a close match', () => {
    const s = closedSummary(testBatch({ cookedWeight: 2000 }), [entry(1940)]);
    expect(s).toMatchObject({ logged: 1940, unlogged: 60, percentLogged: 97, closeMatch: true });
  });

  it('F50: 23% unlogged names the missing portions', () => {
    // 2,000 g over 5 meals is 400 g per meal, so 460 g unlogged is about 1 portion.
    const s = closedSummary(testBatch({ cookedWeight: 2000 }), [entry(1540)]);
    expect(s).toMatchObject({ percentUnlogged: 23, closeMatch: false });
    expect(s.message).toBe('about 1 portion never got logged');
  });

  it('F50: nothing logged is 0% logged', () => {
    expect(closedSummary(testBatch(), [])).toMatchObject({ logged: 0, percentLogged: 0 });
  });
});
