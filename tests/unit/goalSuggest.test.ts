import { describe, expect, it } from 'vitest';
import { suggestCalories } from '../../src/model/goalSuggest';

describe('suggestCalories (F6: About You suggests a goal)', () => {
  const base = { height: 70, weight: 170, age: 21 };

  it('uses height, weight, age and sex', () => {
    expect(suggestCalories({ ...base, sex: 'Male' })).toBe(2750);
    expect(suggestCalories({ ...base, sex: 'Female' })).toBe(2500);
  });

  it('uses the midpoint when sex is not given', () => {
    expect(suggestCalories({ ...base, sex: 'Prefer not to say' })).toBe(2650);
    expect(suggestCalories(base)).toBe(2650);
  });

  it('suggests nothing unless height, weight and age are all filled in', () => {
    expect(suggestCalories({})).toBeNull();
    expect(suggestCalories({ height: 70, weight: 170 })).toBeNull();
  });

  it('stays within the allowed goal range', () => {
    expect(suggestCalories({ height: 96, weight: 600, age: 18, sex: 'Male' })).toBe(6000);
  });
});
