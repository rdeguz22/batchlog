// Meal dates and local-date keys. Never use toISOString() for dates: it is UTC,
// so food logged after 7 pm in Boston would count toward tomorrow (D6).

export function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// F37: the dates the user will eat from the batch: one a day, from the start date.
// mealDates(Fri Nov 13, 5 days) -> Fri 13, Sat 14, Sun 15, Mon 16, Tue 17.
export function mealDates(start: Date, days: number): Date[] {
  return Array.from(
    { length: days },
    (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
}

// F37: the last day a batch is planned for, shown as "Planned through Wed, Dec 16" on Home,
// the Batch screen and Summary. Null if the batch has no start date.
export function plannedEnd(batch: { startDate?: string; days: number }): Date | null {
  if (!batch.startDate || batch.days < 1) return null;
  const dates = mealDates(fromDateKey(batch.startDate), batch.days);
  return dates[dates.length - 1];
}
