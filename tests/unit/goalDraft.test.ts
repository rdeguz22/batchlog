import { describe, expect, it } from 'vitest';
import {
  draftFrom,
  draftMessage,
  draftToGoal,
  pickPreset,
  setCalories,
  setMacro,
} from '../../src/model/goalDraft';
import { macroCalories } from '../../src/model/macros';

const empty = () => draftFrom(null);

describe('Daily Goal draft (F9–F11)', () => {
  it('F9: a preset fills all four fields and highlights its chip', () => {
    expect(pickPreset('Maintain')).toMatchObject({
      calories: '2600',
      protein: '195',
      carbs: '293',
      fat: '72',
      preset: 'Maintain',
    });
  });

  it('F10: calories fill the macros on the 30/45/25 split', () => {
    expect(setCalories(empty(), '2800')).toMatchObject({ protein: '210', carbs: '315', fat: '78' });
  });

  it('F11: an edited macro is kept and the difference is reported', () => {
    const d = setMacro(setCalories(empty(), '2800'), 'protein', '250');
    expect(d.protein).toBe('250');
    expect(draftMessage(d)).toBe(
      'Your macros add up to 2,962 kcal. That’s 162 kcal over your goal.',
    );
  });

  it('F11: changing calories afterward keeps the user’s split, even typed one digit at a time', () => {
    let d = setMacro(setCalories(empty(), '2000'), 'protein', '200');
    const before = d.split!.protein; // about 36% of calories from protein
    for (const v of ['3', '30', '300', '3000']) d = setCalories(d, v);
    const g = draftToGoal(d);
    expect((g.protein * 4) / macroCalories(g)).toBeCloseTo(before, 2);
  });

  it('typing calories clears the preset highlight', () => {
    expect(setCalories(pickPreset('Cut'), '2300').preset).toBeNull();
  });

  it('a blank field is NaN, never 0, so validation catches it', () => {
    expect(draftToGoal(empty()).protein).toBeNaN();
    expect(draftMessage(empty())).not.toContain('NaN');
  });
});
