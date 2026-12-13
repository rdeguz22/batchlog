// Food eaten outside a batch (F54–F56): a food from the list or a label, weighed, or a quick
// add with just a name and calories. Each becomes a LogEntry with no batch, so the daily
// totals on Home count it with no special case.
import { localDateKey } from './schedule';
import type { Food, FoodState, LogEntry } from './types';
import {
  validateAmount,
  validateQuickAdd,
  type QuickAddForm,
  type ValidationResult,
} from './validate';

type Logged = { ok: true; entry: LogEntry } | Extract<ValidationResult, { ok: false }>;

// F54: logOther(chicken breast, 'raw', 150 g) -> 180 kcal, from its per-100 g values.
export function logOther(food: Food, state: FoodState, grams: number, now: Date): Logged {
  const check = validateAmount(grams);
  if (!check.ok) return check;
  const v = food.states[state];
  if (!v) return { ok: false, field: 'grams', message: `${food.name} has no ${state} values.` };
  const g = Math.round(grams);
  return {
    ok: true,
    entry: {
      id: `other-${now.getTime()}`,
      batchId: null,
      foodName: food.name,
      grams: g,
      calories: (v.kcal * g) / 100,
      protein: (v.protein * g) / 100,
      carbs: (v.carbs * g) / 100,
      fat: (v.fat * g) / 100,
      method: 'other',
      timestamp: now.toISOString(),
    },
  };
}

// F55: no weight, just what the package or menu says. Blank macros count as 0.
export function quickAdd(q: QuickAddForm, now: Date): Logged {
  const check = validateQuickAdd(q);
  if (!check.ok) return check;
  const orZero = (n: number) => (Number.isFinite(n) ? n : 0);
  return {
    ok: true,
    entry: {
      id: `other-${now.getTime()}`,
      batchId: null,
      foodName: q.name.trim(),
      grams: 0,
      calories: q.calories,
      protein: orZero(q.protein),
      carbs: orZero(q.carbs),
      fat: orZero(q.fat),
      method: 'other',
      timestamp: now.toISOString(),
    },
  };
}

// F56: removing an entry is the only way to change one, so totals stay derived from the log.
export function removeLog(log: LogEntry[], id: string): LogEntry[] {
  return log.filter((e) => e.id !== id);
}

// Undo for ✕ (T65): put the removed entry back in its place, unless it's already there.
export function restoreLog(log: LogEntry[], entry: LogEntry, index: number): LogEntry[] {
  if (log.some((e) => e.id === entry.id)) return log;
  const next = [...log];
  next.splice(Math.min(index, next.length), 0, entry);
  return next;
}

// What S11 lists under "Logged today": other foods only, by local date (D6).
export function otherFoodsOn(log: LogEntry[], today: string): LogEntry[] {
  return log.filter((e) => e.batchId === null && localDateKey(new Date(e.timestamp)) === today);
}
