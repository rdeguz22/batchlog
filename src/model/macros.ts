// Daily goal macros (F9–F11). The 30/45/25 split is only a suggestion; users can edit any macro.
import type { Goal } from './types';

export const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;
export const DEFAULT_SPLIT = { protein: 0.3, carbs: 0.45, fat: 0.25 };
export const PRESETS = { Cut: 2200, Maintain: 2600, Bulk: 3000 } as const;
export type PresetName = keyof typeof PRESETS;

export type Split = { protein: number; carbs: number; fat: number };
type Macros = Omit<Goal, 'calories'>;

// F10: suggestMacros(2800) -> { protein: 210, carbs: 315, fat: 78 }
export function suggestMacros(calories: number, split: Split = DEFAULT_SPLIT): Macros {
  return {
    protein: Math.round((calories * split.protein) / KCAL_PER_GRAM.protein),
    carbs: Math.round((calories * split.carbs) / KCAL_PER_GRAM.carbs),
    fat: Math.round((calories * split.fat) / KCAL_PER_GRAM.fat),
  };
}

// F9: applyPreset('Maintain') -> 2,600 / 195 / 293 / 72
export function applyPreset(name: PresetName, calories: number = PRESETS[name]): Goal {
  return { calories, ...suggestMacros(calories) };
}

export function macroCalories({ protein, carbs, fat }: Macros): number {
  return protein * KCAL_PER_GRAM.protein + carbs * KCAL_PER_GRAM.carbs + fat * KCAL_PER_GRAM.fat;
}

// F11: report the difference once it is more than 100 kcal.
export function macroCheck(goal: Goal): { diff: number; message: string | null } {
  const diff = Math.round(macroCalories(goal) - goal.calories);
  if (Math.abs(diff) <= 100) return { diff, message: null };
  return {
    diff,
    message: `${Math.abs(diff).toLocaleString('en-US')} kcal ${diff > 0 ? 'over' : 'under'} your goal`,
  };
}

// The share of calories from each macro, e.g. 210/315/78 g -> about 0.30/0.45/0.25.
export function splitOf(goal: Macros): Split {
  const total = macroCalories(goal);
  return {
    protein: (goal.protein * KCAL_PER_GRAM.protein) / total,
    carbs: (goal.carbs * KCAL_PER_GRAM.carbs) / total,
    fat: (goal.fat * KCAL_PER_GRAM.fat) / total,
  };
}

// F11: when calories change after the user edited macros, keep their split.
export function rescale(goal: Goal, newCalories: number): Goal {
  if (macroCalories(goal) === 0) return { calories: newCalories, ...suggestMacros(newCalories) };
  return { calories: newCalories, ...suggestMacros(newCalories, splitOf(goal)) };
}

// F14: what each macro in a goal adds up to, for the Macros Explainer. Null until every macro
// is a number and they add up to some calories, so a half-typed goal never shows NaN%.
export interface MacroShare {
  macro: keyof Split;
  grams: number;
  kcal: number;
  share: number; // 0–1 of the goal's macro calories
}

export function macroBreakdown(goal: Macros): MacroShare[] | null {
  const macros = ['protein', 'carbs', 'fat'] as const;
  if (macros.some((m) => !Number.isFinite(goal[m]) || goal[m] < 0)) return null;
  if (macroCalories(goal) <= 0) return null;
  const split = splitOf(goal);
  return macros.map((macro) => ({
    macro,
    grams: goal[macro],
    kcal: goal[macro] * KCAL_PER_GRAM[macro],
    share: split[macro],
  }));
}
