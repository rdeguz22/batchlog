// Food eaten outside a batch (S11, F54–F56): the model rules first, then what each tap on the
// Log Other Food screen does to the data. Named by requirement so this reads as S11's spec.
import { describe, expect, it } from 'vitest';
import { FOODS } from '../../src/model/foodRepository';
import { dailyTotals } from '../../src/model/totals';
import { logOther, otherFoodsOn, quickAdd, removeLog } from '../../src/model/otherFood';
import { emptyData } from '../../src/model/storage';
import type { LogEntry } from '../../src/model/types';
import { appReducer, initialState, type Action, type AppState } from '../../src/state/appReducer';

const TODAY = '2026-11-13';
const NOON = new Date(2026, 10, 13, 12, 0);
const NOW = NOON.toISOString();
const chicken = FOODS.find((f) => f.name === 'Chicken breast')!;
const granola = { name: 'Granola bar', calories: 190, protein: 4, carbs: 29, fat: 7 };
const run = (state: AppState, ...actions: Action[]) => actions.reduce(appReducer, state);
const kcalToday = (s: AppState) => dailyTotals(s.data.log, TODAY).calories;
const entry = (r: ReturnType<typeof logOther>) => {
  if (!r.ok) throw new Error(r.message);
  return r.entry;
};

// Home -> Log Other Food, with nothing logged yet.
const onLogOther = () => run(initialState(emptyData(), 'S4'), { type: 'T22' });

describe('F54 logOther()', () => {
  it('150 g of raw chicken breast is 180 kcal, worked out from its per-100 g values', () => {
    const e = entry(logOther(chicken, 'raw', 150, NOON));
    expect(e).toMatchObject({ foodName: 'Chicken breast', grams: 150, batchId: null });
    expect(e.calories).toBe(180);
    expect(e.method).toBe('other');
  });

  it('the entry counts toward today’s totals', () => {
    const e = entry(logOther(chicken, 'raw', 150, NOON));
    expect(dailyTotals([e], TODAY).calories).toBe(180);
  });

  it('cooked and raw give different calories for the same weight', () => {
    const raw = entry(logOther(chicken, 'raw', 100, NOON)).calories;
    const cooked = entry(logOther(chicken, 'cooked', 100, NOON)).calories;
    expect(cooked).not.toBe(raw);
  });

  it('refuses 0 g, a negative weight, and a blank field', () => {
    for (const grams of [0, -50, NaN]) {
      expect(logOther(chicken, 'raw', grams, NOON)).toMatchObject({ ok: false, field: 'grams' });
    }
  });
});

describe('F55 quickAdd()', () => {
  it('logs a name and calories with no weight', () => {
    expect(entry(quickAdd(granola, NOON))).toMatchObject({
      foodName: 'Granola bar',
      grams: 0,
      calories: 190,
      protein: 4,
      batchId: null,
    });
  });

  it('requires a name (spaces alone don’t count)', () => {
    expect(quickAdd({ ...granola, name: '   ' }, NOON)).toMatchObject({
      ok: false,
      message: expect.stringMatching(/name/),
    });
  });

  it('requires calories above 0', () => {
    for (const calories of [0, -10, NaN]) {
      expect(quickAdd({ ...granola, calories }, NOON)).toMatchObject({
        ok: false,
        message: expect.stringMatching(/calories/),
      });
    }
  });

  it('blank macros count as 0, but a negative macro is refused', () => {
    const blank = entry(quickAdd({ ...granola, protein: NaN, carbs: NaN, fat: NaN }, NOON));
    expect(blank).toMatchObject({ protein: 0, carbs: 0, fat: 0 });
    expect(quickAdd({ ...granola, fat: -1 }, NOON)).toMatchObject({ ok: false });
  });

  it('trims the name', () => {
    expect(entry(quickAdd({ ...granola, name: '  Latte ' }, NOON)).foodName).toBe('Latte');
  });
});

describe('F56 removeLog()', () => {
  const a = entry(quickAdd(granola, NOON));
  const b = { ...entry(logOther(chicken, 'raw', 150, NOON)), id: 'other-2' };

  it('takes one entry out and lowers today’s totals by exactly its calories', () => {
    const log = removeLog([a, b], a.id);
    expect(log).toEqual([b]);
    expect(dailyTotals(log, TODAY).calories).toBe(180);
  });

  it('an id that isn’t in the log changes nothing', () => {
    expect(removeLog([a, b], 'nope')).toEqual([a, b]);
  });
});

describe('otherFoodsOn()', () => {
  it('lists only today’s food from outside a batch', () => {
    const other = entry(quickAdd(granola, NOON));
    const yesterday = entry(quickAdd(granola, new Date(2026, 10, 12, 20, 0)));
    const fromBatch: LogEntry = { ...other, id: 'b1-1', batchId: 'b1', method: 'weight' };
    expect(otherFoodsOn([other, { ...yesterday, id: 'y' }, fromBatch], TODAY)).toEqual([other]);
  });
});

describe('S11 Log Other Food screen', () => {
  it('F20 / F57: T22 opens it from Home and T61 Done returns Home', () => {
    const s = onLogOther();
    expect(s.ui.screen).toBe('S11');
    expect(run(s, { type: 'T61' }).ui.screen).toBe('S4');
  });

  it('F20 / F57: T54 opens it from Summary and Done returns to Summary', () => {
    const s = run(initialState(emptyData(), 'S10'), { type: 'T54' }, { type: 'T61' });
    expect(s.ui.screen).toBe('S10');
  });

  it('T58 logs a food from the list, stays on the screen, and confirms it', () => {
    const s = run(onLogOther(), {
      type: 'T58',
      now: NOW,
      food: 'Chicken breast',
      state: 'raw',
      grams: 150,
    });
    expect(s.ui.screen).toBe('S11');
    expect(kcalToday(s)).toBe(180);
    expect(s.ui.notice).toBe('Logged Chicken breast, 180 kcal.');
  });

  it('T58 with no grams shows an error and logs nothing', () => {
    const s = run(onLogOther(), {
      type: 'T58',
      now: NOW,
      food: 'Chicken breast',
      state: 'raw',
      grams: NaN,
    });
    expect(s.data.log).toEqual([]);
    expect(s.ui.errors.grams).toMatch(/grams/);
  });

  it('T58 from a label saves the food for search and logs what was eaten', () => {
    const label = {
      name: 'Greek yogurt',
      servingGrams: 170,
      kcal: 100,
      protein: 17,
      carbs: 6,
      fat: 0,
      grams: 170,
    };
    const s = run(onLogOther(), { type: 'T58', now: NOW, label });
    expect(s.data.customFoods.map((f) => f.name)).toEqual(['Greek yogurt']);
    expect(kcalToday(s)).toBeCloseTo(100);
  });

  it('T59 with a blank name is the [error] loop: it stays with the reason and logs nothing', () => {
    const s = run(onLogOther(), { type: 'T59', now: NOW, quick: { ...granola, name: '' } });
    expect(s.ui.screen).toBe('S11');
    expect(s.data.log).toEqual([]);
    expect(s.ui.errors.quickAdd).toMatch(/name/);
  });

  it('T59 quick add logs it, and fixing an error clears the message', () => {
    const s = run(
      onLogOther(),
      { type: 'T59', now: NOW, quick: { ...granola, calories: 0 } },
      { type: 'T59', now: NOW, quick: granola },
    );
    expect(kcalToday(s)).toBe(190);
    expect(s.ui.errors).toEqual({});
  });

  it('T60 removes that item and lowers today’s total', () => {
    const added = run(onLogOther(), { type: 'T59', now: NOW, quick: granola });
    const s = run(added, { type: 'T60', id: added.data.log[0].id });
    expect(s.data.log).toEqual([]);
    expect(kcalToday(s)).toBe(0);
  });

  it('T60 on one of two foods logged at the same moment removes only that one', () => {
    const both = run(
      onLogOther(),
      { type: 'T59', now: NOW, quick: granola },
      { type: 'T59', now: NOW, quick: { ...granola, name: 'Latte', calories: 120 } },
    );
    const s = run(both, { type: 'T60', id: both.data.log[0].id });
    expect(s.data.log.map((e) => e.foodName)).toEqual(['Latte']);
  });

  it('T65 Undo puts a removed food back in its place, and today’s total with it', () => {
    const two = run(
      onLogOther(),
      { type: 'T59', now: NOW, quick: granola },
      { type: 'T59', now: NOW, quick: { ...granola, name: 'Latte', calories: 120 } },
    );
    const removed = run(two, { type: 'T60', id: two.data.log[0].id });
    expect(removed.ui.removed).toMatchObject({ kind: 'log', index: 0 });
    const undone = run(removed, { type: 'T65' });
    expect(undone.data.log).toEqual(two.data.log);
    expect(kcalToday(undone)).toBe(310);
    expect(undone.ui.removed).toBeNull();
  });

  it('T65 does nothing twice, and nothing after leaving the screen', () => {
    const added = run(onLogOther(), { type: 'T59', now: NOW, quick: granola });
    const removed = run(added, { type: 'T60', id: added.data.log[0].id });
    expect(run(removed, { type: 'T65' }, { type: 'T65' }).data.log).toHaveLength(1);
    const left = run(removed, { type: 'T61' }, { type: 'T22' }, { type: 'T65' });
    expect(left.data.log).toEqual([]);
  });

  it('T57 switching tabs clears the last tab’s error', () => {
    const s = run(
      onLogOther(),
      { type: 'T59', now: NOW, quick: { ...granola, name: '' } },
      { type: 'T57' },
    );
    expect(s.ui.errors).toEqual({});
  });

  it('food logged here shows on Home’s daily total after Done', () => {
    const s = run(
      onLogOther(),
      { type: 'T59', now: NOW, quick: granola },
      { type: 'T58', now: NOW, food: 'Chicken breast', state: 'raw', grams: 150 },
      { type: 'T61' },
    );
    expect(s.ui.screen).toBe('S4');
    expect(kcalToday(s)).toBe(370);
  });
});
