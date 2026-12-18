import { useState } from 'react';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import type { Profile } from '../model/types';
import type { ScreenProps } from './types';

// S2 About You (F6, F7, I10). First screen on first launch; there is no account.
// Once setup is done it doubles as "Your details", opened from Daily Goal (T72): Save (T73) and
// Back (T74) both return there. The inputs are local state: nothing is saved until a Save.
const optional = (s: string) => (s.trim() === '' ? undefined : Number(s));
const SEXES = ['Female', 'Male', 'Prefer not to say'];

export function AboutYouScreen({ state, dispatch }: ScreenProps) {
  const saved = state.data.profile; // F8: coming back here shows what was saved
  const editing = state.data.goal !== null; // setup is done: this is "Your details"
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
    dispatch({ type: editing ? 'T73' : 'T6', profile });
  }

  return (
    <main className="setup">
      <header className="setup-top">
        {editing ? (
          <button
            type="button"
            className="icon-button"
            aria-label="Back"
            data-action="T74"
            onClick={() => dispatch({ type: 'T74' })}
          >
            <Icon name="back" />
          </button>
        ) : (
          <>
            <p className="brand">
              <span className="brand-mark">
                <Icon name="pot" size={20} strokeWidth={2.1} />
              </span>
              BatchLog
            </p>
            <div className="progress-steps" aria-hidden="true">
              <span className="done" />
              <span />
            </div>
          </>
        )}
      </header>
      <div className="setup-head">
        {!editing && <p className="step">Step 1 of 2 · Optional</p>}
        <Header title={editing ? 'Your details' : 'About You'} />
        <p className="muted">
          No account needed. Everything you enter stays on this device and is only used to suggest a
          goal.
        </p>
      </div>

      <form onSubmit={saveAndNext}>
        <div className="field-row">
          <div className="field">
            <label htmlFor="height">Height (in)</label>
            <input
              id="height"
              type="number"
              step="any"
              inputMode="numeric"
              min={36}
              max={96}
              placeholder="70"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="weight">Weight (lb)</label>
            <input
              id="weight"
              type="number"
              step="any"
              inputMode="numeric"
              min={50}
              max={600}
              placeholder="170"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="age">Age</label>
            <input
              id="age"
              type="number"
              step="any"
              inputMode="numeric"
              min={13}
              max={110}
              placeholder="21"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
          </div>
        </div>

        <fieldset>
          <legend>Sex</legend>
          {SEXES.map((s) => (
            <button
              key={s}
              type="button"
              data-action="pick-sex"
              aria-pressed={sex === s}
              onClick={() => setSex(sex === s ? '' : s)}
            >
              {s}
            </button>
          ))}
        </fieldset>

        <div className="actions">
          {editing ? (
            <button type="submit" data-action="T73">
              Save
            </button>
          ) : (
            <>
              <button type="button" data-action="T7" onClick={() => dispatch({ type: 'T7' })}>
                Skip
              </button>
              <button type="submit" data-action="T6">
                Save &amp; next
              </button>
            </>
          )}
        </div>
      </form>
    </main>
  );
}
