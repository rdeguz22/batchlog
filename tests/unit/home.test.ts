// Home's numbers (S4): today's totals by local date (D6), the demo batches (T62), and the
// phone's Back gesture mapping, which every screen shares (useHashBack).
import { describe, expect, it } from 'vitest';
import { backAction } from '../../src/hooks/useHashBack';
import { HOME_EXAMPLES, makeHomeDemoBatches } from '../../src/model/HomeData';
import { dailyTotals } from '../../src/model/totals';
import { emptyData } from '../../src/model/storage';
import type { LogEntry } from '../../src/model/types';
import { appReducer, initialState, type AppState } from '../../src/state/appReducer';
import type { ScreenId } from '../../src/state/transitions';
import { dataWith } from './fixtures';

const TODAY = '2026-11-13';
const at = (y: number, m: number, d: number, h: number, kcal: number, id = `${d}-${h}`) =>
  ({
    id,
    batchId: 'b1',
    foodName: null,
    grams: 100,
    calories: kcal,
    protein: 10,
    carbs: 20,
    fat: 5,
    method: 'weight',
    timestamp: new Date(y, m, d, h, 0).toISOString(),
  }) satisfies LogEntry;

describe('D6 today’s totals', () => {
  it('count only entries from today’s local date', () => {
    const log = [at(2026, 10, 12, 23, 500), at(2026, 10, 13, 8, 300), at(2026, 10, 14, 0, 900)];
    expect(dailyTotals(log, TODAY)).toEqual({
      calories: 300,
      protein: 10,
      carbs: 20,
      fat: 5,
    });
  });

  it('a meal logged at 11 pm local time still counts today (not tomorrow, as UTC would)', () => {
    expect(dailyTotals([at(2026, 10, 13, 23, 450)], TODAY).calories).toBe(450);
  });

  it('a new day starts at 0', () => {
    expect(dailyTotals([at(2026, 10, 13, 12, 450)], '2026-11-14').calories).toBe(0);
  });
});

describe('T62 demo data', () => {
  it('adds one batch per example with nothing logged, starting today', () => {
    const batches = makeHomeDemoBatches(TODAY);
    expect(batches.map((b) => b.name)).toEqual(HOME_EXAMPLES.map((e) => e.name));
    expect(batches.every((b) => !b.closed && b.createdDate === TODAY)).toBe(true);
    expect(batches.every((b) => b.startDate === TODAY)).toBe(true);
  });

  it('Load demo data fills an empty fridge and logs nothing as eaten', () => {
    const s = appReducer(initialState(emptyData(), 'S4'), { type: 'T62', today: TODAY });
    expect(s.data.batches).toHaveLength(2);
    expect(s.data.log).toEqual([]);
  });
});

describe('phone Back gesture (useHashBack)', () => {
  const on = (screen: ScreenId, goal = true): AppState => {
    const s = initialState(dataWith(), screen);
    return goal
      ? { ...s, data: { ...s.data, goal: { calories: 2600, protein: 195, carbs: 293, fat: 72 } } }
      : s;
  };

  it('sends the same transition as each screen’s on-screen Back, Done or Got it', () => {
    expect(backAction(on('S6'))).toBe('T37');
    expect(backAction(on('S7'))).toBe('T42');
    expect(backAction(on('S8'))).toBe('T49');
    expect(backAction(on('S9'))).toBe('T50');
    expect(backAction(on('S11'))).toBe('T61');
    expect(backAction(on('S12'))).toBe('T16');
  });

  it('on Daily Goal it goes back a setup step during setup, and to the opener when editing', () => {
    expect(backAction(on('S3', false))).toBe('T14');
    expect(backAction(on('S3', true))).toBe('T14b');
  });

  it('sends nothing on Home, Summary and New Batch (Cancel would lose the draft)', () => {
    for (const screen of ['S4', 'S10', 'S5'] as ScreenId[]) {
      expect(backAction(on(screen))).toBeNull();
    }
  });

  it('on About You it leaves the app during setup, and returns to Daily Goal from your details', () => {
    expect(backAction(on('S2', false))).toBeNull();
    expect(backAction(on('S2', true))).toBe('T74');
  });

  it('every transition it sends is a real arrow out of that screen', () => {
    for (const screen of ['S2', 'S3', 'S6', 'S7', 'S8', 'S9', 'S11', 'S12'] as ScreenId[]) {
      const s = on(screen);
      expect(appReducer(s, { type: backAction(s)! })).not.toBe(s);
    }
  });
});
