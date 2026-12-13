import { useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { Gauge } from '../components/Gauge';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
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

// The hero ring, as in most calorie trackers: what's left in the middle, eaten and goal on
// either side. Going over is shown plainly, not in red (adherence-neutral, like MacroFactor).
function CalorieRing({ eaten, goal }: { eaten: number; goal: number }) {
  const r = 51;
  const circumference = 2 * Math.PI * r;
  const filled = (percent(eaten, goal) / 100) * circumference;
  const left = goal - eaten;
  return (
    <div className="home-ring-row">
      <div className="home-ring-stat">
        <strong>{format(eaten)}</strong>
        <span>Eaten</span>
      </div>
      <div
        className="home-ring"
        role="progressbar"
        aria-label="Calories eaten today"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent(eaten, goal))}
        aria-valuetext={`${format(eaten)} of ${format(goal)}`}
      >
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className="home-ring-track" cx="60" cy="60" r={r} />
          {/* At 0 a round cap would still draw a dot, so the fill only appears once something's eaten. */}
          {filled > 0 && (
            <circle
              className="home-ring-fill"
              cx="60"
              cy="60"
              r={r}
              strokeDasharray={`${filled} ${circumference}`}
            />
          )}
        </svg>
        <div className="home-ring-label">
          <strong>{format(Math.abs(left))}</strong>
          <span>{left >= 0 ? 'kcal left' : 'kcal over'}</span>
        </div>
      </div>
      <div className="home-ring-stat">
        <strong>{format(goal)}</strong>
        <span>Goal</span>
      </div>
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
          className="icon-button home-menu-button"
          aria-label="More options"
          aria-expanded={showMenu}
          aria-controls={showMenu ? 'home-menu' : undefined}
          onClick={() => {
            setShowMenu(!showMenu);
            setConfirmReset(false);
          }}
        >
          <Icon name="more" size={20} />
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
                <div className="home-reset-actions">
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
              </div>
            ) : (
              <button
                type="button"
                className="home-menu-item"
                onClick={() => setConfirmReset(true)}
              >
                <Icon name="trash" size={18} />
                Reset all data
              </button>
            )}
          </div>
        )}
      </header>

      <section className="home-hero" aria-label="Today's calorie progress">
        <div className="home-calorie-top">
          <div className="home-calorie-copy">
            <h2>Calories</h2>
            <p className="home-hero-muted">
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
            Macros <Icon name={showMacros ? 'chevronUp' : 'chevronDown'} size={16} />
          </button>
        </div>
        <CalorieRing eaten={eaten.calories} goal={goal.calories} />
        {showMacros && (
          <div className="home-macros" id="home-macros">
            <div className="home-macro-grid">
              {macros.map((macro) => (
                <div key={macro.label} className="home-macro">
                  <span>{macro.label}</span>
                  <ProgressBar value={macro.value} goal={macro.goal} label={macro.label} />
                  <span className="home-hero-muted">
                    {format(macro.value)} / {format(macro.goal)} g
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="home-hero-link"
              data-action="T25"
              onClick={() => dispatch({ type: 'T25' })}
            >
              <Icon name="info" size={16} /> What are macros?
            </button>
          </div>
        )}
      </section>

      <div className="home-quick">
        <button
          type="button"
          className="home-tile"
          data-action="T22"
          onClick={() => dispatch({ type: 'T22' })}
        >
          <span className="home-tile-icon tile-food">
            <Icon name="apple" size={20} />
          </span>
          <span>
            <strong>Log other food</strong>
            <small>Snacks and meals out</small>
          </span>
        </button>
        <button
          type="button"
          className="home-tile"
          data-action="T21"
          onClick={() => dispatch({ type: 'T21' })}
        >
          <span className="home-tile-icon tile-goal">
            <Icon name="target" size={20} />
          </span>
          <span>
            <strong>Edit daily goal</strong>
            <small>{format(goal.calories)} kcal a day</small>
          </span>
        </button>
      </div>

      <button
        type="button"
        className="wide home-new"
        data-action="T18"
        onClick={() => dispatch({ type: 'T18' })}
      >
        <Icon name="plus" size={20} strokeWidth={2.4} /> Start a new batch
      </button>

      <section className="home-section" aria-labelledby="fridge-title">
        <div className="home-section-head">
          <h2 id="fridge-title">In your fridge</h2>
          {fridge.length > 0 && <span className="home-count">{fridge.length}</span>}
        </div>
        {fridge.length === 0 ? (
          <div className="home-card home-empty">
            <span className="home-empty-icon">
              <Icon name="pot" size={26} />
            </span>
            <h3>Nothing in the fridge</h3>
            <p className="home-muted">Start a batch on prep day and log from it all week.</p>
            {batches.length === 0 && (
              <button
                type="button"
                className="home-demo"
                data-action="T62"
                onClick={() => dispatch({ type: 'T62', today })}
              >
                <Icon name="sparkle" size={16} /> Load demo data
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
                  <span className="home-tile-icon tile-batch">
                    <Icon name="pot" size={20} />
                  </span>
                  <span className="home-batch-copy">
                    <strong>{batch.name}</strong>
                    <span className="home-muted">
                      {format(left)} g remaining · {Number(remaining.toFixed(1))}% left
                    </span>
                  </span>
                  <Icon name="chevronRight" size={20} className="home-chevron" />
                </div>
                <Gauge percentLeft={remaining} />
              </button>
            );
          })
        )}
      </section>

      <section className="home-section" aria-labelledby="recent-title">
        <div className="home-section-head">
          <h2 id="recent-title">
            {batches.length === 0 ? 'Start from an example' : 'Recent batches'}
          </h2>
        </div>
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
                  <span className="home-tile-icon tile-example">
                    <Icon name="flame" size={18} />
                  </span>
                  <span className="home-example-copy">
                    <strong>{example.name}</strong>
                    <small>
                      {example.ingredients.length} ingredients, about{' '}
                      {format(exampleTotals(example.ingredients).kcal)} kcal estimated
                    </small>
                  </span>
                  <Icon name="chevronRight" size={20} className="home-chevron" />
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
                  <span className="home-tile-icon tile-example">
                    <Icon name="repeat" size={18} />
                  </span>
                  <span className="home-example-copy">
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
                  <Icon name="chevronRight" size={20} className="home-chevron" />
                </button>
              ))}
        </div>
      </section>
      <BottomNav screen={state.ui.screen} dispatch={dispatch} />
    </main>
  );
}
