// Reducer tests for the batch transitions T26–T50: what each tap does to the data and
// which screen opens. Named by requirement so this file reads as the batch part's spec.
import { describe, expect, it } from 'vitest';
import { copyHomeDraft } from '../../src/model/HomeData';
import { capacity } from '../../src/model/logMethods';
import { gramsLeft } from '../../src/model/nutrition';
import { emptyData } from '../../src/model/storage';
import { appReducer, initialState, type Action, type AppState } from '../../src/state/appReducer';
import { dataWith, testBatch } from './fixtures';

const TODAY = '2026-11-13';
const NOW = new Date(2026, 10, 13, 12, 0).toISOString();
const run = (state: AppState, ...actions: Action[]) => actions.reduce(appReducer, state);
const home = () => initialState(emptyData(), 'S4');
const left = (s: AppState) => {
  const b = s.data.batches.find((x) => x.id === s.ui.openBatchId)!;
  return gramsLeft(b, s.data.log);
};

// Home -> New Batch with a name -> Add Ingredients.
const adding = () =>
  run(home(), { type: 'T18' }, { type: 'T26', patch: { name: 'Chicken penne' } }, { type: 'T27' });

// ...with penne and chicken added to the tray.
const picking = () =>
  run(
    adding(),
    { type: 'T33', food: 'Penne', state: 'dry', grams: 500 },
    { type: 'T33', food: 'Chicken breast', state: 'raw', grams: 1000 },
  );

// ...added, then on Weigh Batch with a 4,000 g reading in the large pot.
const weighing = () =>
  run(picking(), { type: 'T35' }, { type: 'T29' }, { type: 'T38', patch: { scaleReading: 4000 } });

// An open 2,200 g batch, reached from Home.
const onBatch = () => run(initialState(dataWith(), 'S4'), { type: 'T19', batchId: 'b1' });

describe('S5 New Batch', () => {
  it('F16: Start a new batch opens an empty draft with 5 days and 1 meal', () => {
    const s = run(home(), { type: 'T18' });
    expect(s.ui.screen).toBe('S5');
    expect(s.ui.batchDraft).toMatchObject({ name: '', days: 5, mealsPerDay: 1, ingredients: [] });
  });

  it('F23: changing days and meals updates the draft', () => {
    const s = run(home(), { type: 'T18' }, { type: 'T26', patch: { days: 7, mealsPerDay: 2 } });
    expect(s.ui.batchDraft).toMatchObject({ days: 7, mealsPerDay: 2 });
  });

  it('F24: Add ingredients opens Add Ingredients for this batch', () => {
    expect(picking().ui.screen).toBe('S6');
  });

  it('F25: ✕ removes that ingredient', () => {
    const s = run(picking(), { type: 'T35' }, { type: 'T28', index: 0 });
    expect(s.ui.batchDraft!.ingredients.map((i) => i.food)).toEqual(['Chicken breast']);
  });

  it('T66: Undo after ✕ restores the ingredient; leaving New Batch ends the chance', () => {
    const before = run(picking(), { type: 'T35' });
    const removed = run(before, { type: 'T28', index: 1 });
    expect(removed.ui.removed).toMatchObject({ kind: 'ingredient', index: 1 });
    expect(run(removed, { type: 'T66' }).ui.batchDraft!.ingredients).toEqual(
      before.ui.batchDraft!.ingredients,
    );
    const away = run(removed, { type: 'T27' }, { type: 'T37' }, { type: 'T66' });
    expect(away.ui.batchDraft!.ingredients.map((i) => i.food)).toEqual(['Penne']);
  });

  it('F26 / T29b: Next is refused with a name but no ingredient, or the other way round', () => {
    const nameOnly = run(home(), { type: 'T18' }, { type: 'T26', patch: { name: 'Chili' } });
    expect(appReducer(nameOnly, { type: 'T29' })).toBe(nameOnly);
    const foodOnly = run(
      home(),
      { type: 'T18' },
      { type: 'T27' },
      { type: 'T33', food: 'Penne', state: 'dry', grams: 500 },
      { type: 'T35' },
    );
    expect(appReducer(foodOnly, { type: 'T29' })).toBe(foodOnly);
  });

  it('F26 / T29b: Next is refused without a name and an ingredient', () => {
    const s = run(home(), { type: 'T18' });
    expect(appReducer(s, { type: 'T29' })).toBe(s);
  });

  it('F27: Cancel goes Home and discards the draft', () => {
    const s = run(picking(), { type: 'T35' }, { type: 'T30' });
    expect(s.ui.screen).toBe('S4');
    expect(s.ui.batchDraft).toBeUndefined();
    expect(run(s, { type: 'T18' }).ui.batchDraft!.ingredients).toEqual([]);
  });
});

// F18: reusing a past batch (or an example) starts a new draft from it. The copy can be edited
// freely; the batch it came from never changes.
describe('F18 reuse a batch', () => {
  // A fresh batch per test, so one test changing it can't affect another.
  const savedBatch = () =>
    testBatch({
      days: 4,
      mealsPerDay: 2,
      ingredients: [
        { food: 'Penne', state: 'dry', grams: 500 },
        { food: 'Chicken breast', state: 'raw', grams: 1000 },
      ],
    });

  it('copyHomeDraft() returns a draft with the same name, days, meals and ingredients', () => {
    const saved = savedBatch();
    expect(copyHomeDraft(saved)).toEqual({
      name: 'Chicken penne',
      days: 4,
      mealsPerDay: 2,
      ingredients: saved.ingredients,
    });
  });

  it('copyHomeDraft() copies each ingredient, so editing the draft leaves the batch alone', () => {
    const saved = savedBatch();
    const draft = copyHomeDraft(saved);
    draft.ingredients[0].grams = 1;
    draft.ingredients.pop();
    expect(saved.ingredients).toEqual([
      { food: 'Penne', state: 'dry', grams: 500 },
      { food: 'Chicken breast', state: 'raw', grams: 1000 },
    ]);
  });

  it('T20: tapping a recent batch opens New Batch filled from it', () => {
    const saved = savedBatch();
    const s = run(initialState(dataWith(saved), 'S4'), {
      type: 'T20',
      draft: copyHomeDraft(saved),
    });
    expect(s.ui.screen).toBe('S5');
    expect(s.ui.batchDraft).toMatchObject({ name: 'Chicken penne', days: 4, mealsPerDay: 2 });
    expect(s.ui.batchDraft!.ingredients).toHaveLength(2);
  });

  it('T20: renaming and removing from the copy does not change the saved batch', () => {
    const saved = savedBatch();
    const s = run(
      initialState(dataWith(saved), 'S4'),
      { type: 'T20', draft: copyHomeDraft(saved) },
      { type: 'T26', patch: { name: 'Penne, take two' } },
      { type: 'T28', index: 0 },
    );
    expect(s.ui.batchDraft!.name).toBe('Penne, take two');
    expect(s.data.batches[0]).toEqual(saved);
  });
});

describe('S6 Add Ingredients', () => {
  it('F30 / T33: Add puts each food in the batch right away and S6 stays open', () => {
    const s = picking();
    expect(s.ui.screen).toBe('S6');
    expect(s.ui.batchDraft!.ingredients).toEqual([
      { food: 'Penne', state: 'dry', grams: 500 },
      { food: 'Chicken breast', state: 'raw', grams: 1000 },
    ]);
  });

  it('F31: the raw / cooked / dry choice is the state that gets added', () => {
    const s = run(adding(), { type: 'T33', food: 'Penne', state: 'cooked', grams: 500 });
    expect(s.ui.batchDraft!.ingredients[0]).toEqual({
      food: 'Penne',
      state: 'cooked',
      grams: 500,
    });
  });

  it('F32: Add with no grams keeps the screen open with an error and adds nothing', () => {
    const s = run(adding(), { type: 'T33', food: 'Broccoli', state: 'raw', grams: NaN });
    expect(s.ui.screen).toBe('S6');
    expect(s.ui.errors.grams).toBe('Enter a weight in grams first.');
    expect(s.ui.batchDraft!.ingredients).toEqual([]);
  });

  it('T75: changing a food already in the tray sets its grams instead of adding to them', () => {
    const s = run(picking(), { type: 'T75', food: 'Penne', state: 'dry', grams: 300 });
    expect(s.ui.screen).toBe('S6');
    expect(s.ui.batchDraft!.ingredients.find((i) => i.food === 'Penne')!.grams).toBe(300);
    expect(s.ui.batchDraft!.ingredients).toHaveLength(2);
  });

  it('T75: 0 g keeps the old amount and shows the error', () => {
    const s = run(picking(), { type: 'T75', food: 'Penne', state: 'dry', grams: 0 });
    expect(s.ui.batchDraft!.ingredients.find((i) => i.food === 'Penne')!.grams).toBe(500);
    expect(s.ui.errors.grams).toBe('Enter a weight in grams first.');
  });

  it('T63: ✕ on a tray chip takes that ingredient out', () => {
    const s = run(picking(), { type: 'T63', index: 0 });
    expect(s.ui.screen).toBe('S6');
    expect(s.ui.batchDraft!.ingredients.map((i) => i.food)).toEqual(['Chicken breast']);
  });

  it('T67: Undo after ✕ on a tray chip puts that ingredient back where it was', () => {
    const before = picking().ui.batchDraft!.ingredients;
    const s = run(picking(), { type: 'T63', index: 0 }, { type: 'T67' });
    expect(s.ui.batchDraft!.ingredients).toEqual(before);
  });

  it('T35: Done reopens New Batch with everything that was added', () => {
    const s = run(picking(), { type: 'T35' });
    expect(s.ui.screen).toBe('S5');
    expect(s.ui.batchDraft!.ingredients).toHaveLength(2);
  });

  it('F33: a label food is saved for search and added to the batch', () => {
    const label = {
      name: 'Basmati rice',
      servingGrams: 400,
      kcal: 840,
      protein: 0,
      carbs: 100,
      fat: 2,
      grams: 400,
    };
    const s = run(adding(), { type: 'T36', label });
    expect(s.data.customFoods.map((f) => f.name)).toEqual(['Basmati rice']);
    expect(s.ui.batchDraft!.ingredients).toEqual([
      { food: 'Basmati rice', state: 'cooked', grams: 400 },
    ]);
  });

  it('F33: an incomplete label shows an error and saves nothing', () => {
    const label = {
      name: 'Rice',
      servingGrams: 0,
      kcal: 1,
      protein: 0,
      carbs: 0,
      fat: 0,
      grams: 1,
    };
    const s = run(adding(), { type: 'T36', label });
    expect(s.data.customFoods).toEqual([]);
    expect(s.ui.errors.label).toBe('Enter the serving size in grams (more than 0).');
  });

  it('F34: Back reopens New Batch', () => {
    const s = run(adding(), { type: 'T37' });
    expect(s.ui.screen).toBe('S5');
    expect(s.ui.batchDraft!.ingredients).toEqual([]);
  });

  it('D7: adding remembers the amount used for next time', () => {
    expect(picking().data.lastAmounts).toEqual({
      Penne: 500,
      'Chicken breast': 1000,
    });
  });
});

describe('S7 Weigh Batch', () => {
  it('Next opens Weigh Batch with the large pot', () => {
    const s = run(picking(), { type: 'T35' }, { type: 'T29' });
    expect(s.ui.screen).toBe('S7');
    expect(s.ui.batchDraft).toMatchObject({ potIndex: 0 });
  });

  it('F36: Save batch is refused when the reading is below the pot', () => {
    const s = run(
      weighing(),
      { type: 'T38', patch: { scaleReading: 1000 } },
      {
        type: 'T41',
        id: 'new',
        today: TODAY,
      },
    );
    expect(s.ui.screen).toBe('S7');
    expect(s.data.batches).toEqual([]);
    expect(s.ui.errors.save).toBe('The scale reading must be more than the large pot (1,850 g).');
  });

  it('F40: Save batch saves it at 100% and opens its Batch screen', () => {
    const s = run(weighing(), { type: 'T41', id: 'new', today: TODAY });
    expect(s.ui.screen).toBe('S8');
    expect(s.ui.openBatchId).toBe('new');
    expect(s.data.batches[0]).toMatchObject({ name: 'Chicken penne', cookedWeight: 2150 });
    expect(left(s)).toBe(2150);
    expect(s.ui.batchDraft).toBeUndefined();
  });

  it('F40: Done on the new batch goes Home, not back to the finished draft', () => {
    const s = run(weighing(), { type: 'T41', id: 'new', today: TODAY }, { type: 'T49' });
    expect(s.ui.screen).toBe('S4');
  });

  it('F41: Back reopens New Batch with the draft unchanged', () => {
    const s = run(weighing(), { type: 'T42' });
    expect(s.ui.screen).toBe('S5');
    expect(s.ui.batchDraft!.ingredients).toHaveLength(2);
    expect(s.ui.batchDraft!.scaleReading).toBe(4000);
  });
});

describe('S8 Batch', () => {
  it('F42: switching tabs changes the logging method and clears old errors', () => {
    const s = run(
      onBatch(),
      { type: 'T44', method: 'weight', grams: 0, now: NOW },
      { type: 'T43', tab: 'weighRest' },
    );
    expect(s.ui.logTab).toBe('weighRest');
    expect(s.ui.errors).toEqual({});
  });

  it('D4: a container stores its name and weights; capacity is full minus empty', () => {
    const glass = { name: 'Glass', emptyWeight: 350, fullWeight: 750 };
    expect(capacity(glass)).toBe(400);
    const s = run(onBatch(), { type: 'T47', container: glass });
    expect(s.data.containers).toEqual([glass]);
  });

  it('F44: logging a saved container records its capacity', () => {
    const s = run(
      onBatch(),
      { type: 'T47', container: { name: 'Glass', emptyWeight: 350, fullWeight: 750 } },
      { type: 'T44', method: 'container', containerName: 'Glass', now: NOW },
    );
    expect(s.data.log[0]).toMatchObject({ grams: 400, method: 'container' });
    expect(left(s)).toBe(1800);
  });

  it('F45: weighing what is left logs the difference', () => {
    const s = run(onBatch(), { type: 'T44', method: 'weighRest', leftNow: 1850, now: NOW });
    expect(s.data.log[0]).toMatchObject({ grams: 350, method: 'weighRest' });
  });

  it('F46: a container bigger than what is left logs nothing', () => {
    const s = run(
      initialState(dataWith(testBatch({ cookedWeight: 300 })), 'S4'),
      { type: 'T19', batchId: 'b1' },
      { type: 'T47', container: { name: 'Glass', emptyWeight: 350, fullWeight: 750 } },
      { type: 'T44', method: 'container', containerName: 'Glass', now: NOW },
    );
    expect(s.data.log).toEqual([]);
    expect(s.ui.errors.portion).toBe('Only 300 g is left in this batch.');
  });

  it('F47: the Undo card goes away after leaving the Batch screen', () => {
    const s = run(onBatch(), { type: 'T44', method: 'weight', grams: 410, now: NOW });
    expect(s.ui.lastLoggedId).not.toBeNull();
    const back = run(s, { type: 'T49' }, { type: 'T19', batchId: 'b1' });
    expect(back.ui.lastLoggedId).toBeNull();
    expect(appReducer(back, { type: 'T46' })).toBe(back); // nothing to undo
  });

  it('F48: a saved container is added, selected, and confirmed', () => {
    const s = run(onBatch(), {
      type: 'T47',
      container: { name: ' Glass ', emptyWeight: 350, fullWeight: 750 },
    });
    expect(s.data.containers).toEqual([{ name: 'Glass', emptyWeight: 350, fullWeight: 750 }]);
    expect(s.ui).toMatchObject({ logTab: 'container', selectedContainer: 'Glass' });
    expect(s.ui.notice).toBe('Saved Glass. It holds 400 g.');
  });

  it('F48: a container with decimal weights is confirmed in whole grams', () => {
    const s = run(onBatch(), {
      type: 'T47',
      container: { name: 'Box', emptyWeight: 350.4, fullWeight: 550.6 },
    });
    expect(s.ui.notice).toBe('Saved Box. It holds 200 g.'); // not 200.20000000000002 g
  });

  it('F48: an invalid container saves nothing and shows why', () => {
    const s = run(onBatch(), {
      type: 'T47',
      container: { name: 'Glass', emptyWeight: 750, fullWeight: 350 },
    });
    expect(s.data.containers).toEqual([]);
    expect(s.ui.errors.container).toBe('The full weight must be more than the empty weight.');
  });

  it('F49: closing marks it closed and opens Closed Batch', () => {
    const s = run(onBatch(), { type: 'T48', today: TODAY });
    expect(s.ui.screen).toBe('S9');
    expect(s.data.batches[0]).toMatchObject({ closed: true, closedDate: TODAY });
  });

  it('F49: a closed batch can’t be logged to', () => {
    const s = run(onBatch(), { type: 'T48', today: TODAY });
    const reopened = { ...s, ui: { ...s.ui, screen: 'S8' as const } };
    const after = appReducer(reopened, { type: 'T44', method: 'weight', grams: 100, now: NOW });
    expect(after.data.log).toEqual([]);
  });
});

describe('S9 Closed Batch', () => {
  it('F51: Done returns to the screen that opened the batch, not the closed Batch screen', () => {
    const fromHome = run(onBatch(), { type: 'T48', today: TODAY }, { type: 'T50' });
    expect(fromHome.ui.screen).toBe('S4');
    const fromSummary = run(
      initialState(dataWith(), 'S10'),
      { type: 'T51', batchId: 'b1' },
      { type: 'T48', today: TODAY },
      { type: 'T50' },
    );
    expect(fromSummary.ui.screen).toBe('S10');
  });
});
