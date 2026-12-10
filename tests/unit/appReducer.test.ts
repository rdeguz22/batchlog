import { describe, expect, it } from 'vitest';
import { gramsLeft } from '../../src/model/nutrition';
import { appReducer, initialState, type Action, type AppState } from '../../src/state/appReducer';
import { dataWith } from './fixtures';

const GOAL = { calories: 2600, protein: 195, carbs: 293, fat: 72 };
const withGoal = () => ({ ...dataWith(), goal: GOAL });

const NOW = new Date(2026, 10, 19, 12, 0).toISOString();
const run = (state: AppState, ...actions: Action[]) => actions.reduce(appReducer, state);
const batchState = () => run(initialState(dataWith(), 'S10'), { type: 'T51', batchId: 'b1' });
const left = (s: AppState) => gramsLeft(s.data.batches[0], s.data.log);

describe('navigation', () => {
  it('refuses a transition that is not an arrow out of the current screen', () => {
    const s = initialState(dataWith(), 'S4');
    expect(appReducer(s, { type: 'T48' })).toBe(s);
  });

  it('new batch flow: S4 -> S5 -> S6 -> S5 -> S7', () => {
    const s = run(
      initialState(dataWith(), 'S4'),
      { type: 'T18' },
      { type: 'T26', patch: { name: 'Penne bake' } },
      { type: 'T27' },
      { type: 'T33', food: 'Penne', selected: true, grams: 500 },
      { type: 'T35' },
      { type: 'T29', today: '2026-11-13' },
    );
    expect(s.ui.screen).toBe('S7');
  });

  it('F51: Done on a batch returns to the screen that opened it', () => {
    expect(run(batchState(), { type: 'T49' }).ui.screen).toBe('S10');
  });

  it('F13: finishing setup goes Home; saving an edited goal returns to its opener', () => {
    const setup = run(
      initialState(dataWith(), 'S2'),
      { type: 'T7' },
      { type: 'T9', preset: 'Maintain' },
      { type: 'T13' },
    );
    expect(setup.ui.screen).toBe('S4');
    const edit = run(initialState(withGoal(), 'S10'), { type: 'T53' }, { type: 'T13' });
    expect(edit.ui.screen).toBe('S10');
  });

  it('F14: Got it returns to the screen that opened the Macros Explainer', () => {
    expect(run(initialState(dataWith(), 'S4'), { type: 'T25' }, { type: 'T16' }).ui.screen).toBe(
      'S4',
    );
  });
});

describe('logging a portion (T44–T46)', () => {
  it('F43: logs 410 g and leaves 1,790 g', () => {
    const s = run(batchState(), { type: 'T44', grams: 410, method: 'weight', now: NOW });
    expect(s.data.log).toHaveLength(1);
    expect(left(s)).toBe(1790);
    expect(s.ui.lastLoggedId).toBe(s.data.log[0].id);
  });

  it('F46 / T45: an invalid portion logs nothing and shows the error', () => {
    const s = run(batchState(), { type: 'T44', grams: 5000, method: 'weight', now: NOW });
    expect(s.data.log).toHaveLength(0);
    expect(s.ui.errors.portion).toBe('Only 2,200 g is left in this batch.');
  });

  it('F47: Undo restores grams left exactly', () => {
    const s = run(
      batchState(),
      { type: 'T44', grams: 410, method: 'weight', now: NOW },
      { type: 'T46' },
    );
    expect(s.data.log).toHaveLength(0);
    expect(left(s)).toBe(2200);
  });
});

describe('first-launch setup (S2, S3)', () => {
  const setup = () => initialState(dataWith(), 'S2');

  it('F6: Save & next stores the profile, blanks included, and opens Daily Goal', () => {
    const s = run(setup(), { type: 'T6', profile: { height: 70, age: undefined } });
    expect(s.data.profile).toEqual({ height: 70, age: undefined });
    expect(s.ui.screen).toBe('S3');
  });

  it('F7: Skip opens Daily Goal and saves nothing', () => {
    const s = run(setup(), { type: 'T7' });
    expect(s.data.profile).toEqual({});
    expect(s.ui.screen).toBe('S3');
  });

  it('F10: entering calories fills the macros', () => {
    const s = run(setup(), { type: 'T7' }, { type: 'T10', value: '2800' });
    expect(s.ui.goalDraft).toMatchObject({ protein: '210', carbs: '315', fat: '78' });
  });

  it('F8 / F14: the draft survives Back to About You and a trip to the explainer', () => {
    const s = run(
      setup(),
      { type: 'T7' },
      { type: 'T10', value: '2800' },
      { type: 'T15' },
      { type: 'T16' },
      { type: 'T14' },
      { type: 'T7' },
    );
    expect(s.ui.screen).toBe('S3');
    expect(s.ui.goalDraft?.calories).toBe('2800');
  });

  it('F12 / T12: a goal under 1,000 kcal is not saved and the screen stays', () => {
    const s = run(setup(), { type: 'T7' }, { type: 'T10', value: '900' }, { type: 'T13' });
    expect(s.data.goal).toBeNull();
    expect(s.ui.screen).toBe('S3');
    expect(s.ui.errors.calories).toMatch(/1,000 and 6,000/);
  });

  it('F12: a blank macro is rejected rather than saved as 0', () => {
    const s = run(
      setup(),
      { type: 'T7' },
      { type: 'T10', value: '2800' },
      { type: 'T11', field: 'fat', value: '' },
      { type: 'T13' },
    );
    expect(s.data.goal).toBeNull();
    expect(s.ui.errors.fat).toBeDefined();
  });

  it('Back while editing a saved goal discards the changes', () => {
    const s = run(
      initialState(withGoal(), 'S4'),
      { type: 'T21' },
      { type: 'T10', value: '3500' },
      { type: 'T14b' },
    );
    expect(s.ui.screen).toBe('S4');
    expect(s.data.goal).toEqual(GOAL);
    expect(s.ui.goalDraft).toBeNull();
  });
});

describe('Reset all data (T64, replaces Log out)', () => {
  it('erases everything and opens About You', () => {
    const s = run(initialState(withGoal(), 'S4'), { type: 'T64' });
    expect(s.data.goal).toBeNull();
    expect(s.data.batches).toEqual([]);
    expect(s.ui.screen).toBe('S2');
  });
});
