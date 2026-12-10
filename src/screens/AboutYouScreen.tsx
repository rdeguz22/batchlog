import { useState } from 'react';
import { Header } from '../components/Header';
import type { Profile } from '../model/types';
import type { ScreenProps } from './types';

// S2 About You (F6, F7, I10). First screen on first launch; there is no account.
// The inputs are local state: nothing is saved until Save & next (T6).
const optional = (s: string) => (s.trim() === '' ? undefined : Number(s));
const SEXES = ['Female', 'Male', 'Prefer not to say'];

export function AboutYouScreen({ state, dispatch }: ScreenProps) {
  const saved = state.data.profile; // F8: coming back here shows what was saved
  const [height, setHeight] = useState(saved.height?.toString() ?? '');
  const [weight, setWeight] = useState(saved.weight?.toString() ?? '');
  const [age, setAge] = useState(saved.age?.toString() ?? '');
  const [sex, setSex] = useState(saved.sex ?? '');

  function saveAndNext(e: React.FormEvent) {
    e.preventDefault(); // Enter in any field submits (I9)
    const profile: Profile = {
      height: optional(height),
      weight: optional(weight),
      age: optional(age),
      sex: sex || undefined,
    };
    dispatch({ type: 'T6', profile });
  }

  return (
    <main>
      <p className="step">Step 1 of 2 · Optional</p>
      <Header title="About You" />
      <p>No account needed. Everything you enter stays on this device.</p>

      <form onSubmit={saveAndNext}>
        <label htmlFor="height">Height (in)</label>
        <input
          id="height"
          type="number"
          inputMode="numeric"
          min={36}
          max={96}
          value={height}
          onChange={(e) => setHeight(e.target.value)}
        />

        <label htmlFor="weight">Weight (lb)</label>
        <input
          id="weight"
          type="number"
          inputMode="numeric"
          min={50}
          max={600}
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
        />

        <label htmlFor="age">Age</label>
        <input
          id="age"
          type="number"
          inputMode="numeric"
          min={13}
          max={110}
          value={age}
          onChange={(e) => setAge(e.target.value)}
        />

        <fieldset>
          <legend>Sex</legend>
          {SEXES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sex === s}
              onClick={() => setSex(sex === s ? '' : s)}
            >
              {s}
            </button>
          ))}
        </fieldset>

        <button type="button" data-action="T7" onClick={() => dispatch({ type: 'T7' })}>
          Skip
        </button>
        <button type="submit" data-action="T6">
          Save &amp; next
        </button>
      </form>
    </main>
  );
}
