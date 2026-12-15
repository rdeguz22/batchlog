import { useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { fmt, longDate, percentOf, shortDate } from '../components/format';
import { Gauge } from '../components/Gauge';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { ProgressBar } from '../components/ProgressBar';
import { useToday } from '../hooks/useToday';
import { LOG_METHODS } from '../model/logMethods';
import { applyPreset } from '../model/macros';
import { closedSummary, gramsLeft, percentLeft } from '../model/nutrition';
import { fromDateKey, plannedEnd } from '../model/schedule';
import { dailyTotals, entriesOn, weeklyTotals, type WeekTotals } from '../model/totals';
import type { Batch, LogEntry } from '../model/types';
import type { ScreenProps } from './types';
import './SummaryScreen.css';

const MACROS = [
  { key: 'protein', label: 'Protein' },
  { key: 'carbs', label: 'Carbs' },
  { key: 'fat', label: 'Fat' },
] as const;

const weekday = (date: string, style: 'short' | 'long') =>
  fromDateKey(date).toLocaleDateString('en-US', { weekday: style });

// S10 Summary (F52, F53, F59): today against the goal, this week, today's portions, and every
// batch. Edit goal (T53) and Log other food (T54) return here when they're done.
export function SummaryScreen({ state, dispatch }: ScreenProps) {
  const today = useToday();
  const { batches, log } = state.data;
  const goal = state.data.goal ?? applyPreset('Cut'); // same fallback as Home; setup always saves one
  const eaten = dailyTotals(log, today);
  const portions = entriesOn(log, today);
  const week = weeklyTotals(log, today, goal.calories);
  const left = goal.calories - eaten.calories;
  // Open batches first (newest first), then closed ones (most recently closed first).
  const ordered = [...batches].sort(
    (a, b) =>
      Number(a.closed) - Number(b.closed) ||
      (b.closedDate ?? b.createdDate).localeCompare(a.closedDate ?? a.createdDate),
  );

  return (
    <main className="summary">
      <header className="summary-header">
        <p className="summary-date">{longDate(today)}</p>
        <Header title="Summary" />
      </header>

      <section className="summary-card" aria-labelledby="today-title">
        <div className="summary-row">
          <h2 id="today-title">Today</h2>
          <button
            type="button"
            className="summary-chip"
            data-action="T53"
            onClick={() => dispatch({ type: 'T53' })}
          >
            <Icon name="target" size={16} /> Edit goal
          </button>
        </div>
        <p className="summary-big">
          {fmt(eaten.calories)} <span>kcal eaten so far</span>
        </p>
        <ProgressBar value={eaten.calories} goal={goal.calories} label="Calories eaten today" />
        <p className="summary-muted">
          of {fmt(goal.calories)} kcal goal ·{' '}
          {left >= 0 ? `${fmt(left)} kcal left` : `${fmt(-left)} kcal over`}
        </p>
        <div className="summary-macros">
          {MACROS.map(({ key, label }) => (
            <div key={key} className={`summary-macro macro-${key}`}>
              <div className="summary-row">
                <span className="summary-macro-name">{label}</span>
                <span className="summary-muted">
                  {fmt(eaten[key])} / {fmt(goal[key])} g
                </span>
              </div>
              <ProgressBar value={eaten[key]} goal={goal[key]} label={`${label} eaten today`} />
            </div>
          ))}
        </div>
      </section>

      <WeekCard week={week} today={today} dailyGoal={goal.calories} />

      <section className="summary-section" aria-labelledby="portions-title">
        <div className="summary-row">
          <h2 id="portions-title">Today’s portions</h2>
          <button
            type="button"
            className="summary-chip"
            data-action="T54"
            onClick={() => dispatch({ type: 'T54' })}
          >
            <Icon name="plus" size={16} strokeWidth={2.2} /> Log other food
          </button>
        </div>
        {portions.length === 0 ? (
          <p className="summary-card summary-empty">
            Nothing logged yet today. Log a portion from a batch, or add other food.
          </p>
        ) : (
          <ul className="summary-card summary-list">
            {portions.map((e) => (
              <PortionRow key={e.id} entry={e} batches={batches} />
            ))}
          </ul>
        )}
      </section>

      <section className="summary-section" aria-labelledby="batches-title">
        <h2 id="batches-title">Your batches</h2>
        {ordered.length === 0 ? (
          <p className="summary-card summary-empty">
            No batches yet. Start one from the New batch tab.
          </p>
        ) : (
          <ul className="summary-card summary-list">
            {ordered.map((b) => (
              <li key={b.id}>
                <BatchRow
                  batch={b}
                  log={log}
                  onOpen={() => dispatch({ type: b.closed ? 'T52' : 'T51', batchId: b.id })}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomNav screen={state.ui.screen} dispatch={dispatch} />
    </main>
  );
}

// F52: each portion with its time, what it was, how it was logged, and its calories.
function PortionRow({ entry, batches }: { entry: LogEntry; batches: Batch[] }) {
  const batch = batches.find((b) => b.id === entry.batchId);
  const method =
    entry.method === 'other'
      ? entry.grams > 0
        ? `Other food, ${fmt(entry.grams)} g`
        : 'Quick add'
      : `${LOG_METHODS.find((m) => m.id === entry.method)?.label ?? 'Logged'}, ${fmt(entry.grams)} g`;
  const time = new Date(entry.timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return (
    <li className="summary-portion">
      <span className="summary-time">{time}</span>
      <span className="summary-grow">
        <strong>{batch?.name ?? entry.foodName ?? 'Food'}</strong>
        <small>{method}</small>
      </span>
      <span className="summary-kcal">{fmt(entry.calories)} kcal</span>
    </li>
  );
}

// F53: a row per batch. Open batches show what's left and open the Batch screen (T51);
// closed ones show how much got logged and open Closed Batch (T52).
function BatchRow({ batch, log, onOpen }: { batch: Batch; log: LogEntry[]; onOpen: () => void }) {
  const detail = batch.closed
    ? `Closed ${longDate(batch.closedDate ?? batch.createdDate)} · ${closedSummary(batch, log).percentLogged}% logged`
    : `${fmt(Math.max(0, gramsLeft(batch, log)))} g left · ${Math.round(percentLeft(batch, log))}% left`;
  const end = batch.closed ? null : plannedEnd(batch);
  return (
    <button
      type="button"
      className={batch.closed ? 'summary-batch closed' : 'summary-batch'}
      data-action={batch.closed ? 'T52' : 'T51'}
      onClick={onOpen}
    >
      <span className="summary-batch-top">
        <span className="summary-grow">
          <strong>{batch.name}</strong>
          <small>{detail}</small>
          {end && <small>Planned through {shortDate(end)}</small>}
        </span>
        <span className="summary-view">
          View summary <Icon name="chevronRight" size={16} />
        </span>
      </span>
      {batch.closed ? (
        <span className="summary-logged">
          <span style={{ width: `${closedSummary(batch, log).percentLogged}%` }} />
        </span>
      ) : (
        <Gauge percentLeft={percentLeft(batch, log)} />
      )}
    </button>
  );
}

// F59: calories this week against 7 × the daily goal, with a column per day. Tapping,
// hovering or focusing a day shows its total in the readout above the chart (the tooltip),
// and "Show as table" lists every day, so no value depends on the chart alone.
function WeekCard({
  week,
  today,
  dailyGoal,
}: {
  week: WeekTotals;
  today: string;
  dailyGoal: number;
}) {
  // Tapping or focusing a day pins it; hovering only previews until the pointer leaves.
  const [picked, setPicked] = useState(today);
  const [hovered, setHovered] = useState<string | null>(null);
  const shown = hovered ?? picked;
  const day = week.days.find((d) => d.date === shown) ?? week.days[0];
  // Headroom above the tallest column or the goal line, whichever is higher.
  const top = Math.max(dailyGoal, ...week.days.map((d) => d.calories)) * 1.15;
  const goalAt = percentOf(dailyGoal, top);

  return (
    <section className="summary-card" aria-labelledby="week-title">
      <div className="summary-row">
        <h2 id="week-title">This week</h2>
        <span className="summary-muted">Mon–Sun</span>
      </div>
      <p className="summary-big">
        {fmt(week.eaten)} <span>of {fmt(week.target)} kcal</span>
      </p>
      <p className="summary-muted">
        {week.over > 0
          ? `${fmt(week.over)} kcal over this week’s goal`
          : `${fmt(week.left)} kcal left for the week`}
      </p>

      <figure className="week-chart">
        <p className="week-readout" aria-live="polite">
          <strong>{fmt(day.calories)} kcal</strong> on {weekday(day.date, 'long')}
          {day.date === today && ' (today)'}
        </p>
        <div className="week-plot" onPointerLeave={() => setHovered(null)}>
          <div className="week-goal" style={{ bottom: `${goalAt}%` }} aria-hidden="true" />
          {week.days.map((d) => (
            <button
              key={d.date}
              type="button"
              className={['week-day', d.date === today && 'today', d.date > today && 'future']
                .filter(Boolean)
                .join(' ')}
              data-action="week-day"
              aria-pressed={d.date === picked}
              onClick={() => setPicked(d.date)}
              onFocus={() => setPicked(d.date)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(d.date)}
            >
              <span className="week-track">
                <span className="week-bar" style={{ height: `${percentOf(d.calories, top)}%` }} />
              </span>
              {/* Read as "Mon, 2,400 kcal": the name starts with what's shown (WCAG 2.5.3). */}
              <span className="week-label">{weekday(d.date, 'short')}</span>
              <span className="sr-only">, {fmt(d.calories)} kcal</span>
            </button>
          ))}
        </div>
        <p className="week-key">
          <span className="week-key-line" aria-hidden="true" /> Daily goal, {fmt(dailyGoal)} kcal
        </p>
        <details className="week-table">
          <summary>Show as table</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Eaten</th>
              </tr>
            </thead>
            <tbody>
              {week.days.map((d) => (
                <tr key={d.date}>
                  <th scope="row">{weekday(d.date, 'long')}</th>
                  <td>{fmt(d.calories)} kcal</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </figure>
    </section>
  );
}
