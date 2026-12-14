// Suggests a daily calorie goal from About You (F6). Mifflin-St Jeor resting energy times an
// activity factor. An estimate, not advice: the user can always change it.
import { PRESETS, type PresetName } from './macros';
import type { Profile } from './types';

// Our users lift or train most days, so we assume "moderately active".
const ACTIVITY = 1.55;
// Mifflin-St Jeor adds +5 for men and -161 for women; the midpoint when sex isn't given.
const SEX_OFFSET: Record<string, number> = { Male: 5, Female: -161 };
const MIDPOINT = -78;

export function suggestCalories(p: Profile): number | null {
  if (!p.height || !p.weight || !p.age) return null; // all three are needed
  const kg = p.weight * 0.4536; // About You asks for pounds
  const cm = p.height * 2.54; // and inches
  const offset = (p.sex ? SEX_OFFSET[p.sex] : undefined) ?? MIDPOINT;
  const resting = 10 * kg + 6.25 * cm - 5 * p.age + offset;
  const kcal = Math.round((resting * ACTIVITY) / 50) * 50; // round to the nearest 50
  return Math.min(6000, Math.max(1000, kcal)); // stay inside the F12 range
}

// F6: with About You filled in, Maintain becomes the suggestion and Cut / Bulk sit 400 kcal
// either side (the same gaps as the default presets). Without it, the defaults stay.
export function presetsFor(p: Profile): Record<PresetName, number> {
  const maintain = suggestCalories(p);
  if (maintain === null) return { ...PRESETS };
  return {
    Cut: Math.max(1000, maintain - 400),
    Maintain: maintain,
    Bulk: Math.min(6000, maintain + 400),
  };
}
