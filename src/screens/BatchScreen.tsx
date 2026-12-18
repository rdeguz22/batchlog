import { useCallback, useState } from 'react';
import { ErrorMessage } from '../components/ErrorMessage';
import { fmt, longDate, oneDecimal, shortDate, toNumber } from '../components/format';
import { Gauge } from '../components/Gauge';
import { Icon } from '../components/Icon';
import { TopBar } from '../components/TopBar';
import { UndoNotice } from '../components/UndoNotice';
import { useToday } from '../hooks/useToday';
import { useUndoShortcut } from '../hooks/useUndoShortcut';
import { systemClock } from '../model/clock';
import { capacity, LOG_METHODS, type LogTab } from '../model/logMethods';
import {
  allLogged,
  closedSummary,
  gramsLeft,
  percentLeft,
  portionValues,
  suggestedPortion,
} from '../model/nutrition';
import { plannedEnd } from '../model/schedule';
import type { Batch, Container, LogEntry } from '../model/types';
import type { Action } from '../state/appReducer';
import type { ScreenProps } from './types';
import './batchFlow.css';

// S8 Batch (F42–F49). Logging by weight, by container, or by weighing what's left all send
// T44; the reducer picks the matching strategy, and Undo (T46) removes that one entry.
export function BatchScreen({ state, dispatch }: ScreenProps) {
  const { data, ui } = state;
  const batch = data.batches.find((b) => b.id === ui.openBatchId);
  // Ctrl+Z / ⌘Z does what the Undo button on the Portion logged card does (T46); Ctrl+Y /
  // ⌘⇧Z logs that portion again (T68).
  const undo = useCallback(() => dispatch({ type: 'T46' }), [dispatch]);
  const redo = useCallback(() => dispatch({ type: 'T68' }), [dispatch]);
  useUndoShortcut(ui.lastLoggedId ? undo : null, ui.undone?.kind === 'portion' ? redo : null);
  // "Not yet" on the offer to close; it comes back the next time the batch is opened.
  const [keepOpen, setKeepOpen] = useState(false);
  const done = (
    <footer className="flow-foot">
      <button
        type="button"
        className="flow-primary"
        data-action="T49"
        onClick={() => dispatch({ type: 'T49' })}
      >
        Done
      </button>
    </footer>
  );

  if (!batch || batch.closed) {
    return (
      <main className="flow">
        <TopBar title="Batch" />
        <p className="flow-muted">
          {batch ? 'This batch is closed.' : 'This batch isn’t on this device anymore.'}
        </p>
        {done}
      </main>
    );
  }

  const left = gramsLeft(batch, data.log);
  const pct = percentLeft(batch, data.log);
  const low = pct <= 10;
  const last = data.log.find((e) => e.id === ui.lastLoggedId);
  const end = plannedEnd(batch);
  const finished = allLogged(batch, data.log) && !keepOpen;

  return (
    <main className="flow">
      <TopBar
        title={batch.name}
        subtitle={
          <>
            Made {longDate(batch.createdDate)}, {fmt(batch.cookedWeight)} g cooked
            {end && (
              <>
                <br />
                Planned through {shortDate(end)}
              </>
            )}
          </>
        }
        left={
          <button
            type="button"
            className="flow-back icon-button"
            data-action="T49"
            aria-label="Back"
            onClick={() => dispatch({ type: 'T49' })}
          >
            <Icon name="back" />
          </button>
        }
      />

      {last ? (
        <section className="flow-card flow-highlight" role="status" aria-label="Portion logged">
          <div className="flow-row">
            <span className="flow-check">
              <Icon name="check" size={16} strokeWidth={2.6} />
            </span>
            <strong className="flow-grow">Portion logged</strong>
            <span className="flow-pill">
              {fmt(last.grams)} g, {fmt(last.calories)} kcal
            </span>
          </div>
          <p className="flow-muted">Left in batch</p>
          <Gauge percentLeft={pct} />
          <div className="flow-row">
            <span className="flow-muted flow-grow">
              {fmt(left)} g, {Math.round(pct)}%
            </span>
            <button
              type="button"
              className="flow-small"
              data-action="T46"
              onClick={() => dispatch({ type: 'T46' })}
            >
              <Icon name="undo" size={16} /> Undo
            </button>
          </div>
        </section>
      ) : (
        <>
          {ui.undone?.kind === 'portion' && (
            <UndoNotice
              message={`Took back ${fmt(ui.undone.entry.grams)} g.`}
              action="T68"
              verb="Redo"
              onUndo={redo}
            />
          )}
          <LeftCard batch={batch} left={left} pct={pct} low={low} />
        </>
      )}

      {finished ? (
        <FinishedCard batch={batch} onKeepOpen={() => setKeepOpen(true)} dispatch={dispatch} />
      ) : (
        // A successful log or save remounts its form, which clears the fields.
        <LogPortionCard
          key={ui.lastLoggedId ?? 'none'}
          batch={batch}
          log={data.log}
          left={left}
          tab={ui.logTab}
          containers={data.containers}
          selectedContainer={ui.selectedContainer}
          error={ui.errors.portion}
          containerError={ui.errors.container}
          notice={ui.notice}
          dispatch={dispatch}
        />
      )}

      {!finished && <CloseSection batch={batch} log={data.log} low={low} dispatch={dispatch} />}

      {done}
    </main>
  );
}

function LeftCard({
  batch,
  left,
  pct,
  low,
}: {
  batch: Batch;
  left: number;
  pct: number;
  low: boolean;
}) {
  const per100 = portionValues(batch, 100);
  return (
    <section className="flow-card" aria-label="Left in batch">
      <div className="flow-row">
        <p className="flow-muted flow-grow">Left in batch</p>
        {!low && <p className="flow-muted">{Math.round(pct)}%</p>}
      </div>
      <p className="flow-big">{fmt(left)} g</p>
      <Gauge percentLeft={pct} />
      <p className="flow-muted">
        Per 100 g: {fmt(per100.kcal)} kcal, P {oneDecimal(per100.protein)}, C{' '}
        {oneDecimal(per100.carbs)}, F {oneDecimal(per100.fat)}
      </p>
    </section>
  );
}

function LogPortionCard({
  batch,
  log,
  left,
  tab,
  containers,
  selectedContainer,
  error,
  containerError,
  notice,
  dispatch,
}: {
  batch: Batch;
  log: LogEntry[];
  left: number;
  tab: LogTab;
  containers: Container[];
  selectedContainer: string | null;
  error?: string;
  containerError?: string;
  notice: string | null;
  dispatch: (a: Action) => void;
}) {
  const [grams, setGrams] = useState('');
  const [leftNow, setLeftNow] = useState('');
  // F48: saving a container lives in the Container tab. With none saved, the form is all the
  // tab shows; afterwards it's behind "Save another container", and closes once one is saved.
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState(containers.length);
  if (containers.length !== saved) {
    setSaved(containers.length);
    setAdding(false);
  }
  const saving = tab === 'container' && (containers.length === 0 || adding);
  const method = LOG_METHODS.find((m) => m.id === tab)!;
  const suggestion = suggestedPortion(batch, log);
  const container = containers.find((c) => c.name === selectedContainer);

  // F43: the live preview while typing (I4). Only the tap on Log portion changes data.
  const values = (g: number) => {
    const v = portionValues(batch, g);
    return `${fmt(v.kcal)} kcal, ${fmt(v.protein)} g protein, ${fmt(v.carbs)} g carbs, ${fmt(v.fat)} g fat`;
  };
  const preview = (g: number) => `${fmt(g)} g is ${values(g)}.`;

  const logIt = () =>
    dispatch({
      type: 'T44',
      method: tab,
      grams: toNumber(grams),
      containerName: selectedContainer,
      leftNow: toNumber(leftNow),
      now: systemClock().toISOString(),
    });

  let body;
  if (saving) {
    body = (
      <>
        <ContainerForm error={containerError} dispatch={dispatch} />
        {containers.length > 0 && (
          <button
            type="button"
            className="flow-link"
            data-action="container-cancel"
            onClick={() => setAdding(false)}
          >
            Cancel
          </button>
        )}
      </>
    );
  } else if (tab === 'container') {
    body = (
      <>
        <div className="flow-chips" role="group" aria-label="Saved containers">
          {containers.map((c) => (
            <button
              key={c.name}
              type="button"
              data-action="T43"
              aria-pressed={c.name === selectedContainer}
              className={c.name === selectedContainer ? 'on' : undefined}
              onClick={() => dispatch({ type: 'T43', tab: 'container', container: c.name })}
            >
              {c.name}, {fmt(capacity(c))} g
            </button>
          ))}
        </div>
        <p className="flow-muted" aria-live="polite">
          {container
            ? `A full ${container.name} holds ${fmt(capacity(container))} g: ${values(capacity(container))}.`
            : 'Pick the container you filled.'}
        </p>
        {notice && (
          <p className="flow-ok" role="status">
            {notice}
          </p>
        )}
        <button
          type="button"
          className="text-button"
          data-action="container-new"
          onClick={() => setAdding(true)}
        >
          <Icon name="plus" size={16} /> Save another container
        </button>
      </>
    );
  } else if (tab === 'weighRest') {
    const now = toNumber(leftNow);
    const eaten = left - now;
    body = (
      <>
        <label className="flow-field">
          <span className="flow-label">What’s left now weighs (g)</span>
          <input
            type="number"
            step="any"
            inputMode="numeric"
            min={0}
            value={leftNow}
            onChange={(e) => setLeftNow(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && logIt()}
          />
        </label>
        <p className="flow-muted" aria-live="polite">
          {now >= 0 && eaten > 0
            ? `That logs ${fmt(eaten)} g: ${values(eaten)}.`
            : `Weigh it without the pot. ${fmt(left)} g was left before this portion.`}
        </p>
      </>
    );
  } else {
    const g = toNumber(grams);
    body = (
      <>
        <label className="flow-field">
          <span className="flow-label">Portion weight (g)</span>
          <input
            type="number"
            step="any"
            inputMode="numeric"
            min={1}
            value={grams}
            onChange={(e) => setGrams(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && logIt()}
          />
        </label>
        {/* A suggestion, never a default: it fills the field only when tapped (mixed initiative). */}
        {suggestion && (
          <div className="flow-row">
            <span className="flow-muted flow-grow">
              Suggested: what’s left ÷ {suggestion.mealsLeft} meal
              {suggestion.mealsLeft === 1 ? '' : 's'} left
            </span>
            <button
              type="button"
              className="flow-small"
              data-action="portion-suggest"
              aria-pressed={g === suggestion.grams}
              onClick={() => setGrams(String(suggestion.grams))}
            >
              Use {fmt(suggestion.grams)} g
            </button>
          </div>
        )}
        <p className="flow-muted" aria-live="polite">
          {g > 0 ? preview(g) : 'Type the weight on the scale.'}
        </p>
      </>
    );
  }

  return (
    <section className="flow-card" aria-labelledby="log-title">
      <h2 id="log-title" className="flow-card-title">
        Log a portion
      </h2>
      <div className="flow-tabs" role="tablist" aria-label="How to log">
        {LOG_METHODS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={tab === m.id}
            className={tab === m.id ? 'on' : undefined}
            data-action="T43"
            onClick={() => dispatch({ type: 'T43', tab: m.id })}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="flow-note">
        {saving
          ? 'Weigh a container empty, then full of this batch. Next time, log it without the scale.'
          : method.helper}
      </p>
      {body}
      {!saving && (
        <>
          <ErrorMessage message={error} />
          <button type="button" className="flow-primary" data-action="T44" onClick={logIt}>
            Log portion
          </button>
        </>
      )}
    </section>
  );
}

// F48: weigh a container empty and full once, then log it without the scale. Shown inside the
// Container tab; a successful save adds the container, selects it, and closes the form.
function ContainerForm({ error, dispatch }: { error?: string; dispatch: (a: Action) => void }) {
  const [name, setName] = useState('');
  const [empty, setEmpty] = useState('');
  const [full, setFull] = useState('');
  const holds = toNumber(full) - toNumber(empty);

  return (
    <div className="flow-form" role="group" aria-labelledby="container-title">
      <h3 id="container-title" className="flow-label">
        Save a container
      </h3>
      <label className="flow-field">
        <span className="flow-label">Name</span>
        <input
          value={name}
          placeholder="Glass box, 1 L"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="flow-grid2">
        <label className="flow-field">
          <span className="flow-label">Empty (g)</span>
          <input
            type="number"
            step="any"
            inputMode="numeric"
            min={1}
            value={empty}
            onChange={(e) => setEmpty(e.target.value)}
          />
        </label>
        <label className="flow-field">
          <span className="flow-label">Full (g)</span>
          <input
            type="number"
            step="any"
            inputMode="numeric"
            min={1}
            value={full}
            onChange={(e) => setFull(e.target.value)}
          />
        </label>
      </div>
      <div className="flow-row">
        <span className="flow-muted flow-grow" aria-live="polite">
          Holds {holds > 0 ? `${fmt(holds)} g` : '– g'}
        </span>
        <button
          type="button"
          className="flow-small"
          data-action="T47"
          onClick={() =>
            dispatch({
              type: 'T47',
              container: { name, emptyWeight: toNumber(empty), fullWeight: toNumber(full) },
            })
          }
        >
          Save container
        </button>
      </div>
      <ErrorMessage message={error} />
    </div>
  );
}

// When everything is logged, the app proposes closing instead of waiting to be asked
// (propose, but don't act unless told). "Not yet" keeps it open; closing still can't be undone,
// so the proposal itself is the one question asked.
function FinishedCard({
  batch,
  onKeepOpen,
  dispatch,
}: {
  batch: Batch;
  onKeepOpen: () => void;
  dispatch: (a: Action) => void;
}) {
  const today = useToday();
  return (
    <section className="flow-card flow-warn" aria-labelledby="finished-title">
      <h2 id="finished-title" className="flow-card-title">
        All logged. Close {batch.name}?
      </h2>
      <p className="flow-muted">
        Closing shows how much of what you cooked got logged. It moves out of your fridge and can’t
        be reopened.
      </p>
      <div className="flow-grid2">
        <button type="button" data-action="close-later" onClick={onKeepOpen}>
          Not yet
        </button>
        <button
          type="button"
          className="flow-danger"
          data-action="T48"
          onClick={() => dispatch({ type: 'T48', today })}
        >
          Close batch
        </button>
      </div>
    </section>
  );
}

// F49: a Close batch card at 10% or less left; above that, a smaller "close early" link.
// Closing can't be undone, so it asks once before sending T48.
function CloseSection({
  batch,
  log,
  low,
  dispatch,
}: {
  batch: Batch;
  log: LogEntry[];
  low: boolean;
  dispatch: (a: Action) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const today = useToday();
  const s = closedSummary(batch, log);

  if (confirming) {
    return (
      <section className="flow-card flow-warn" role="alertdialog" aria-labelledby="confirm-title">
        <h2 id="confirm-title" className="flow-card-title">
          Close {batch.name}?
        </h2>
        <p className="flow-muted">
          It moves out of your fridge and can’t be reopened. {fmt(s.unlogged)} g is still unlogged.
        </p>
        <div className="flow-grid2">
          <button type="button" data-action="close-cancel" onClick={() => setConfirming(false)}>
            Keep it open
          </button>
          <button
            type="button"
            className="flow-danger"
            data-action="T48"
            onClick={() => dispatch({ type: 'T48', today })}
          >
            Close batch
          </button>
        </div>
      </section>
    );
  }

  if (!low) {
    return (
      <button
        type="button"
        className="flow-link flow-center"
        data-action="close-ask"
        onClick={() => setConfirming(true)}
      >
        Close this batch early
      </button>
    );
  }

  return (
    <section className="flow-card flow-warn" aria-labelledby="close-title">
      <h2 id="close-title" className="flow-card-title">
        Close batch
      </h2>
      <p className="flow-muted">
        {s.unlogged > 0
          ? `Only ${Math.round(100 - s.percentLogged)}% is left. Close it once the last portion is logged.`
          : 'Everything is logged. Close it to see how the batch went.'}
      </p>
      <div className="flow-kv">
        <span>Cooked</span>
        <span>{fmt(s.cooked)} g</span>
      </div>
      <div className="flow-kv">
        <span>Logged</span>
        <span>{fmt(s.logged)} g</span>
      </div>
      <div className="flow-kv">
        <span>Left unlogged</span>
        <span>{fmt(s.unlogged)} g</span>
      </div>
      <button type="button" data-action="close-ask" onClick={() => setConfirming(true)}>
        Close batch
      </button>
    </section>
  );
}
