// D1: the only file that touches localStorage. Every read and write is wrapped in try/catch,
// because saved JSON can be corrupt, storage can be full, or the user can turn it off.
import type { AppData } from './types';

const KEY = 'batchlog';
export const SCHEMA_VERSION = 1;

export function emptyData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {},
    goal: null,
    batches: [],
    log: [],
    containers: [],
    customFoods: [],
    lastAmounts: {},
  };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const hasNums = (v: unknown, keys: string[]) => isObject(v) && keys.every((k) => isNum(v[k]));
const MACROS = ['calories', 'protein', 'carbs', 'fat'];
const PER_100G = ['kcal', 'protein', 'carbs', 'fat'];

// One check per saved list item. A screen reads these fields without guarding, so an item
// missing one is dropped instead of crashing the app on load.
const isBatch = (b: unknown) =>
  isObject(b) &&
  isStr(b.id) &&
  isStr(b.name) &&
  Array.isArray(b.ingredients) &&
  ['days', 'mealsPerDay', 'potWeight', 'cookedWeight'].every((k) => isNum(b[k])) &&
  hasNums(b.totals, PER_100G) &&
  isStr(b.startDate) &&
  isStr(b.createdDate) &&
  typeof b.closed === 'boolean' &&
  (b.cookedWeight as number) > 0; // grams left and percentages divide by it
const isEntry = (e: unknown) =>
  isObject(e) &&
  isStr(e.id) &&
  isStr(e.method) &&
  isStr(e.timestamp) &&
  ['grams', 'calories', 'protein', 'carbs', 'fat'].every((k) => isNum(e[k]));
const isContainer = (c: unknown) =>
  isObject(c) && isStr(c.name) && isNum(c.emptyWeight) && isNum(c.fullWeight);
const isFood = (f: unknown) =>
  isObject(f) &&
  isStr(f.name) &&
  isObject(f.states) &&
  Object.keys(f.states).length > 0 &&
  Object.values(f.states).every((v) => hasNums(v, PER_100G));
// Only the details that have the right type are kept, so a bad one can't put NaN in a preset.
const profileOf = (v: unknown): AppData['profile'] => {
  if (!isObject(v)) return {};
  const keep = Object.entries(v).filter(([k, x]) =>
    k === 'sex' ? isStr(x) : ['height', 'weight', 'age'].includes(k) && isNum(x) && x > 0,
  );
  return Object.fromEntries(keep);
};
const listOf = <T>(v: unknown, ok: (item: unknown) => boolean): T[] =>
  Array.isArray(v) ? (v.filter(ok) as T[]) : [];

export function load(store: Storage | undefined = globalThis.localStorage): AppData {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return emptyData();
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) return emptyData();
    // Version 1 is the only schema so far; a later version would migrate here by schemaVersion.
    // Keep each saved field only if it has the right shape, so one bad field (an old version,
    // a hand edit) falls back to its default instead of crashing the first screen.
    return {
      schemaVersion: SCHEMA_VERSION,
      profile: profileOf(parsed.profile),
      // A goal is what marks setup as done, so a broken one restarts setup instead of
      // showing NaN on Home and Summary.
      goal: hasNums(parsed.goal, MACROS) ? (parsed.goal as unknown as AppData['goal']) : null,
      batches: listOf(parsed.batches, isBatch),
      log: listOf(parsed.log, isEntry),
      containers: listOf(parsed.containers, isContainer),
      customFoods: listOf(parsed.customFoods, isFood),
      lastAmounts: isObject(parsed.lastAmounts)
        ? (Object.fromEntries(
            Object.entries(parsed.lastAmounts).filter(([, g]) => isNum(g)),
          ) as AppData['lastAmounts'])
        : {},
    };
  } catch {
    return emptyData();
  }
}

// Returns false when saving failed, so the app can warn that changes won't be kept.
export function save(data: AppData, store: Storage | undefined = globalThis.localStorage): boolean {
  try {
    store?.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
