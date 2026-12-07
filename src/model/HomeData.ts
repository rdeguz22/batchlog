import { foodValues } from './foodRepository';
import type { Batch, Goal, Ingredient, LogEntry, Per100g } from './types';
import { localDateKey } from './schedule';

// Only fields needed to start a new batch, not a saved batch or its logs.
export type HomeBatchDraft = Pick<Batch, 'name' | 'days' | 'mealsPerDay' | 'ingredients'>;

export const HOME_EXAMPLES: HomeBatchDraft[] = [
  {
    name: 'Chicken & rice bowls',
    days: 5,
    mealsPerDay: 1,
    ingredients: [
      { food: 'Chicken breast', state: 'raw', grams: 1500 },
      { food: 'White rice', state: 'dry', grams: 900 },
      { food: 'Broccoli', state: 'raw', grams: 600 },
      { food: 'Olive oil', state: 'raw', grams: 40 },
    ],
  },
  {
    name: 'Turkey sweet potato chili',
    days: 5,
    mealsPerDay: 1,
    ingredients: [
      { food: 'Ground turkey 93/7', state: 'raw', grams: 1000 },
      { food: 'Sweet potato', state: 'raw', grams: 1200 },
      { food: 'Black beans', state: 'cooked', grams: 400 },
      { food: 'Onion', state: 'raw', grams: 250 },
    ],
  },
];

export function copyHomeDraft(batch: HomeBatchDraft): HomeBatchDraft {
  return {
    name: batch.name,
    days: batch.days,
    mealsPerDay: batch.mealsPerDay,
    ingredients: batch.ingredients.map((ingredient) => ({ ...ingredient })),
  };
}
// Whole recipe totals, calculated from the existing bundled food repository.
export function exampleTotals(ingredients: Ingredient[]): Per100g {
  return ingredients.reduce<Per100g>(
    (total, item) => {
      const values = foodValues(item.food, item.state);
      if (!values) throw new Error(`Missing example food: ${item.food}`);
      const factor = item.grams / 100;
      return {
        kcal: total.kcal + values.kcal * factor,
        protein: total.protein + values.protein * factor,
        carbs: total.carbs + values.carbs * factor,
        fat: total.fat + values.fat * factor,
      };
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export function homeDailyTotals(log: LogEntry[], today: string): Goal {
  return log.reduce<Goal>(
    (total, entry) => {
      if (localDateKey(new Date(entry.timestamp)) !== today) return total;
      return {
        calories: total.calories + entry.calories,
        protein: total.protein + entry.protein,
        carbs: total.carbs + entry.carbs,
        fat: total.fat + entry.fat,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

// Sample data only; no food is marked eaten on the user's behalf.
export function makeHomeDemoBatches(today: string): Batch[] {
  return HOME_EXAMPLES.map((example, index) => ({
    ...copyHomeDraft(example),
    id: `home-demo-${today}-${index}`,
    potWeight: 1000,
    cookedWeight: index === 0 ? 3600 : 2800,
    totals: exampleTotals(example.ingredients),
    startDate: today,
    mealDays: [0, 1, 2, 3, 4, 5, 6],
    createdDate: today,
    closed: false,
    closedDate: null,
  }));
}
