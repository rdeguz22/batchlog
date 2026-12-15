import { describe, expect, it } from 'vitest';
import { localDateKey, mealDates, plannedEnd } from '../../src/model/schedule';

describe('F37 meal dates', () => {
  it('Fri Nov 13, 5 days runs Fri 13 to Tue 17, one day after another', () => {
    const dates = mealDates(new Date(2026, 10, 13), 5).map(localDateKey);
    expect(dates).toEqual(['2026-11-13', '2026-11-14', '2026-11-15', '2026-11-16', '2026-11-17']);
  });

  it('crosses a month end', () => {
    const dates = mealDates(new Date(2026, 10, 29), 3).map(localDateKey);
    expect(dates).toEqual(['2026-11-29', '2026-11-30', '2026-12-01']);
  });
});

describe('F37 planned end', () => {
  it('a 3-day batch from Monday is planned through Wednesday', () => {
    const end = plannedEnd({ startDate: '2026-12-14', days: 3 });
    expect(end && localDateKey(end)).toBe('2026-12-16');
  });

  it('a 1-day batch ends the day it starts', () => {
    const end = plannedEnd({ startDate: '2026-12-14', days: 1 });
    expect(end && localDateKey(end)).toBe('2026-12-14');
  });

  it('a batch with no start date has no planned end', () => {
    expect(plannedEnd({ days: 3 })).toBeNull();
  });
});

describe('D6 local dates', () => {
  it('a 9 pm entry keeps its local date', () => {
    expect(localDateKey(new Date(2026, 10, 19, 21, 30))).toBe('2026-11-19');
  });
});
