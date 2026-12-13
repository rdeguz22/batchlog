import { useCallback } from 'react';
import { fmt } from '../components/format';
import { Stepper } from '../components/Stepper';
import { Icon } from '../components/Icon';
import { TopBar } from '../components/TopBar';
import { UndoNotice } from '../components/UndoNotice';
import { useToday } from '../hooks/useToday';
import { useUndoShortcut } from '../hooks/useUndoShortcut';
import { allFoods } from '../model/foodRepository';
import { DAYS_RANGE, emptyDraft, MEALS_RANGE, nextReason } from '../model/batchDraft';
import { batchTotals, ingredientValues, planText } from '../model/nutrition';
import type { ScreenProps } from './types';
import './batchFlow.css';

// S5 New Batch (F16, F23–F27). Every change goes through the reducer as T26–T30.
export function NewBatchScreen({ state, dispatch }: ScreenProps) {
  const today = useToday();
  const draft = state.ui.batchDraft ?? emptyDraft();
  const foods = allFoods(state.data.customFoods);
  const totals = batchTotals(draft.ingredients, foods);
  const reason = nextReason(draft);
  const { removed, undone } = state.ui;
  const undo = useCallback(() => dispatch({ type: 'T66' }), [dispatch]);
  const redo = useCallback(() => dispatch({ type: 'T70' }), [dispatch]);
  useUndoShortcut(
    removed?.kind === 'ingredient' ? undo : null,
    undone?.kind === 'ingredient' ? redo : null,
  );

  return (
    <main className="flow">
      <TopBar
        title="New batch"
        subtitle="Step 1 of 2: what’s in it"
        left={
          <button
            type="button"
            className="flow-back"
            data-action="T30"
            onClick={() => dispatch({ type: 'T30' })}
          >
            Cancel
          </button>
        }
      />

      <label className="flow-field">
        <span className="flow-label">Batch name</span>
        <input
          data-action="T26"
          value={draft.name}
          placeholder="Chicken & rice bowls"
          autoComplete="off"
          onChange={(e) => dispatch({ type: 'T26', patch: { name: e.target.value } })}
        />
      </label>

      <div className="flow-grid2">
        <Stepper
          label="Days"
          value={draft.days}
          {...DAYS_RANGE}
          action="T26"
          onChange={(days) => dispatch({ type: 'T26', patch: { days } })}
        />
        <Stepper
          label="Meals per day"
          value={draft.mealsPerDay}
          {...MEALS_RANGE}
          action="T26"
          onChange={(mealsPerDay) => dispatch({ type: 'T26', patch: { mealsPerDay } })}
        />
      </div>
      <p className="flow-muted" aria-live="polite">
        {planText(draft.days, draft.mealsPerDay, totals.kcal)}
        {totals.kcal > 0 && ' (estimated)'}
      </p>

      <h2 className="flow-section">Ingredients</h2>
      <div className="flow-card flow-tight">
        {draft.ingredients.length === 0 ? (
          <p className="flow-muted">No ingredients yet.</p>
        ) : (
          <ul className="flow-list">
            {draft.ingredients.map((item, index) => {
              const v = ingredientValues(item, foods);
              return (
                <li key={`${item.food}-${item.state}`} className="flow-row">
                  <div className="flow-grow">
                    <p>{item.food}</p>
                    <p className="flow-muted">
                      {fmt(item.grams)} g {item.state}
                      {v && `, ${fmt(v.kcal)} kcal estimated`}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="flow-icon"
                    data-action="T28"
                    aria-label={`Remove ${item.food}`}
                    onClick={() => dispatch({ type: 'T28', index })}
                  >
                    <Icon name="x" size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <button
          type="button"
          className="flow-link"
          data-action="T27"
          onClick={() => dispatch({ type: 'T27' })}
        >
          <Icon name="plus" size={18} strokeWidth={2.2} /> Add ingredients
        </button>
      </div>
      {removed?.kind === 'ingredient' && (
        <UndoNotice message={`Removed ${removed.item.food}.`} action="T66" onUndo={undo} />
      )}
      {undone?.kind === 'ingredient' && (
        <UndoNotice
          message={`Put back ${undone.item.food}.`}
          action="T70"
          verb="Redo"
          onUndo={redo}
        />
      )}

      <section className="flow-card" aria-label="Estimated batch total">
        <p className="flow-muted">Estimated batch total</p>
        <p className="flow-big">{fmt(totals.kcal)} kcal</p>
        <p className="flow-muted">
          Protein {fmt(totals.protein)} g, carbs {fmt(totals.carbs)} g, fat {fmt(totals.fat)} g
        </p>
      </section>

      <footer className="flow-foot">
        <button
          type="button"
          className="flow-primary"
          data-action="T29"
          disabled={!!reason}
          aria-describedby={reason ? 'next-reason' : undefined}
          onClick={() => dispatch({ type: 'T29', today })}
        >
          Next: weigh and schedule
        </button>
        {reason && (
          <p className="flow-reason" id="next-reason">
            {reason}
          </p>
        )}
      </footer>
    </main>
  );
}
