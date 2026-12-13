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

export function load(store: Storage | undefined = globalThis.localStorage): AppData {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return emptyData();
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) return emptyData();
    // Version 1 is the only schema so far; a later version would migrate here by schemaVersion.
    // Keep each saved field only if it has the right shape, so one bad field (an old version,
    // a hand edit) falls back to its default instead of crashing the first screen.
    const base = emptyData();
    return {
      schemaVersion: SCHEMA_VERSION,
      profile: isObject(parsed.profile) ? parsed.profile : base.profile,
      // A goal is what marks setup as done, so a broken one restarts setup instead of
      // showing NaN on Home.
      goal:
        isObject(parsed.goal) && typeof parsed.goal.calories === 'number'
          ? (parsed.goal as unknown as AppData['goal'])
          : null,
      batches: Array.isArray(parsed.batches) ? parsed.batches : base.batches,
      log: Array.isArray(parsed.log) ? parsed.log : base.log,
      containers: Array.isArray(parsed.containers) ? parsed.containers : base.containers,
      customFoods: Array.isArray(parsed.customFoods) ? parsed.customFoods : base.customFoods,
      lastAmounts: isObject(parsed.lastAmounts)
        ? (parsed.lastAmounts as AppData['lastAmounts'])
        : base.lastAmounts,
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
