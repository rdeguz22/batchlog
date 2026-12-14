import { ErrorMessage } from '../components/ErrorMessage';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { draftFrom, draftMessage } from '../model/goalDraft';
import { suggestCalories } from '../model/goalSuggest';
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
  const suggested = suggestCalories(state.data.profile); // null unless About You was filled in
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
        {suggested && (
          <div className="goal-suggest">
            <p>
              From About You: about <strong>{suggested.toLocaleString('en-US')} kcal</strong> a day
              to maintain your weight, if you train most days.
            </p>
            <button
              type="button"
              data-action="T10"
              onClick={() => dispatch({ type: 'T10', value: String(suggested) })}
            >
              Use {suggested.toLocaleString('en-US')} kcal
            </button>
          </div>
        )}

        <fieldset className="presets">
          <legend>Start from a preset</legend>
          {(Object.keys(PRESETS) as PresetName[]).map((name) => (
            <button
              key={name}
              type="button"
              data-action="T9"
              aria-pressed={draft.preset === name}
              onClick={() => dispatch({ type: 'T9', preset: name })}
            >
              {/* The space keeps the accessible name "Cut 2,200 kcal", matching what is shown. */}
              <strong>{name}</strong> <span>{PRESETS[name].toLocaleString('en-US')} kcal</span>
            </button>
          ))}
        </fieldset>

        <div className="field">
          <label htmlFor="calories">Calories (kcal)</label>
          <input
            id="calories"
            type="number"
            inputMode="numeric"
            placeholder="2600"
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
                inputMode="numeric"
                min={0}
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
