// One validator per form. Each returns { ok: true } or the field and message to show (I6).
import type { Container, Food, Goal } from './types';

export type ValidationResult = { ok: true } | { ok: false; field: string; message: string };

const OK: ValidationResult = { ok: true };
const fail = (field: string, message: string): ValidationResult => ({ ok: false, field, message });
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export const GOAL_MIN = 1000;
export const GOAL_MAX = 6000;

// Upper limits, well above any real kitchen amount, so a mistyped extra digit or a paste
// ("1e9") is caught with a message instead of putting a 10-digit number on Home.
export const MAX = {
  grams: 20_000, // one ingredient or food: 20 kg
  scale: 50_000, // a full pot on the scale
  container: 10_000, // a container's full weight
  kcal: 10_000, // one quick add or one label serving
  macro: 1_000, // grams of protein, carbs or fat in a goal or a label serving
};
const over = (n: number, max: number) => Number.isFinite(n) && n > max;

// F30, F54: the grams of one ingredient or food.
export function validateGrams(grams: number, message: string): ValidationResult {
  if (!Number.isFinite(grams) || Math.round(grams) <= 0) return fail('grams', message);
  if (over(grams, MAX.grams)) return fail('grams', `Enter ${fmt(MAX.grams)} g or less.`);
  return OK;
}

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
    if (over(goal[key], MAX.macro))
      return fail(key, `Enter ${fmt(MAX.macro)} g of ${key} or less.`);
  }
  return OK;
}

// F36: the message names the pot, so the user can see which weight they need to beat.
export function validateWeigh(
  scaleReading: number,
  potWeight: number,
  potName = 'pot',
): ValidationResult {
  // Compared after rounding, as the cooked weight is (a reading 0.3 g over the pot is 0 g of food).
  if (!Number.isFinite(scaleReading) || Math.round(scaleReading - potWeight) <= 0) {
    return fail(
      'scaleReading',
      `The scale reading must be more than the ${potName} (${fmt(potWeight)} g).`,
    );
  }
  if (over(scaleReading, MAX.scale)) {
    return fail('scaleReading', `The scale reading must be ${fmt(MAX.scale)} g or less.`);
  }
  return OK;
}

// F46
export function validatePortion(grams: number, gramsLeft: number): ValidationResult {
  // Grams display rounded, so a portion that rounds to 0 g would be logged as "0 g".
  if (!Number.isFinite(grams) || Math.round(grams) <= 0) {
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
  if (over(c.fullWeight, MAX.container)) {
    return fail('container', `The full weight must be ${fmt(MAX.container)} g or less.`);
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
  if (over(label.servingGrams, MAX.grams)) {
    return fail('label', `Enter a serving size of ${fmt(MAX.grams)} g or less.`);
  }
  for (const key of ['kcal', 'protein', 'carbs', 'fat'] as const) {
    const what = key === 'kcal' ? 'calories' : key;
    if (!Number.isFinite(label[key]) || label[key] < 0) {
      return fail('label', `Enter ${what} per serving (0 or more).`);
    }
    const max = key === 'kcal' ? MAX.kcal : MAX.macro;
    if (over(label[key], max)) return fail('label', `Enter ${fmt(max)} or less for ${what}.`);
  }
  if (!Number.isFinite(label.grams) || label.grams <= 0) {
    return fail('label', 'Enter how many grams you used (more than 0).');
  }
  if (over(label.grams, MAX.grams)) return fail('label', `Enter ${fmt(MAX.grams)} g or less.`);
  return OK;
}

// F54: a food logged on its own needs a weight, like an ingredient does.
export function validateAmount(grams: number): ValidationResult {
  return validateGrams(grams, 'Enter how many grams you ate (more than 0).');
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
  if (over(q.calories, MAX.kcal)) {
    return fail('quickAdd', `Enter ${fmt(MAX.kcal)} kcal or less.`);
  }
  for (const key of ['protein', 'carbs', 'fat'] as const) {
    if (q[key] < 0)
      return fail('quickAdd', `Enter ${key} in grams (0 or more), or leave it blank.`);
    if (over(q[key], MAX.macro))
      return fail('quickAdd', `Enter ${fmt(MAX.macro)} g of ${key} or less.`);
  }
  return OK;
}
