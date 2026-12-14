// The Daily Goal form while the user is typing (F9–F11). Pure functions, so they are unit-tested
// without React. Values are strings because an input can be blank; '' must never become 0.
import {
  applyPreset,
  macroCalories,
  macroCheck,
  splitOf,
  suggestMacros,
  type PresetName,
  type Split,
} from './macros';
import type { Goal } from './types';

export type GoalField = keyof Goal;

export interface GoalDraft {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  preset: PresetName | null; // highlighted chip (F9)
  split: Split | null; // the user's own split once they edit a macro (F11); null = 30/45/25
}

const str = (g: Goal) => ({
  calories: String(g.calories),
  protein: String(g.protein),
  carbs: String(g.carbs),
  fat: String(g.fat),
});
const num = (s: string) => (s.trim() === '' ? NaN : Number(s));

// Editing an existing goal starts from it, and keeps its split if calories change.
export function draftFrom(goal: Goal | null): GoalDraft {
  if (!goal) return { calories: '', protein: '', carbs: '', fat: '', preset: null, split: null };
  return { ...str(goal), preset: null, split: macroCalories(goal) > 0 ? splitOf(goal) : null };
}

export function draftToGoal(d: GoalDraft): Goal {
  return {
    calories: num(d.calories),
    protein: num(d.protein),
    carbs: num(d.carbs),
    fat: num(d.fat),
  };
}

// T9: calories is the preset's number on screen (from About You, if filled in).
export function pickPreset(name: PresetName, calories?: number): GoalDraft {
  return { ...str(applyPreset(name, calories)), preset: name, split: null };
}

// T10: macros follow the calories, using the user's split if they have one.
export function setCalories(d: GoalDraft, value: string): GoalDraft {
  const kcal = num(value);
  if (!(kcal > 0)) return { ...d, calories: value, preset: null };
  const m = suggestMacros(kcal, d.split ?? undefined);
  return { ...d, ...str({ calories: kcal, ...m }), calories: value, preset: null };
}

// T11: keep exactly what the user typed, and remember their split.
export function setMacro(
  d: GoalDraft,
  field: 'protein' | 'carbs' | 'fat',
  value: string,
): GoalDraft {
  const next = { ...d, [field]: value, preset: null };
  const g = draftToGoal(next);
  const complete = [g.protein, g.carbs, g.fat].every((n) => Number.isFinite(n) && n >= 0);
  return complete && macroCalories(g) > 0 ? { ...next, split: splitOf(g) } : next;
}

// The line under the inputs. Never shows "NaN kcal".
export function draftMessage(d: GoalDraft): string {
  const g = draftToGoal(d);
  if (![g.calories, g.protein, g.carbs, g.fat].every(Number.isFinite)) {
    return 'Enter calories and we’ll suggest protein, carbs and fat. You can change any of them.';
  }
  const check = macroCheck(g);
  const total = Math.round(macroCalories(g)).toLocaleString('en-US');
  return check.message
    ? `Your macros add up to ${total} kcal. That’s ${check.message}.`
    : `Your macros add up to ${total} kcal.`;
}
