// Totals over the log for Home and Summary (D6, F52, F59). Like grams left, every total is
// derived from the log when it's shown, never stored, so Undo and removing an entry can't
// leave a stale number behind. Days are local-date keys (YYYY-MM-DD), never UTC (D6).
import { fromDateKey, localDateKey } from './schedule';
import type { Goal, LogEntry } from './types';

const dayOf = (e: LogEntry) => localDateKey(new Date(e.timestamp));

// D6 / F52: dailyTotals(log, '2026-11-13') counts only entries from that local date.
export function dailyTotals(log: LogEntry[], day: string): Goal {
  return log.reduce<Goal>(
    (total, e) =>
      dayOf(e) !== day
        ? total
        : {
            calories: total.calories + e.calories,
            protein: total.protein + e.protein,
            carbs: total.carbs + e.carbs,
            fat: total.fat + e.fat,
          },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

// F52: today's portions, earliest first, for Summary's list.
export function entriesOn(log: LogEntry[], day: string): LogEntry[] {
  return log.filter((e) => dayOf(e) === day).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

// The Monday-to-Sunday week that contains `day` (Monday first, as on Weigh & Schedule).
export function weekOf(day: string): string[] {
  const d = fromDateKey(day);
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) =>
    localDateKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)),
  );
}

export interface WeekTotals {
  days: { date: string; calories: number }[]; // Monday to Sunday
  eaten: number;
  target: number; // 7 × the daily goal
  left: number; // never below 0
  over: number; // how far past the target, or 0
}

// F59: weeklyTotals(log, today, 2600) -> eaten this week against 7 × 2,600 kcal.
export function weeklyTotals(log: LogEntry[], today: string, dailyGoal: number): WeekTotals {
  const days = weekOf(today).map((date) => ({ date, calories: dailyTotals(log, date).calories }));
  const eaten = days.reduce((sum, d) => sum + d.calories, 0);
  const target = dailyGoal * 7;
  return {
    days,
    eaten,
    target,
    left: Math.max(0, target - eaten),
    over: Math.max(0, eaten - target),
  };
}
