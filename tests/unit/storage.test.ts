// D1: saving and loading, including the ways localStorage fails in real browsers (the spec's
// "unreliable localStorage" challenge): corrupt or wrong-shaped JSON, a full quota, and
// storage turned off. A fake Storage stands in for the browser's, so nothing here is shared.
import { describe, expect, it } from 'vitest';
import { emptyData, load, save, SCHEMA_VERSION } from '../../src/model/storage';
import type { AppData } from '../../src/model/types';
import { testBatch } from './fixtures';

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(initial));
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (k) => items.get(k) ?? null,
    key: (i) => [...items.keys()][i] ?? null,
    removeItem: (k) => void items.delete(k),
    setItem: (k, v) => void items.set(k, String(v)),
  };
}

const saved = (): AppData => ({
  ...emptyData(),
  goal: { calories: 2600, protein: 195, carbs: 293, fat: 72 },
  batches: [testBatch()],
  containers: [{ name: 'Glass box', emptyWeight: 350, fullWeight: 750 }],
});

describe('D1 save and restore', () => {
  it('everything saved comes back unchanged after a reload', () => {
    const store = fakeStorage();
    expect(save(saved(), store)).toBe(true);
    expect(load(store)).toEqual(saved());
  });

  it('a first launch with nothing saved starts empty, with no goal (so setup runs)', () => {
    expect(load(fakeStorage())).toEqual(emptyData());
    expect(load(fakeStorage()).goal).toBeNull();
  });

  it('data from an older save gets the current schema version and any new fields', () => {
    const old = JSON.stringify({ schemaVersion: 0, goal: saved().goal, batches: [] });
    const data = load(fakeStorage({ batchlog: old }));
    expect(data.schemaVersion).toBe(SCHEMA_VERSION);
    expect(data.lastAmounts).toEqual({});
    expect(data.goal).toEqual(saved().goal);
  });
});

describe('D1 when localStorage misbehaves', () => {
  it('JSON that won’t parse starts fresh instead of crashing', () => {
    expect(load(fakeStorage({ batchlog: '{not json' }))).toEqual(emptyData());
  });

  it('JSON of the wrong type (a number, a list, null) starts fresh', () => {
    for (const raw of ['42', '[1,2]', 'null']) {
      expect(load(fakeStorage({ batchlog: raw }))).toEqual(emptyData());
    }
  });

  it('one field of the wrong shape falls back to its default; the rest is kept', () => {
    const raw = JSON.stringify({ ...saved(), batches: 'oops', log: { a: 1 } });
    const data = load(fakeStorage({ batchlog: raw }));
    expect(data.batches).toEqual([]);
    expect(data.log).toEqual([]);
    expect(data.containers).toEqual(saved().containers);
  });

  it('a goal without calories is dropped, so setup runs again instead of showing NaN', () => {
    const raw = JSON.stringify({ ...saved(), goal: { protein: 100 } });
    expect(load(fakeStorage({ batchlog: raw })).goal).toBeNull();
  });

  it('a goal with calories but no macros is dropped too, so Summary never shows NaN g', () => {
    const raw = JSON.stringify({ ...saved(), goal: { calories: 2000, protein: 'a' } });
    expect(load(fakeStorage({ batchlog: raw })).goal).toBeNull();
  });

  it('a list item missing fields is dropped and the rest are kept, so no screen crashes', () => {
    const raw = JSON.stringify({
      ...saved(),
      batches: [{ id: 'x' }, testBatch()],
      containers: [{ name: 'Box' }, ...saved().containers],
      customFoods: [{ name: 5 }, { name: 'Pesto', states: {} }],
      log: [{ id: 'e1', grams: 'lots' }],
    });
    const data = load(fakeStorage({ batchlog: raw }));
    expect(data.batches).toEqual([testBatch()]);
    expect(data.containers).toEqual(saved().containers);
    expect(data.customFoods).toEqual([]);
    expect(data.log).toEqual([]);
  });

  it('a detail of the wrong type is dropped, so the presets never show NaN kcal', () => {
    const profile = { height: 'tall', weight: 170, age: -3, sex: 'Male' };
    const raw = JSON.stringify({ ...saved(), profile });
    expect(load(fakeStorage({ batchlog: raw })).profile).toEqual({ weight: 170, sex: 'Male' });
  });

  it('a batch with no cooked weight is dropped, since grams left divide by it', () => {
    const raw = JSON.stringify({ ...saved(), batches: [{ ...testBatch(), cookedWeight: 0 }] });
    expect(load(fakeStorage({ batchlog: raw })).batches).toEqual([]);
  });

  it('a remembered amount that is not a number is dropped; the others are kept', () => {
    const raw = JSON.stringify({ ...saved(), lastAmounts: { Penne: 500, Rice: 'lots' } });
    expect(load(fakeStorage({ batchlog: raw })).lastAmounts).toEqual({ Penne: 500 });
  });

  it('a full quota makes save() report failure, so the app can warn the user', () => {
    const full = {
      ...fakeStorage(),
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(save(saved(), full)).toBe(false);
  });

  it('storage turned off (reading throws) starts fresh', () => {
    const off = {
      ...fakeStorage(),
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(load(off)).toEqual(emptyData());
  });
});
