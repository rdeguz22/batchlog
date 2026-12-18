import { describe, expect, it } from 'vitest';
import { capacity, LOG_METHODS } from '../../src/model/logMethods';
import {
  closeMessage,
  cookedWeight,
  gramsLeft,
  logPortion,
  perMeal,
  planText,
  showCloseCard,
} from '../../src/model/nutrition';
import {
  validateContainer,
  validateGoal,
  validateLabel,
  validateQuickAdd,
  validateWeigh,
} from '../../src/model/validate';
import { addIngredient, emptyDraft } from '../../src/model/batchDraft';
import { FOODS } from '../../src/model/foodRepository';
import { logOther } from '../../src/model/otherFood';
import { testBatch } from './fixtures';

const NOW = new Date(2026, 10, 19, 12, 0);

describe('F23 plan line', () => {
  it('planText(5, 1, 2640) shows 5 meals at about 528 kcal', () => {
    expect(planText(5, 1, 2640)).toBe('5 meals, about 528 kcal each');
  });
});

describe('F35–F36 weighing', () => {
  it('cookedWeight(4000, 1850) is 2,150 g, 430 g per meal', () => {
    expect(cookedWeight(4000, 1850)).toBe(2150);
    expect(perMeal(2150, 5)).toBe(430);
  });
  it('validateWeigh rejects 1,800 with a 1,850 pot', () => {
    expect(validateWeigh(1800, 1850).ok).toBe(false);
    expect(validateWeigh(4000, 1850).ok).toBe(true);
  });
  it('a decimal scale reading gives a whole cooked weight', () => {
    expect(cookedWeight(4000.6, 1850)).toBe(2151);
  });
  it('a reading that is over the pot by less than 0.5 g is refused, as 0 g of food', () => {
    expect(validateWeigh(1850.3, 1850).ok).toBe(false);
  });
});

describe('F43 log by weight', () => {
  it('410 g of a 2,200 g / 2,876 kcal batch is 536 kcal and leaves 1,790 g', () => {
    const batch = testBatch();
    const result = logPortion(batch, [], 410, 'weight', NOW);
    if (!result.ok) throw new Error(result.message);
    expect(Math.round(result.entry.calories)).toBe(536);
    expect(gramsLeft(batch, [result.entry])).toBe(1790);
  });

  it('a portion that rounds to 0 g is refused, so the log never shows "0 g"', () => {
    expect(logPortion(testBatch(), [], 0.4, 'weight', NOW)).toMatchObject({
      ok: false,
      message: 'Enter a portion of more than 0 g.',
    });
  });

  it('a decimal portion is logged as whole grams, so what is logged is what is shown', () => {
    const result = logPortion(testBatch(), [], 0.6, 'weight', NOW);
    if (!result.ok) throw new Error(result.message);
    expect(result.entry.grams).toBe(1);
  });

  it('D3: the entry has every field', () => {
    const result = logPortion(testBatch(), [], 410, 'weight', NOW);
    if (!result.ok) throw new Error(result.message);
    for (const f of [
      'id',
      'batchId',
      'grams',
      'calories',
      'protein',
      'carbs',
      'fat',
      'method',
      'timestamp',
    ]) {
      expect(result.entry).toHaveProperty(f);
    }
  });
});

describe('F44–F45 container and weigh rest', () => {
  it('a 350 g / 750 g container logs 400 g', () => {
    expect(capacity({ name: 'Glass', emptyWeight: 350, fullWeight: 750 })).toBe(400);
  });
  it('800 g left with 450 g on the scale logs 350 g', () => {
    const weighRest = LOG_METHODS.find((m) => m.id === 'weighRest')!;
    expect(weighRest.toGrams({ method: 'weighRest', leftNow: 450 }, 800)).toBe(350);
  });
});

describe('F46 invalid portions', () => {
  const batch = testBatch({ cookedWeight: 1790 });
  it.each([0, -10, NaN, Infinity, 1e9])('rejects %s g', (g) => {
    expect(logPortion(batch, [], g, 'weight', NOW).ok).toBe(false);
  });
  it('rejects more than what is left', () => {
    expect(logPortion(batch, [], 1800, 'weight', NOW)).toMatchObject({
      ok: false,
      message: 'Only 1,790 g is left in this batch.',
    });
  });
});

describe('F49–F50 closing', () => {
  it('Close batch card at 8% left, not at 40%', () => {
    const batch = testBatch({ cookedWeight: 2000 });
    const entry = (grams: number) => ({ ...logOk(batch, grams) });
    expect(showCloseCard(batch, [entry(1840)])).toBe(true);
    expect(showCloseCard(batch, [entry(1200)])).toBe(false);
  });
  it('the card appears at exactly 10% left, and not at 10.1%', () => {
    const batch = testBatch({ cookedWeight: 2000 });
    expect(showCloseCard(batch, [logOk(batch, 1800)])).toBe(true); // 200 g, 10%
    expect(showCloseCard(batch, [logOk(batch, 1798)])).toBe(false); // 202 g, 10.1%
  });
  it('exactly 5% unlogged is still a close match; 6% is not', () => {
    expect(closeMessage(2000, 1900, 400)).toBe('close match');
    expect(closeMessage(2000, 1880, 400)).not.toBe('close match');
  });
  it('3% unlogged is a close match; 23% names the missing portions', () => {
    expect(closeMessage(2000, 1940, 400)).toBe('close match');
    expect(closeMessage(2000, 1540, 400)).toBe('about 1 portion never got logged');
  });
});

function logOk(batch: ReturnType<typeof testBatch>, grams: number) {
  const r = logPortion(batch, [], grams, 'weight', NOW);
  if (!r.ok) throw new Error(r.message);
  return r.entry;
}

// A mistyped extra digit, or a pasted "1e9", is caught with a message instead of being saved.
describe('upper limits (F12, F30, F33, F36, F48, F54, F55)', () => {
  const label = {
    name: 'Bar',
    servingGrams: 40,
    kcal: 190,
    protein: 4,
    carbs: 30,
    fat: 7,
    grams: 40,
  };
  it('F30: an ingredient over 20 kg is refused; 20 kg is fine', () => {
    const add = (grams: number) =>
      addIngredient(emptyDraft(), { food: 'Penne', state: 'dry', grams });
    expect(add(20_001)).toMatchObject({ ok: false, message: 'Enter 20,000 g or less.' });
    expect(add(20_000).ok).toBe(true);
  });
  it('F36: a scale reading over 50 kg is refused', () => {
    expect(validateWeigh(1e9, 1850)).toMatchObject({ ok: false, field: 'scaleReading' });
  });
  it('F48: a container over 10 kg full is refused', () => {
    const box = { name: 'Box', emptyWeight: 350, fullWeight: 10_001 };
    expect(validateContainer(box, [])).toMatchObject({ ok: false });
  });
  it('F12: a macro over 1,000 g is refused', () => {
    const goal = { calories: 2600, protein: 1e9, carbs: 293, fat: 72 };
    expect(validateGoal(goal)).toMatchObject({ ok: false, field: 'protein' });
  });
  it('F33: a label with 10,001 kcal per serving is refused', () => {
    expect(validateLabel({ ...label, kcal: 10_001 }, [])).toMatchObject({ ok: false });
    expect(validateLabel(label, []).ok).toBe(true);
  });
  it('F54: a food weighed at over 20 kg is refused', () => {
    const chicken = FOODS.find((f) => f.name === 'Chicken breast')!;
    expect(logOther(chicken, 'cooked', 1e9, NOW)).toMatchObject({ ok: false });
  });
  it('F55: a quick add over 10,000 kcal is refused', () => {
    const quick = { name: 'Typo', calories: 1e9, protein: NaN, carbs: NaN, fat: NaN };
    expect(validateQuickAdd(quick)).toMatchObject({
      ok: false,
      message: 'Enter 10,000 kcal or less.',
    });
  });
});
