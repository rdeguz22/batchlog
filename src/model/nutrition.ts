// Batch math (F23, F35, F43–F50). Grams are integers; calories and macros are kept at
// full precision and rounded only for display, so totals and Undo stay exact.
import { FOODS, foodValues } from './foodRepository';
import type { Batch, Food, Ingredient, LogEntry, LogMethodId, Per100g } from './types';
import { validatePortion, type ValidationResult } from './validate';

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// F23: planText(5, 1, 2640) -> '5 meals, about 528 kcal each'
// With no ingredients yet there are no calories to split, so only the meal count shows.
export function planText(days: number, mealsPerDay: number, totalKcal: number): string {
  const meals = days * mealsPerDay;
  if (totalKcal <= 0) return `${meals} meal${meals === 1 ? '' : 's'}`;
  return `${meals} meal${meals === 1 ? '' : 's'}, about ${fmt(totalKcal / meals)} kcal each`;
}

// F35: cookedWeight(4000, 1850) -> 2150. Rounded, so every gram count in a batch is a whole number.
export function cookedWeight(scaleReading: number, potWeight: number): number {
  return Math.round(scaleReading - potWeight);
}

// F35: perMeal(2150, 5) -> 430
export function perMeal(cookedGrams: number, meals: number): number {
  return Math.round(cookedGrams / meals);
}

// Grams left is always derived from the log, never stored, so Undo is exact (F47).
export function gramsLeft(batch: Batch, log: LogEntry[]): number {
  const logged = log.filter((e) => e.batchId === batch.id).reduce((sum, e) => sum + e.grams, 0);
  return batch.cookedWeight - logged;
}

export function portionValues(batch: Batch, grams: number): Per100g {
  const share = grams / batch.cookedWeight;
  return {
    kcal: batch.totals.kcal * share,
    protein: batch.totals.protein * share,
    carbs: batch.totals.carbs * share,
    fat: batch.totals.fat * share,
  };
}

// F43, F46: build a log entry, or return why it can't be logged.
export function logPortion(
  batch: Batch,
  log: LogEntry[],
  grams: number,
  method: LogMethodId,
  now: Date,
): { ok: true; entry: LogEntry } | Extract<ValidationResult, { ok: false }> {
  grams = Math.round(grams); // whole grams, like ingredients, so what's logged is what's shown
  const check = validatePortion(grams, gramsLeft(batch, log));
  if (!check.ok) return check;
  const v = portionValues(batch, grams);
  return {
    ok: true,
    entry: {
      id: `${batch.id}-${now.getTime()}`,
      batchId: batch.id,
      foodName: null,
      grams,
      calories: v.kcal,
      protein: v.protein,
      carbs: v.carbs,
      fat: v.fat,
      method,
      timestamp: now.toISOString(),
    },
  };
}

// The next portion the app suggests on By weight: what's left split over the meals left.
// It updates as you eat, so a big portion early makes the later ones smaller. Once more
// portions are logged than were planned, the rest of the batch is the suggestion.
// suggestedPortion(2150 g batch, 5 meals, 1 portion of 450 g logged) -> { grams: 425, mealsLeft: 4 }
export function suggestedPortion(
  batch: Batch,
  log: LogEntry[],
): { grams: number; mealsLeft: number } | null {
  const left = gramsLeft(batch, log);
  const portions = log.filter((e) => e.batchId === batch.id).length;
  const mealsLeft = Math.max(1, batch.days * batch.mealsPerDay - portions);
  const grams = Math.round(left / mealsLeft);
  return grams > 0 ? { grams, mealsLeft } : null; // never suggest "Use 0 g", which can't be logged
}

// Everything (or all but crumbs, 1% or less) is logged: the Batch screen offers to close it.
export function allLogged(batch: Batch, log: LogEntry[]): boolean {
  return gramsLeft(batch, log) <= batch.cookedWeight * 0.01;
}

// F49: the Close batch card shows at 10% or less left.
export function showCloseCard(batch: Batch, log: LogEntry[]): boolean {
  return gramsLeft(batch, log) / batch.cookedWeight <= 0.1;
}

// F50: the message on Closed Batch.
export function closeMessage(cooked: number, logged: number, gramsPerMeal: number): string {
  const unlogged = cooked - logged;
  if (unlogged / cooked <= 0.05) return 'close match';
  const portions = Math.max(1, Math.round(unlogged / gramsPerMeal));
  return `about ${portions} portion${portions === 1 ? '' : 's'} never got logged`;
}

const ZERO: Per100g = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

// One ingredient's calories and macros for the grams used, or null if the food is unknown.
export function ingredientValues(item: Ingredient, foods: Food[] = FOODS): Per100g | null {
  const v = foodValues(item.food, item.state, foods);
  if (!v) return null;
  const k = item.grams / 100;
  return { kcal: v.kcal * k, protein: v.protein * k, carbs: v.carbs * k, fat: v.fat * k };
}

// F25: the estimated total for a list of ingredients.
export function batchTotals(ingredients: Ingredient[], foods: Food[] = FOODS): Per100g {
  return ingredients.reduce<Per100g>((sum, item) => {
    const v = ingredientValues(item, foods) ?? ZERO;
    return {
      kcal: sum.kcal + v.kcal,
      protein: sum.protein + v.protein,
      carbs: sum.carbs + v.carbs,
      fat: sum.fat + v.fat,
    };
  }, ZERO);
}

// 0–100, for gauges (I8).
export function percentLeft(batch: Batch, log: LogEntry[]): number {
  return Math.max(0, Math.min(100, (gramsLeft(batch, log) / batch.cookedWeight) * 100));
}

// F49: closing marks the batch closed with today's date. The log is untouched.
export function closeBatch(batch: Batch, today: string): Batch {
  return { ...batch, closed: true, closedDate: today };
}

export interface ClosedSummary {
  cooked: number;
  logged: number;
  unlogged: number;
  percentLogged: number; // whole numbers, for display
  percentUnlogged: number;
  closeMatch: boolean;
  message: string; // F50
}

// F50: what Closed Batch shows.
export function closedSummary(batch: Batch, log: LogEntry[]): ClosedSummary {
  const cooked = batch.cookedWeight;
  const logged = cooked - gramsLeft(batch, log);
  const unlogged = Math.max(0, cooked - logged);
  const message = closeMessage(cooked, logged, perMeal(cooked, batch.days * batch.mealsPerDay));
  return {
    cooked,
    logged,
    unlogged,
    percentLogged: Math.min(100, Math.round((logged / cooked) * 100)),
    percentUnlogged: Math.round((unlogged / cooked) * 100),
    closeMatch: message === 'close match',
    message,
  };
}
