// Display formatting only. Numbers keep full precision in the model and are rounded here.
import { fromDateKey } from '../model/schedule';

export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// Share of a goal as 0–100, for bars and rings; never past 100 (going over is said in text).
export const percentOf = (value: number, goal: number) =>
  goal > 0 ? Math.max(0, Math.min(100, (value / goal) * 100)) : 0;

export const oneDecimal = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

// "Fri, Nov 13" from a date or a YYYY-MM-DD key.
export function shortDate(d: Date | string): string {
  const date = typeof d === 'string' ? fromDateKey(d) : d;
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// "Nov 13, 2026"
export function longDate(d: Date | string): string {
  const date = typeof d === 'string' ? fromDateKey(d) : d;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Number inputs: '' while blank, so a cleared field doesn't turn into 0.
export const toNumber = (value: string) => (value.trim() === '' ? NaN : Number(value));
export const fromNumber = (n: number | undefined) =>
  n === undefined || !Number.isFinite(n) ? '' : String(n);
