// Summary (S10, F52, F53, F59): today's totals and portions, the week, and opening batches.
// Dates are fixed local dates rather than "now", so these pass on any day (the mocked clock).
import { describe, expect, it } from 'vitest';
import { emptyData } from '../../src/model/storage';
import { dailyTotals, entriesOn, weekOf, weeklyTotals } from '../../src/model/totals';
import type { LogEntry } from '../../src/model/types';
import { appReducer, initialState, type Action, type AppState } from '../../src/state/appReducer';
import { testBatch } from './fixtures';

// Wednesday, Nov 18, 2026; its week runs Mon Nov 16 to Sun Nov 22.
const WED = '2026-11-18';
const GOAL = { calories: 2600, protein: 195, carbs: 293, fat: 72 };
const run = (state: AppState, ...actions: Action[]) => actions.reduce(appReducer, state);

const entry = (day: number, hour: number, calories: number, id = `${day}-${hour}`): LogEntry => ({
  id,
  batchId: 'b1',
  foodName: null,
  grams: 400,
  calories,
  protein: 30,
  carbs: 40,
  fat: 10,
  method: 'weight',
  timestamp: new Date(2026, 10, day, hour, 0).toISOString(),
});

describe('F52 / D6 today on Summary', () => {
  it('dailyTotals() counts only today, by local date', () => {
    const log = [entry(17, 22, 900), entry(18, 8, 500), entry(18, 13, 700), entry(19, 1, 300)];
    expect(dailyTotals(log, WED)).toEqual({ calories: 1200, protein: 60, carbs: 80, fat: 20 });
  });

  it('today’s portions are listed earliest first, and only today’s', () => {
    const log = [entry(18, 19, 700, 'dinner'), entry(17, 12, 900), entry(18, 8, 500, 'breakfast')];
    expect(entriesOn(log, WED).map((e) => e.id)).toEqual(['breakfast', 'dinner']);
  });

  it('nothing logged today is 0, not an error', () => {
    expect(dailyTotals([], WED).calories).toBe(0);
    expect(entriesOn([], WED)).toEqual([]);
  });
});

describe('F59 weeklyTotals() with a mocked clock', () => {
  it('the week is Monday to Sunday around the given day', () => {
    expect(weekOf(WED)).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
    ]);
  });

  it('a Sunday belongs to the week that started the Monday before', () => {
    expect(weekOf('2026-11-22')[0]).toBe('2026-11-16');
  });

  it('a week can cross into the next month', () => {
    expect(weekOf('2026-12-01')).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
  });

  it('adds up the week against 7 × the daily goal and says what is left', () => {
    const log = [
      entry(16, 12, 2000),
      entry(17, 12, 2500),
      entry(18, 12, 1000),
      entry(15, 12, 9999),
    ];
    const week = weeklyTotals(log, WED, 2600);
    expect(week.eaten).toBe(5500); // Sunday the 15th is last week
    expect(week.target).toBe(18200);
    expect(week.left).toBe(12700);
    expect(week.over).toBe(0);
    expect(week.days.map((d) => d.calories)).toEqual([2000, 2500, 1000, 0, 0, 0, 0]);
  });

  it('going over the week’s goal is reported as over, with nothing left', () => {
    const week = weeklyTotals([entry(18, 12, 20000)], WED, 2600);
    expect(week).toMatchObject({ left: 0, over: 1800 });
  });
});

describe('F53 opening batches from Summary', () => {
  const data = () => ({
    ...emptyData(),
    goal: GOAL,
    batches: [
      testBatch({ id: 'open' }),
      testBatch({ id: 'done', closed: true, closedDate: '2026-11-17' }),
    ],
  });

  it('View summary on an open batch opens its Batch screen (T51)', () => {
    const s = run(initialState(data(), 'S10'), { type: 'T51', batchId: 'open' });
    expect(s.ui).toMatchObject({ screen: 'S8', openBatchId: 'open' });
  });

  it('View summary on a closed batch opens Closed Batch (T52)', () => {
    const s = run(initialState(data(), 'S10'), { type: 'T52', batchId: 'done' });
    expect(s.ui).toMatchObject({ screen: 'S9', openBatchId: 'done' });
  });

  it('F51: Done on either one comes back to Summary', () => {
    const open = run(
      initialState(data(), 'S10'),
      { type: 'T51', batchId: 'open' },
      { type: 'T49' },
    );
    const closed = run(
      initialState(data(), 'S10'),
      { type: 'T52', batchId: 'done' },
      { type: 'T50' },
    );
    expect(open.ui.screen).toBe('S10');
    expect(closed.ui.screen).toBe('S10');
  });

  it('F21: the Home and New batch tabs leave Summary', () => {
    expect(run(initialState(data(), 'S10'), { type: 'T55' }).ui.screen).toBe('S4');
    expect(run(initialState(data(), 'S10'), { type: 'T56' }).ui.screen).toBe('S5');
  });
});
