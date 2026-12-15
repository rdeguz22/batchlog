// Building a new batch across New Batch (S5), Add Ingredients (S6), and Weigh & Schedule (S7).
// Pure functions on the draft; the reducer calls them and the screens only read the results.
import { FOODS, POTS } from './foodRepository';
import type { HomeBatchDraft } from './HomeData';
import { batchTotals, cookedWeight } from './nutrition';
import { fromDateKey, mealDates } from './schedule';
import type { Batch, Food, Ingredient } from './types';
import { validateWeigh, type ValidationResult } from './validate';

// The S5 fields come from Home (T18, T20); S7 adds the weigh and schedule fields (T29).
export interface BatchDraft extends HomeBatchDraft {
  scaleReading?: number; // NaN while the field is blank
  potIndex?: number; // index into POTS, or OTHER_POT
  customPot?: number; // container weight when potIndex is OTHER_POT
  startDate?: string; // local date key
}

export const OTHER_POT = -1;
export const DAYS_RANGE = { min: 1, max: 14 };
export const MEALS_RANGE = { min: 1, max: 6 };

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

// Undo for ✕ (T66, T67): the inverse of removing an ingredient is putting it back where it was.
export function restoreIngredient(draft: BatchDraft, item: Ingredient, index: number): BatchDraft {
  const ingredients = [...draft.ingredients];
  ingredients.splice(Math.min(index, ingredients.length), 0, item);
  return { ...draft, ingredients };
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

// T33: Add puts one food in the batch right away. Grams must be above 0. The same food in
// the same state is merged into one row instead of listed twice.
export function addIngredient(
  draft: BatchDraft,
  item: Ingredient,
): { ok: true; draft: BatchDraft; added: Ingredient } | Extract<ValidationResult, { ok: false }> {
  if (!Number.isFinite(item.grams) || Math.round(item.grams) <= 0) {
    return { ok: false, field: 'grams', message: 'Enter a weight in grams first.' };
  }
  const added = { ...item, grams: Math.round(item.grams) };
  const ingredients = [...draft.ingredients];
  const i = ingredients.findIndex((x) => x.food === added.food && x.state === added.state);
  if (i >= 0) ingredients[i] = { ...ingredients[i], grams: ingredients[i].grams + added.grams };
  else ingredients.push(added);
  return { ok: true, draft: { ...draft, ingredients }, added };
}

// T75: set the grams of a food already in the batch, replacing the old amount (Add would add
// to it). Removing it is ✕ (T63), so 0 g is refused like any other missing weight.
export function setIngredientGrams(
  draft: BatchDraft,
  item: Ingredient,
): { ok: true; draft: BatchDraft; added: Ingredient } | Extract<ValidationResult, { ok: false }> {
  if (!Number.isFinite(item.grams) || Math.round(item.grams) <= 0) {
    return { ok: false, field: 'grams', message: 'Enter a weight in grams first.' };
  }
  const added = { ...item, grams: Math.round(item.grams) };
  const ingredients = draft.ingredients.map((x) =>
    x.food === added.food && x.state === added.state ? { ...x, grams: added.grams } : x,
  );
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

// T29: Weigh & Schedule opens with the large pot and today as the start date.
export function withWeighDefaults(draft: BatchDraft, today: string): BatchDraft {
  return {
    ...draft,
    scaleReading: draft.scaleReading ?? NaN,
    potIndex: draft.potIndex ?? 0,
    customPot: draft.customPot ?? NaN,
    startDate: draft.startDate ?? today,
  };
}

// T38 / T39
export function updateWeigh(
  draft: BatchDraft,
  patch: Partial<Pick<BatchDraft, 'scaleReading' | 'potIndex' | 'customPot' | 'startDate'>>,
): BatchDraft {
  return { ...draft, ...patch };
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

// F37: the days the user will eat from it, one a day from the start date.
export function draftMealDates(draft: BatchDraft): Date[] {
  if (!draft.startDate) return [];
  return mealDates(fromDateKey(draft.startDate), draft.days);
}

// F36: why Save batch is greyed out, or '' when it can be used.
export function saveReason(draft: BatchDraft): string {
  const reading = draft.scaleReading ?? NaN;
  const pot = draftPotWeight(draft);
  if (!Number.isFinite(reading) || reading <= 0) return 'Enter the scale reading to save.';
  if (!Number.isFinite(pot) || pot < 0) return 'Enter the container weight (0 g or more).';
  const weigh = validateWeigh(reading, pot);
  if (!weigh.ok) return weigh.message;
  if (!draft.startDate) return 'Pick a start date.';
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
    createdDate: today,
    closed: false,
    closedDate: null,
  };
}
