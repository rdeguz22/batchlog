// Building a new batch across New Batch (S5), Add Ingredients (S6), and Weigh & Schedule (S7).
// Pure functions on the draft; the reducer calls them and the screens only read the results.
import { defaultState, FOODS, POTS } from './foodRepository';
import type { HomeBatchDraft } from './HomeData';
import { batchTotals, cookedWeight } from './nutrition';
import { fromDateKey, mealDates } from './schedule';
import type { Batch, Food, FoodState, Ingredient } from './types';
import { validateSchedule, validateWeigh, type ValidationResult } from './validate';

// The S5 fields come from Home (T18, T20); S7 adds the weigh and schedule fields (T29).
export interface BatchDraft extends HomeBatchDraft {
  scaleReading?: number; // NaN while the field is blank
  potIndex?: number; // index into POTS, or OTHER_POT
  customPot?: number; // container weight when potIndex is OTHER_POT
  startDate?: string; // local date key
  mealDays?: number[]; // 0 = Sunday ... 6 = Saturday
}

export const OTHER_POT = -1;
export const DAYS_RANGE = { min: 1, max: 14 };
export const MEALS_RANGE = { min: 1, max: 6 };
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const clamp = (n: number, r: { min: number; max: number }) =>
  Math.min(r.max, Math.max(r.min, Math.round(n)));

export function emptyDraft(): BatchDraft {
  return { name: '', days: 5, mealsPerDay: 1, ingredients: [] };
}

// ---------- S5 New Batch ----------

// T26: name, days, and meals per day. The pickers can't go outside their ranges (F16, F23).
export function updateBasics(
  draft: BatchDraft,
  patch: Partial<Pick<BatchDraft, 'name' | 'days' | 'mealsPerDay'>>,
): BatchDraft {
  return {
    ...draft,
    ...(patch.name !== undefined && { name: patch.name }),
    ...(patch.days !== undefined && { days: clamp(patch.days, DAYS_RANGE) }),
    ...(patch.mealsPerDay !== undefined && { mealsPerDay: clamp(patch.mealsPerDay, MEALS_RANGE) }),
  };
}

// F25 / T28
export function removeIngredient(draft: BatchDraft, index: number): BatchDraft {
  return { ...draft, ingredients: draft.ingredients.filter((_, i) => i !== index) };
}

// F26: why Next is greyed out, or '' when it can be used.
export function nextReason(draft: BatchDraft): string {
  const named = draft.name.trim().length > 0;
  const hasFood = draft.ingredients.length > 0;
  if (!named && !hasFood) return 'Add a name and at least one ingredient to continue.';
  if (!named) return 'Add a name to continue.';
  if (!hasFood) return 'Add at least one ingredient to continue.';
  return '';
}

// ---------- S6 Add Ingredients ----------

// Unconfirmed choices on Add Ingredients. Lives in UI state, so Back discards it (F34).
export interface PickerItem {
  state: FoodState;
  selected: boolean;
  grams: number; // NaN while the grams field is blank
}
export type Picker = Record<string, PickerItem>;

// T33 / T34: check or uncheck a food, type its grams, or switch raw / cooked / dry.
export function pickFood(picker: Picker, food: Food, change: Partial<PickerItem>): Picker {
  const current = picker[food.name] ?? { state: defaultState(food), selected: false, grams: NaN };
  return { ...picker, [food.name]: { ...current, ...change } };
}

export const selectedCount = (picker: Picker) =>
  Object.values(picker).filter((p) => p.selected).length;

// F32: every checked food needs grams above 0, or nothing is added and the error names it.
export function addSelected(
  draft: BatchDraft,
  picker: Picker,
): { ok: true; draft: BatchDraft; added: Ingredient[] } | Extract<ValidationResult, { ok: false }> {
  const chosen = Object.entries(picker).filter(([, p]) => p.selected);
  if (chosen.length === 0) {
    return { ok: false, field: 'picker', message: 'Select at least one food to add.' };
  }
  const missing = chosen.find(([, p]) => !Number.isFinite(p.grams) || p.grams <= 0);
  if (missing) {
    return {
      ok: false,
      field: 'picker',
      message: `Enter how many grams of ${missing[0]} you used.`,
    };
  }
  const added = chosen.map(([food, p]) => ({ food, state: p.state, grams: Math.round(p.grams) }));
  // The same food in the same state is merged into one row instead of listed twice.
  const ingredients = [...draft.ingredients];
  for (const item of added) {
    const i = ingredients.findIndex((x) => x.food === item.food && x.state === item.state);
    if (i >= 0) ingredients[i] = { ...ingredients[i], grams: ingredients[i].grams + item.grams };
    else ingredients.push(item);
  }
  return { ok: true, draft: { ...draft, ingredients }, added };
}

// D7: remember the last amount used for each food.
export function rememberAmounts(
  last: Record<string, number>,
  added: Ingredient[],
): Record<string, number> {
  const next = { ...last };
  for (const item of added) next[item.food] = item.grams;
  return next;
}

// ---------- S7 Weigh & Schedule ----------

// T29: Weigh & Schedule opens with the large pot, today, and every day selected.
export function withWeighDefaults(draft: BatchDraft, today: string): BatchDraft {
  return {
    ...draft,
    scaleReading: draft.scaleReading ?? NaN,
    potIndex: draft.potIndex ?? 0,
    customPot: draft.customPot ?? NaN,
    startDate: draft.startDate ?? today,
    mealDays: draft.mealDays ?? ALL_DAYS,
  };
}

// T38 / T39
export function updateWeigh(
  draft: BatchDraft,
  patch: Partial<Pick<BatchDraft, 'scaleReading' | 'potIndex' | 'customPot' | 'startDate'>>,
): BatchDraft {
  return { ...draft, ...patch };
}

// T39: turn one weekday on or off.
export function toggleMealDay(draft: BatchDraft, day: number): BatchDraft {
  const days = draft.mealDays ?? ALL_DAYS;
  const mealDays = days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort();
  return { ...draft, mealDays };
}

export function draftPotWeight(draft: BatchDraft): number {
  const index = draft.potIndex ?? 0;
  if (index === OTHER_POT) return draft.customPot ?? NaN;
  return POTS[index]?.grams ?? 0;
}

export function draftPotName(draft: BatchDraft): string {
  const index = draft.potIndex ?? 0;
  return index === OTHER_POT ? 'container' : (POTS[index]?.name.toLowerCase() ?? 'pot');
}

// F35: reading minus pot. NaN until there is a reading.
export function draftCookedWeight(draft: BatchDraft): number {
  return cookedWeight(draft.scaleReading ?? NaN, draftPotWeight(draft));
}

// F37: the days the user will eat from it.
export function draftMealDates(draft: BatchDraft): Date[] {
  if (!draft.startDate) return [];
  return mealDates(fromDateKey(draft.startDate), draft.days, draft.mealDays ?? ALL_DAYS);
}

// F36, F38: why Save batch is greyed out, or '' when it can be used.
export function saveReason(draft: BatchDraft): string {
  const reading = draft.scaleReading ?? NaN;
  const pot = draftPotWeight(draft);
  if (!Number.isFinite(reading) || reading <= 0) return 'Enter the scale reading to save.';
  if (!Number.isFinite(pot) || pot < 0) return 'Enter the container weight (0 g or more).';
  const weigh = validateWeigh(reading, pot);
  if (!weigh.ok) return weigh.message;
  if (!draft.startDate) return 'Pick a start date.';
  const schedule = validateSchedule(draft.mealDays ?? ALL_DAYS);
  if (!schedule.ok) return schedule.message;
  return nextReason(draft);
}

// D2 / F40: a saved batch at 100% left. Call only when saveReason(draft) is ''.
export function createBatch(
  draft: BatchDraft,
  id: string,
  today: string,
  foods: Food[] = FOODS,
): Batch {
  return {
    id,
    name: draft.name.trim(),
    ingredients: draft.ingredients.map((i) => ({ ...i })),
    days: draft.days,
    mealsPerDay: draft.mealsPerDay,
    potWeight: draftPotWeight(draft),
    cookedWeight: draftCookedWeight(draft),
    totals: batchTotals(draft.ingredients, foods),
    startDate: draft.startDate ?? today,
    mealDays: [...(draft.mealDays ?? ALL_DAYS)],
    createdDate: today,
    closed: false,
    closedDate: null,
  };
}
