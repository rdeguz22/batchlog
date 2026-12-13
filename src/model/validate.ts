// One validator per form. Each returns { ok: true } or the field and message to show (I6).
import type { Container, Food, Goal } from './types';

export type ValidationResult = { ok: true } | { ok: false; field: string; message: string };

const OK: ValidationResult = { ok: true };
const fail = (field: string, message: string): ValidationResult => ({ ok: false, field, message });
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export const GOAL_MIN = 1000;
export const GOAL_MAX = 6000;

// F12
export function validateGoal(goal: Goal): ValidationResult {
  if (!Number.isFinite(goal.calories) || goal.calories < GOAL_MIN || goal.calories > GOAL_MAX) {
    return fail(
      'calories',
      `Daily goal must be between ${fmt(GOAL_MIN)} and ${fmt(GOAL_MAX)} kcal.`,
    );
  }
  for (const key of ['protein', 'carbs', 'fat'] as const) {
    if (!Number.isFinite(goal[key]) || goal[key] < 0) {
      return fail(key, `Enter ${key} in grams (0 or more).`);
    }
  }
  return OK;
}

// F36
export function validateWeigh(scaleReading: number, potWeight: number): ValidationResult {
  if (!Number.isFinite(scaleReading) || scaleReading <= potWeight) {
    return fail('scaleReading', 'The scale reading must be more than the pot weight.');
  }
  return OK;
}

// F38
export function validateSchedule(mealDays: number[]): ValidationResult {
  return mealDays.length === 0 ? fail('mealDays', 'Pick at least one day.') : OK;
}

// F46
export function validatePortion(grams: number, gramsLeft: number): ValidationResult {
  if (!Number.isFinite(grams) || grams <= 0) {
    return fail('portion', 'Enter a portion of more than 0 g.');
  }
  if (grams > gramsLeft) {
    return fail('portion', `Only ${fmt(gramsLeft)} g is left in this batch.`);
  }
  return OK;
}

// F45: what's left on the scale must be less than what was left before this portion.
export function validateWeighRest(leftNow: number, gramsLeft: number): ValidationResult {
  if (!Number.isFinite(leftNow) || leftNow < 0) {
    return fail('portion', 'Enter what’s left in grams (0 or more).');
  }
  if (leftNow >= gramsLeft) {
    return fail(
      'portion',
      `What’s left must weigh less than the ${fmt(gramsLeft)} g that was left before.`,
    );
  }
  return OK;
}

// F48: a name, an empty weight above 0, and a full weight above the empty weight.
export function validateContainer(c: Container, existing: Container[]): ValidationResult {
  const name = c.name.trim();
  if (!name) return fail('container', 'Give the container a name.');
  if (existing.some((e) => e.name.toLowerCase() === name.toLowerCase())) {
    return fail('container', `You already have a container named “${name}”.`);
  }
  if (!Number.isFinite(c.emptyWeight) || c.emptyWeight <= 0) {
    return fail('container', 'Enter the empty weight (more than 0 g).');
  }
  if (!Number.isFinite(c.fullWeight) || c.fullWeight <= c.emptyWeight) {
    return fail('container', 'The full weight must be more than the empty weight.');
  }
  return OK;
}

export interface LabelForm {
  name: string;
  servingGrams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  grams: number; // amount used in this batch
}

// F33: name, serving size above 0, calories and macros 0 or more, amount above 0.
export function validateLabel(label: LabelForm, foods: Food[]): ValidationResult {
  const name = label.name.trim();
  if (!name) return fail('label', 'Enter the food’s name.');
  if (foods.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
    return fail('label', `“${name}” is already in the food list. Search for it instead.`);
  }
  if (!Number.isFinite(label.servingGrams) || label.servingGrams <= 0) {
    return fail('label', 'Enter the serving size in grams (more than 0).');
  }
  for (const key of ['kcal', 'protein', 'carbs', 'fat'] as const) {
    if (!Number.isFinite(label[key]) || label[key] < 0) {
      const what = key === 'kcal' ? 'calories' : key;
      return fail('label', `Enter ${what} per serving (0 or more).`);
    }
  }
  if (!Number.isFinite(label.grams) || label.grams <= 0) {
    return fail('label', 'Enter how many grams you used (more than 0).');
  }
  return OK;
}

// F54: a food logged on its own needs a weight, like an ingredient does.
export function validateAmount(grams: number): ValidationResult {
  if (!Number.isFinite(grams) || Math.round(grams) <= 0) {
    return fail('grams', 'Enter how many grams you ate (more than 0).');
  }
  return OK;
}

export interface QuickAddForm {
  name: string;
  calories: number;
  protein: number; // macros are optional: a blank one is NaN and counts as 0
  carbs: number;
  fat: number;
}

// F55: a name and calories above 0; any macro that is filled in must be 0 or more.
export function validateQuickAdd(q: QuickAddForm): ValidationResult {
  if (!q.name.trim()) return fail('quickAdd', 'Give it a name, like “Granola bar”.');
  if (!Number.isFinite(q.calories) || q.calories <= 0) {
    return fail('quickAdd', 'Enter its calories (more than 0).');
  }
  for (const key of ['protein', 'carbs', 'fat'] as const) {
    if (q[key] < 0)
      return fail('quickAdd', `Enter ${key} in grams (0 or more), or leave it blank.`);
  }
  return OK;
}
