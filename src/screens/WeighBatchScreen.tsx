import { useState } from 'react';
import { ErrorMessage } from '../components/ErrorMessage';
import { fmt, fromNumber, oneDecimal, toNumber } from '../components/format';
import { Icon } from '../components/Icon';
import { TopBar } from '../components/TopBar';
import { useToday } from '../hooks/useToday';
import {
  draftCookedWeight,
  draftPotName,
  draftPotWeight,
  OTHER_POT,
  saveReason,
} from '../model/batchDraft';
import { systemClock } from '../model/clock';
import { allFoods, POTS } from '../model/foodRepository';
import { batchTotals } from '../model/nutrition';
import { validateWeigh } from '../model/validate';
import type { ScreenProps } from './types';
import './batchFlow.css';

// S7 Weigh Batch (F35–F41). The cooked weight updates as the user types. The batch starts on
// the day it is saved (F37).
export function WeighBatchScreen({ state, dispatch }: ScreenProps) {
  const [details, setDetails] = useState(false); // T40, view-only
  const today = useToday();
  const draft = state.ui.batchDraft;
  if (!draft) return null;

  const reading = draft.scaleReading ?? NaN;
  const potIndex = draft.potIndex ?? 0;
  const pot = draftPotWeight(draft);
  const cooked = draftCookedWeight(draft);
  const meals = draft.days * draft.mealsPerDay;
  const totals = batchTotals(draft.ingredients, allFoods(state.data.customFoods));
  const weighError =
    Number.isFinite(reading) && reading > 0 && Number.isFinite(pot)
      ? validateWeigh(reading, pot, draftPotName(draft))
      : null;
  const weighFailed = weighError !== null && !weighError.ok;
  // The reading error already shows by the cooked weight, so the footer doesn't repeat it.
  const reason = weighFailed ? '' : saveReason(draft);

  return (
    <main className="flow">
      <TopBar
        title="Weigh the batch"
        subtitle={`${draft.name.trim()} · Step 2 of 2`}
        left={
          <button
            type="button"
            className="flow-back icon-button"
            data-action="T42"
            aria-label="Back to New batch"
            onClick={() => dispatch({ type: 'T42' })}
          >
            <Icon name="back" />
          </button>
        }
      />

      <p className="flow-lead">Once it’s cooked, put the whole pot on the scale.</p>
      <label className="flow-field">
        <span className="flow-label">Scale reading (g)</span>
        <input
          type="number"
          step="any"
          inputMode="numeric"
          min={1}
          data-action="T38"
          placeholder="4000"
          value={fromNumber(reading)}
          aria-describedby="weigh-result"
          onChange={(e) =>
            dispatch({ type: 'T38', patch: { scaleReading: toNumber(e.target.value) } })
          }
        />
      </label>

      <div className="flow-field" role="group" aria-labelledby="pot-label">
        <span className="flow-label" id="pot-label">
          What it’s in
        </span>
        <div className="flow-chips">
          {POTS.map((p, i) => (
            <button
              key={p.name}
              type="button"
              data-action="T38"
              aria-pressed={potIndex === i}
              className={potIndex === i ? 'on' : undefined}
              onClick={() => dispatch({ type: 'T38', patch: { potIndex: i } })}
            >
              {p.name}
              {p.grams > 0 && `, ${fmt(p.grams)} g`}
            </button>
          ))}
          <button
            type="button"
            data-action="T38"
            aria-pressed={potIndex === OTHER_POT}
            className={potIndex === OTHER_POT ? 'on' : undefined}
            onClick={() => dispatch({ type: 'T38', patch: { potIndex: OTHER_POT } })}
          >
            Other
          </button>
        </div>
      </div>
      {potIndex === OTHER_POT && (
        <label className="flow-field">
          <span className="flow-label">Container weight (g)</span>
          <input
            type="number"
            step="any"
            inputMode="numeric"
            min={0}
            data-action="T38"
            value={fromNumber(draft.customPot)}
            onChange={(e) =>
              dispatch({ type: 'T38', patch: { customPot: toNumber(e.target.value) } })
            }
          />
        </label>
      )}

      <section className="flow-card" id="weigh-result" aria-live="polite">
        <p className="flow-muted">Cooked food</p>
        {cooked > 0 ? (
          <>
            <p className="flow-big">{fmt(cooked)} g</p>
            <p className="flow-muted">
              {fmt(reading)} g on the scale minus {fmt(pot)} g for the {draftPotName(draft)}
            </p>
            <div className="flow-kv">
              <span>
                Each of {meals} meal{meals === 1 ? '' : 's'}
              </span>
              <span>
                {fmt(cooked / meals)} g, about {fmt(totals.kcal / meals)} kcal
              </span>
            </div>
            <button
              type="button"
              className="flow-link"
              data-action="T40"
              aria-expanded={details}
              onClick={() => setDetails(!details)}
            >
              {details ? 'Hide details' : 'Show details'}
            </button>
            {details && (
              <>
                <div className="flow-kv">
                  <span>Per 100 g cooked</span>
                  <span>{fmt((totals.kcal / cooked) * 100)} kcal</span>
                </div>
                <div className="flow-kv flow-muted">
                  <span>Protein / carbs / fat</span>
                  <span>
                    {oneDecimal((totals.protein / cooked) * 100)} /{' '}
                    {oneDecimal((totals.carbs / cooked) * 100)} /{' '}
                    {oneDecimal((totals.fat / cooked) * 100)} g
                  </span>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <p className="flow-big">– g</p>
            {weighError && !weighError.ok ? (
              <ErrorMessage message={weighError.message} />
            ) : (
              <p className="flow-muted">Enter the scale reading to see the cooked weight.</p>
            )}
          </>
        )}
      </section>

      <footer className="flow-foot">
        <ErrorMessage message={state.ui.errors.save} />
        <button
          type="button"
          className="flow-primary"
          data-action="T41"
          disabled={!!reason || weighFailed}
          aria-describedby={reason ? 'save-reason' : undefined}
          onClick={() => dispatch({ type: 'T41', id: `batch-${systemClock().getTime()}`, today })}
        >
          Save batch
        </button>
        {reason && (
          <p className="flow-reason" id="save-reason">
            {reason}
          </p>
        )}
      </footer>
    </main>
  );
}
