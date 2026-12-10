import { ErrorMessage } from '../components/ErrorMessage';
import { Header } from '../components/Header';
import { draftFrom, draftMessage } from '../model/goalDraft';
import { PRESETS, type PresetName } from '../model/macros';
import type { ScreenProps } from './types';

// S3 Daily Goal (F9–F14, I10). The form lives in ui.goalDraft, not in useState, so it survives
// a trip to the Macros Explainer (T15/T16) and Back to About You (T14) during setup.
const MACROS = [
  { field: 'protein', label: 'Protein (g)' },
  { field: 'carbs', label: 'Carbs (g)' },
  { field: 'fat', label: 'Fat (g)' },
] as const;

export function DailyGoalScreen({ state, dispatch }: ScreenProps) {
  const inSetup = state.data.goal === null; // no saved goal yet = first launch
  const draft = state.ui.goalDraft ?? draftFrom(state.data.goal);
  const errors = state.ui.errors;

  function save(e: React.FormEvent) {
    e.preventDefault();
    dispatch({ type: 'T13' }); // the reducer validates; an invalid goal stays here (T12)
  }

  return (
    <main>
      {inSetup && <p className="step">Step 2 of 2</p>}
      <button
        type="button"
        data-action={inSetup ? 'T14' : 'T14b'}
        onClick={() => dispatch({ type: inSetup ? 'T14' : 'T14b' })}
      >
        Back
      </button>
      <Header title="Daily Goal" />

      <form onSubmit={save}>
        <fieldset>
          <legend>Start from a preset</legend>
          {(Object.keys(PRESETS) as PresetName[]).map((name) => (
            <button
              key={name}
              type="button"
              data-action="T9"
              aria-pressed={draft.preset === name}
              onClick={() => dispatch({ type: 'T9', preset: name })}
            >
              {name}, {PRESETS[name].toLocaleString('en-US')} kcal
            </button>
          ))}
        </fieldset>

        <label htmlFor="calories">Calories (kcal)</label>
        <input
          id="calories"
          type="number"
          inputMode="numeric"
          value={draft.calories}
          onChange={(e) => dispatch({ type: 'T10', value: e.target.value })}
        />
        <ErrorMessage message={errors.calories} />

        {MACROS.map(({ field, label }) => (
          <div key={field}>
            <label htmlFor={field}>{label}</label>
            <input
              id={field}
              type="number"
              inputMode="numeric"
              min={0}
              value={draft[field]}
              onChange={(e) => dispatch({ type: 'T11', field, value: e.target.value })}
            />
            <ErrorMessage message={errors[field]} />
          </div>
        ))}

        <p className="muted" aria-live="polite">
          {draftMessage(draft)}
        </p>
        <p className="muted">
          Suggested split: 30% protein, 45% carbs, 25% fat. Your edits are kept.
        </p>

        <button type="button" data-action="T15" onClick={() => dispatch({ type: 'T15' })}>
          What are macros?
        </button>
        <button type="submit" data-action="T13">
          {inSetup ? 'Finish setup' : 'Save goal'}
        </button>
      </form>
    </main>
  );
}
