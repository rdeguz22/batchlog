import { useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { Gauge } from '../components/Gauge';
import { Header } from '../components/Header';
import { useToday } from '../hooks/useToday';
import { HOME_EXAMPLES, copyHomeDraft, exampleTotals, homeDailyTotals } from '../model/HomeData';
import { applyPreset } from '../model/macros';
import { gramsLeft } from '../model/nutrition';
import { fromDateKey } from '../model/schedule';
import type { ScreenProps } from './types';
import './HomeScreen.css';

const format = (number: number) => Math.round(number).toLocaleString('en-US');
const percent = (value: number, goal: number) =>
  goal > 0 ? Math.max(0, Math.min(100, (value / goal) * 100)) : 0;

function ProgressBar({ value, goal, label }: { value: number; goal: number; label: string }) {
  return (
    <div
      className="home-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent(value, goal))}
      aria-valuetext={`${format(value)} of ${format(goal)}`}
    >
      <div style={{ width: `${percent(value, goal)}%` }} />
    </div>
  );
}

// S4 Home. All persistent changes and navigation go through the reducer.
export function HomeScreen({ state, dispatch }: ScreenProps) {
  const [showMacros, setShowMacros] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const today = useToday();
  const { batches, log } = state.data;
  const goal = state.data.goal ?? applyPreset('Cut');
  const eaten = homeDailyTotals(log, today);
  const fridge = batches.filter((batch) => !batch.closed);
  const recents = [...batches]
    .sort((a, b) => b.createdDate.localeCompare(a.createdDate))
    .slice(0, 5);
  const macros = [
    { label: 'Protein', value: eaten.protein, goal: goal.protein },
    { label: 'Carbs', value: eaten.carbs, goal: goal.carbs },
    { label: 'Fat', value: eaten.fat, goal: goal.fat },
  ];
  const dateLabel = fromDateKey(today).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <main className="batch-home">
      <header className="home-header">
        <div>
          <p className="home-date">{dateLabel}</p>
          <Header title="Today" />
        </div>
        <button
          type="button"
          className="home-menu-button"
          aria-label="More options"
          aria-expanded={showMenu}
          aria-controls={showMenu ? 'home-menu' : undefined}
          onClick={() => {
            setShowMenu(!showMenu);
            setConfirmReset(false);
          }}
        >
          ···
        </button>
        {showMenu && (
          <div className="home-menu" id="home-menu">
            {confirmReset ? (
              <div role="alertdialog" aria-labelledby="reset-title" className="home-reset">
                <p id="reset-title">
                  <strong>Erase everything?</strong>
                </p>
                <p className="home-muted">
                  Your goal, batches, logged portions and containers are deleted from this device.
                  This can’t be undone.
                </p>
                <button type="button" onClick={() => setConfirmReset(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="home-danger"
                  data-action="T64"
                  onClick={() => dispatch({ type: 'T64' })}
                >
                  Erase all
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmReset(true)}>
                Reset all data
              </button>
            )}
          </div>
        )}
      </header>

      <section className="home-card" aria-label="Today's calorie progress">
        <div className="home-calorie-top">
          <div className="home-calorie-copy">
            <p className="home-muted">Eaten so far today</p>
            <p className="home-calories">
              <strong>{format(eaten.calories)}</strong>{' '}
              <span>of {format(goal.calories)} kcal goal</span>
            </p>
          </div>
          <button
            type="button"
            className="home-pill"
            data-action="T17"
            aria-expanded={showMacros}
            aria-controls={showMacros ? 'home-macros' : undefined}
            onClick={() => {
              setShowMacros(!showMacros);
              dispatch({ type: 'T17' });
            }}
          >
            Macros <span aria-hidden="true">{showMacros ? '⌃' : '⌄'}</span>
          </button>
        </div>
        <ProgressBar value={eaten.calories} goal={goal.calories} label="Calories eaten today" />
        {showMacros && (
          <div className="home-macros" id="home-macros">
            {macros.map((macro) => (
              <div key={macro.label} className="home-macro">
                <div className="home-spread">
                  <span>{macro.label}</span>
                  <span className="home-muted">
                    {format(macro.value)} / {format(macro.goal)} g
                  </span>
                </div>
                <ProgressBar value={macro.value} goal={macro.goal} label={macro.label} />
              </div>
            ))}
            <button
              type="button"
              className="home-text-button"
              data-action="T25"
              onClick={() => dispatch({ type: 'T25' })}
            >
              What are macros?
            </button>
          </div>
        )}
        <div className="home-card-actions">
          <button
            type="button"
            className="home-text-button"
            data-action="T21"
            onClick={() => dispatch({ type: 'T21' })}
          >
            Edit daily goal
          </button>
          <button
            type="button"
            className="home-pill"
            data-action="T22"
            onClick={() => dispatch({ type: 'T22' })}
          >
            ＋ Log other food
          </button>
        </div>
      </section>

      <button
        type="button"
        className="wide home-new"
        data-action="T18"
        onClick={() => dispatch({ type: 'T18' })}
      >
        ＋ Start a new batch
      </button>

      <section className="home-section" aria-labelledby="fridge-title">
        <h2 id="fridge-title">In your fridge</h2>
        {fridge.length === 0 ? (
          <div className="home-card home-empty">
            <h3>Nothing in the fridge</h3>
            <p className="home-muted">Start a batch on prep day and log from it all week.</p>
            {batches.length === 0 && (
              <button
                type="button"
                className="home-text-button"
                data-action="T62"
                onClick={() => dispatch({ type: 'T62', today })}
              >
                ϟ Load demo data
              </button>
            )}
          </div>
        ) : (
          fridge.map((batch) => {
            const left = gramsLeft(batch, log);
            const remaining = percent(left, batch.cookedWeight);
            return (
              <button
                type="button"
                className="home-card home-batch"
                key={batch.id}
                data-action="T19"
                onClick={() => dispatch({ type: 'T19', batchId: batch.id })}
              >
                <div className="home-spread">
                  <strong>{batch.name}</strong>
                  <span aria-hidden="true">→</span>
                </div>
                <span className="home-muted">
                  {format(left)} g remaining · {Number(remaining.toFixed(1))}% left
                </span>
                <Gauge percentLeft={remaining} />
              </button>
            );
          })
        )}
      </section>

      <section className="home-section" aria-labelledby="recent-title">
        <h2 id="recent-title">
          {batches.length === 0 ? 'Start from an example' : 'Recent batches'}
        </h2>
        <div className="home-examples">
          {batches.length === 0
            ? HOME_EXAMPLES.map((example) => (
                <button
                  type="button"
                  className="home-example"
                  key={example.name}
                  data-action="T20"
                  onClick={() => dispatch({ type: 'T20', draft: copyHomeDraft(example) })}
                >
                  <span>
                    <strong>{example.name}</strong>
                    <small>
                      {example.ingredients.length} ingredients, about{' '}
                      {format(exampleTotals(example.ingredients).kcal)} kcal estimated
                    </small>
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              ))
            : recents.map((batch) => (
                <button
                  type="button"
                  className="home-example"
                  key={batch.id}
                  data-action="T20"
                  onClick={() => dispatch({ type: 'T20', draft: copyHomeDraft(batch) })}
                >
                  <span>
                    <strong>{batch.name}</strong>
                    <small>
                      Made{' '}
                      {fromDateKey(batch.createdDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      · Reuse batch
                    </small>
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              ))}
        </div>
      </section>
      <BottomNav screen={state.ui.screen} dispatch={dispatch} />
    </main>
  );
}
