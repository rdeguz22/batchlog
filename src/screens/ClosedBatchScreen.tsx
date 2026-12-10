import { fmt, longDate, shortDate } from '../components/format';
import { TopBar } from '../components/TopBar';
import { LOG_METHODS } from '../model/logMethods';
import { closedSummary } from '../model/nutrition';
import type { ScreenProps } from './types';
import './batchFlow.css';

// S9 Closed Batch (F49–F51): how much of what was cooked got logged.
export function ClosedBatchScreen({ state, dispatch }: ScreenProps) {
  const batch = state.data.batches.find((b) => b.id === state.ui.openBatchId);
  const done = (
    <footer className="flow-foot">
      <button
        type="button"
        className="flow-primary"
        data-action="T50"
        onClick={() => dispatch({ type: 'T50' })}
      >
        Done
      </button>
    </footer>
  );
  if (!batch) {
    return (
      <main className="flow">
        <TopBar title="Closed batch" />
        <p className="flow-muted">This batch isn’t on this device anymore.</p>
        {done}
      </main>
    );
  }

  const s = closedSummary(batch, state.data.log);
  const portions = state.data.log
    .filter((e) => e.batchId === batch.id)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const message = s.closeMatch
    ? 'That’s a close match between what you cooked and what you logged.'
    : `${s.message[0].toUpperCase()}${s.message.slice(1)}. Worth checking for a missed meal.`;

  return (
    <main className="flow">
      <TopBar
        title={batch.name}
        subtitle={batch.closedDate ? `Closed ${longDate(batch.closedDate)}` : undefined}
      />

      <section className="flow-card" aria-label="Batch summary">
        <p className="flow-muted">Batch closed</p>
        <p className="flow-big">{s.percentLogged}% logged</p>
        <div
          className="flow-bar"
          role="progressbar"
          aria-label="Percent logged"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={s.percentLogged}
        >
          <div style={{ width: `${s.percentLogged}%` }} />
        </div>
        <div className="flow-kv">
          <span>Cooked</span>
          <span>{fmt(s.cooked)} g</span>
        </div>
        <div className="flow-kv">
          <span>Logged</span>
          <span>{fmt(s.logged)} g</span>
        </div>
        <div className="flow-kv">
          <span>Unlogged</span>
          <span>
            {fmt(s.unlogged)} g ({s.percentUnlogged}%)
          </span>
        </div>
        <p className={s.closeMatch ? 'flow-ok' : 'flow-muted'}>{message}</p>
      </section>

      <h2 className="flow-section">Portions from this batch</h2>
      <div className="flow-card flow-tight">
        {portions.length === 0 ? (
          <p className="flow-muted">None logged.</p>
        ) : (
          <ul className="flow-list">
            {portions.map((e) => (
              <li key={e.id} className="flow-row">
                <div className="flow-grow">
                  <p>{shortDate(new Date(e.timestamp))}</p>
                  <p className="flow-muted">
                    {LOG_METHODS.find((m) => m.id === e.method)?.label ?? 'Other'}
                  </p>
                </div>
                <span>
                  {fmt(e.grams)} g, {fmt(e.calories)} kcal
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {done}
    </main>
  );
}
