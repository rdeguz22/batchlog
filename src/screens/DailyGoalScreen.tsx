import { ErrorMessage } from '../components/ErrorMessage';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { draftFrom, draftMessage } from '../model/goalDraft';
import { presetsFor, suggestCalories } from '../model/goalSuggest';
import type { PresetName } from '../model/macros';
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
  const suggested = suggestCalories(state.data.profile) !== null; // About You was filled in
  const presets = presetsFor(state.data.profile); // F6: Maintain = the suggestion, if any
  const errors = state.ui.errors;

  function save(e: React.FormEvent) {
    e.preventDefault();
    dispatch({ type: 'T13' }); // the reducer validates; an invalid goal stays here (T12)
  }

  return (
    <main className="setup">
      <header className="setup-top">
        <button
          type="button"
          className="icon-button"
          aria-label="Back"
          data-action={inSetup ? 'T14' : 'T14b'}
          onClick={() => dispatch({ type: inSetup ? 'T14' : 'T14b' })}
        >
          <Icon name="back" />
        </button>
        {inSetup && (
          <div className="progress-steps" aria-hidden="true">
            <span className="done" />
            <span className="done" />
          </div>
        )}
      </header>
      <div className="setup-head">
        {inSetup && <p className="step">Step 2 of 2</p>}
        <Header title="Daily Goal" />
      </div>

      <form onSubmit={save}>
        <fieldset className="presets">
          <legend>{suggested ? 'Presets from About You' : 'Start from a preset'}</legend>
          {suggested && (
            <p className="preset-note">
              Maintain is about what you burn if you train most days. Cut and Bulk are 400 kcal
              either side.
            </p>
          )}
          {(Object.keys(presets) as PresetName[]).map((name) => (
            <button
              key={name}
              type="button"
              data-action="T9"
              aria-pressed={draft.preset === name}
              onClick={() => dispatch({ type: 'T9', preset: name })}
            >
              {/* The space keeps the accessible name "Cut 2,200 kcal", matching what is shown. */}
              <strong>{name}</strong> <span>{presets[name].toLocaleString('en-US')} kcal</span>
            </button>
          ))}
        </fieldset>
        {/* After setup, the only way back to About You: details change (weight, age), and the
            presets are worked out from them. */}
        {!inSetup && (
          <button
            type="button"
            className="text-button"
            data-action="T72"
            onClick={() => dispatch({ type: 'T72' })}
          >
            {suggested ? 'Edit your details' : 'Add your details for a suggested goal'}
          </button>
        )}

        <div className="field">
          <label htmlFor="calories">Calories (kcal)</label>
          <input
            id="calories"
            type="number"
            step="any"
            inputMode="numeric"
            placeholder={String(presets.Maintain)}
            value={draft.calories}
            onChange={(e) => dispatch({ type: 'T10', value: e.target.value })}
          />
          <ErrorMessage message={errors.calories} />
        </div>

        <div className="field-row">
          {MACROS.map(({ field, label }) => (
            <div key={field} className={`field macro-${field}`}>
              <label htmlFor={field}>{label}</label>
              <input
                id={field}
                type="number"
                step="any"
                inputMode="numeric"
                value={draft[field]}
                onChange={(e) => dispatch({ type: 'T11', field, value: e.target.value })}
              />
              <ErrorMessage message={errors[field]} />
            </div>
          ))}
        </div>

        <div className="hint">
          <Icon name="info" size={18} />
          <div>
            <p aria-live="polite">{draftMessage(draft)}</p>
            <p>Suggested split: 30% protein, 45% carbs, 25% fat. Your edits are kept.</p>
            <button
              type="button"
              className="text-button"
              data-action="T15"
              onClick={() => dispatch({ type: 'T15' })}
            >
              What are macros?
            </button>
          </div>
        </div>
        <button type="submit" data-action="T13">
          {inSetup ? 'Finish setup' : 'Save goal'}
        </button>
      </form>
    </main>
  );
}
