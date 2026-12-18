// Redo (T68–T71) and the Batch screen's suggestions: what Redo does after each Undo, when the
// one-step redo stack is cleared, the suggested next portion, and when the app offers to close.
import { describe, expect, it } from 'vitest';
import { allLogged, suggestedPortion } from '../../src/model/nutrition';
import { emptyData } from '../../src/model/storage';
import type { LogEntry } from '../../src/model/types';
import { appReducer, initialState, type Action, type AppState } from '../../src/state/appReducer';
import { TRANSITIONS } from '../../src/state/transitions';
import { dataWith, testBatch } from './fixtures';

const NOW = new Date(2026, 10, 13, 12, 0).toISOString();
const run = (state: AppState, ...actions: Action[]) => actions.reduce(appReducer, state);
const granola = { name: 'Granola bar', calories: 190, protein: 4, carbs: 29, fat: 7 };
const portion = (grams: number, n = 0): LogEntry => ({
  id: `b1-${n}`,
  batchId: 'b1',
  foodName: null,
  grams,
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  method: 'weight',
  timestamp: NOW,
});

// An open 2,200 g batch (5 meals), reached from Home.
const onBatch = () => run(initialState(dataWith(), 'S4'), { type: 'T19', batchId: 'b1' });
const logged = () => run(onBatch(), { type: 'T44', method: 'weight', grams: 410, now: NOW });

// New Batch with penne and chicken, the chicken (index 1) just removed.
const removedOnNewBatch = () =>
  run(
    initialState(emptyData(), 'S4'),
    { type: 'T18' },
    { type: 'T26', patch: { name: 'Chicken penne' } },
    { type: 'T27' },
    { type: 'T33', food: 'Penne', state: 'dry', grams: 500 },
    { type: 'T33', food: 'Chicken breast', state: 'raw', grams: 1000 },
    { type: 'T35' },
    { type: 'T28', index: 1 },
  );

describe('Redo transitions', () => {
  it('adds T68–T71, one Redo for each Undo, on the same screen as that Undo', () => {
    const on = (id: string) => TRANSITIONS.find((t) => t.id === id);
    expect(on('T68')).toMatchObject({ from: 'S8', to: 'S8' });
    expect(on('T69')).toMatchObject({ from: 'S11', to: 'S11' });
    expect(on('T70')).toMatchObject({ from: 'S5', to: 'S5' });
    expect(on('T71')).toMatchObject({ from: 'S6', to: 'S6' });
  });
});

describe('T68 Redo a logged portion (S8)', () => {
  it('Undo (T46) keeps the portion it took back; Redo logs the same entry again', () => {
    const before = logged();
    const undone = run(before, { type: 'T46' });
    expect(undone.data.log).toEqual([]);
    expect(undone.ui.undone).toMatchObject({ kind: 'portion', entry: { grams: 410 } });

    const redone = run(undone, { type: 'T68' });
    expect(redone.data.log).toEqual(before.data.log);
    expect(redone.ui.lastLoggedId).toBe(before.ui.lastLoggedId); // its Undo card is back
    expect(redone.ui.undone).toBeNull();
  });

  it('Undo and Redo alternate: undo, redo, undo leaves nothing logged', () => {
    const s = run(logged(), { type: 'T46' }, { type: 'T68' }, { type: 'T46' });
    expect(s.data.log).toEqual([]);
    expect(s.ui.undone).not.toBeNull();
  });

  it('a new change clears Redo, as a new command clears the redo stack', () => {
    const undone = run(logged(), { type: 'T46' });
    const changed = run(undone, { type: 'T43', tab: 'container' });
    expect(changed.ui.undone).toBeNull();
    expect(run(changed, { type: 'T68' }).data.log).toEqual([]);
  });

  it('a refused action keeps Redo available', () => {
    const undone = run(logged(), { type: 'T46' });
    expect(run(undone, { type: 'T60', id: 'x' }).ui.undone).not.toBeNull();
  });

  it('leaving the screen ends the chance to redo', () => {
    const s = run(logged(), { type: 'T46' }, { type: 'T49' }, { type: 'T19', batchId: 'b1' });
    expect(run(s, { type: 'T68' }).data.log).toEqual([]);
  });

  it('Redo with nothing undone does nothing', () => {
    const s = logged();
    expect(appReducer(s, { type: 'T68' })).toBe(s);
  });
});

describe('T69 Redo a removed food (S11)', () => {
  it('after Undo (T65), Redo removes the same food again and offers Undo again', () => {
    const added = run(
      initialState(emptyData(), 'S4'),
      { type: 'T22' },
      {
        type: 'T59',
        now: NOW,
        quick: granola,
      },
    );
    const undone = run(added, { type: 'T60', id: added.data.log[0].id }, { type: 'T65' });
    expect(undone.data.log).toHaveLength(1);
    expect(undone.ui.undone).toMatchObject({ kind: 'log', index: 0 });

    const redone = run(undone, { type: 'T69' });
    expect(redone.data.log).toEqual([]);
    expect(redone.ui.removed).toMatchObject({ kind: 'log' });
    expect(run(redone, { type: 'T65' }).data.log).toEqual(added.data.log);
  });
});

describe('T70 / T71 Redo a removed ingredient (S5, S6)', () => {
  it('T70: after Undo (T66) on New Batch, Redo takes the chicken out again', () => {
    const undone = run(removedOnNewBatch(), { type: 'T66' });
    expect(undone.ui.batchDraft!.ingredients).toHaveLength(2);
    const redone = run(undone, { type: 'T70' });
    expect(redone.ui.batchDraft!.ingredients.map((i) => i.food)).toEqual(['Penne']);
    expect(redone.ui.removed).toMatchObject({ kind: 'ingredient', index: 1 });
    expect(redone.ui.undone).toBeNull();
  });

  it('T71: the same on the Add Ingredients tray', () => {
    const tray = run(
      initialState(emptyData(), 'S4'),
      { type: 'T18' },
      { type: 'T27' },
      { type: 'T33', food: 'Penne', state: 'dry', grams: 500 },
      { type: 'T63', index: 0 },
      { type: 'T67' },
      { type: 'T71' },
    );
    expect(tray.ui.batchDraft!.ingredients).toEqual([]);
  });

  it('a Redo from another screen is refused', () => {
    const undone = run(removedOnNewBatch(), { type: 'T66' });
    expect(appReducer(undone, { type: 'T71' })).toBe(undone);
  });
});

describe('suggestedPortion() (mixed initiative)', () => {
  it('splits a fresh batch over the planned meals: 2,200 g over 5 meals is 440 g', () => {
    expect(suggestedPortion(testBatch(), [])).toEqual({ grams: 440, mealsLeft: 5 });
  });

  it('updates as you eat: after one 600 g portion, 1,600 g over 4 meals is 400 g', () => {
    expect(suggestedPortion(testBatch(), [portion(600)])).toEqual({ grams: 400, mealsLeft: 4 });
  });

  it('once more portions are logged than planned, the suggestion is the rest of the batch', () => {
    const six = [1, 2, 3, 4, 5, 6].map((n) => portion(300, n));
    expect(suggestedPortion(testBatch(), six)).toEqual({ grams: 400, mealsLeft: 1 });
  });

  it('suggests nothing when the share would round to 0 g, since 0 g can’t be logged', () => {
    expect(suggestedPortion(testBatch({ cookedWeight: 2 }), [])).toBeNull(); // 0.4 g each
  });

  it('ignores other batches and food logged outside a batch', () => {
    const other = { ...portion(500), batchId: 'b2' };
    const outside = { ...portion(200), batchId: null };
    expect(suggestedPortion(testBatch(), [other, outside])).toEqual({ grams: 440, mealsLeft: 5 });
  });

  it('suggests nothing when the batch is empty', () => {
    expect(suggestedPortion(testBatch(), [portion(2200)])).toBeNull();
  });
});

describe('allLogged() (offer to close)', () => {
  it('is false with food left and true at 1% or less left (22 g of 2,200 g)', () => {
    expect(allLogged(testBatch(), [portion(2100)])).toBe(false);
    expect(allLogged(testBatch(), [portion(2178)])).toBe(true);
    expect(allLogged(testBatch(), [portion(2200)])).toBe(true);
  });
});
