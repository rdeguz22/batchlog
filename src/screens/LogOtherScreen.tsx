import { useCallback, useState } from 'react';
import { ErrorMessage } from '../components/ErrorMessage';
import { FoodRow, LabelForm } from '../components/FoodPicker';
import { FoodSearchList } from '../components/FoodSearchList';
import { fmt, toNumber } from '../components/format';
import { Header } from '../components/Header';
import { Icon, type IconName } from '../components/Icon';
import { UndoNotice } from '../components/UndoNotice';
import { useToday } from '../hooks/useToday';
import { useRestoreFocus } from '../hooks/useRestoreFocus';
import { useUndoShortcut } from '../hooks/useUndoShortcut';
import { systemClock } from '../model/clock';
import { allFoods, defaultState } from '../model/foodRepository';
import { otherFoodsOn } from '../model/otherFood';
import { dailyTotals } from '../model/totals';
import type { FoodState } from '../model/types';
import type { ScreenProps } from './types';
import './batchFlow.css';
import './AddIngredientsScreen.css';

type Tab = 'search' | 'label' | 'quick';

const TABS: [Tab, IconName, string][] = [
  ['search', 'search', 'Search'],
  ['label', 'label', 'Label'],
  ['quick', 'flame', 'Quick add'],
];

// S11 Log Other Food (F54–F56). Food eaten outside a batch: weigh one from the list, copy a
// label, or quick add a name and calories. It counts toward today's totals straight away;
// ✕ on a chip (T60) takes it back out, and Done (T61) returns to Home or Summary.
// Laid out like Add Ingredients (S6), and shares its food row and label form.
export function LogOtherScreen({ state, dispatch }: ScreenProps) {
  const [tab, setTab] = useState<Tab>('search');
  const [open, setOpen] = useState<string | null>(null);
  const [states, setStates] = useState<Record<string, FoodState>>({});
  const today = useToday();
  const { customFoods, log, goal } = state.data;
  const { errors, notice, removed, undone } = state.ui;
  const undo = useCallback(() => dispatch({ type: 'T65' }), [dispatch]);
  const redo = useCallback(() => dispatch({ type: 'T69' }), [dispatch]);
  useUndoShortcut(removed?.kind === 'log' ? undo : null, undone?.kind === 'log' ? redo : null);
  const foods = allFoods(customFoods);
  const todays = otherFoodsOn(log, today);
  const eaten = dailyTotals(log, today).calories;
  const loggedBefore = [...new Set(log.filter((e) => !e.batchId).map((e) => e.foodName ?? ''))];

  // A successful log closes the grams row and clears the forms (they remount on a new formKey).
  // Removing a chip, or Undo putting one back, changes the count too but keeps what's typed.
  const restoreFocus = useRestoreFocus();
  const [count, setCount] = useState(log.length);
  const [formKey, setFormKey] = useState(0);
  if (log.length !== count) {
    if (log.length > count && undone?.kind !== 'log') {
      if (open) restoreFocus(open);
      setOpen(null);
      setFormKey(formKey + 1);
    }
    setCount(log.length);
  }

  const now = () => systemClock().toISOString();
  const done = () => dispatch({ type: 'T61' });

  return (
    <main className="flow ai">
      <header className="ai-hdr">
        <button type="button" className="ai-ib" data-action="T61" aria-label="Back" onClick={done}>
          <Icon name="back" size={20} />
        </button>
        <div className="ai-ht">
          <Header title="Log other food" />
          <p className="ai-m">Snacks, meals out, anything not from a batch</p>
        </div>
      </header>

      <div className="ai-pad0">
        <section className="ai-tray" aria-label="Logged today">
          <p className="ai-m">Logged today: {todays.length}</p>
          <div className="ai-chips">
            {todays.length ? (
              todays.map((e) => (
                <span key={e.id} className="ai-tchip">
                  {e.foodName} {e.grams > 0 && `${fmt(e.grams)} g, `}
                  {fmt(e.calories)} kcal
                  <button
                    type="button"
                    data-action="T60"
                    aria-label={`Remove ${e.foodName}`}
                    onClick={() => dispatch({ type: 'T60', id: e.id })}
                  >
                    <Icon name="x" size={14} />
                  </button>
                </span>
              ))
            ) : (
              <span className="ai-m">Nothing yet. Pick a food below.</span>
            )}
          </div>
          {removed?.kind === 'log' && (
            <UndoNotice message={`Removed ${removed.entry.foodName}.`} action="T65" onUndo={undo} />
          )}
          {undone?.kind === 'log' && (
            <UndoNotice
              message={`Put back ${undone.entry.foodName}.`}
              action="T69"
              verb="Redo"
              onUndo={redo}
            />
          )}
        </section>

        <div className="ai-seg" role="tablist" aria-label="How to log">
          {TABS.map(([t, icon, text]) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? 'on' : undefined}
              data-action="T57"
              onClick={() => {
                setTab(t);
                setOpen(null);
                dispatch({ type: 'T57' });
              }}
            >
              <Icon name={icon} size={16} /> {text}
            </button>
          ))}
        </div>
      </div>

      <div className="ai-scroll">
        {notice && (
          <p className="ai-notice" role="status">
            <Icon name="check" size={16} strokeWidth={2.4} /> {notice}
          </p>
        )}
        {/* Hidden rather than unmounted, so the search text survives a tab switch. */}
        <div hidden={tab !== 'search'}>
          <FoodSearchList
            mode="other"
            foods={foods}
            recentNames={loggedBefore}
            onAddFromLabel={() => setTab('label')}
            renderItem={(food) => {
              const foodState = states[food.name] ?? defaultState(food);
              return (
                <FoodRow
                  food={food}
                  source={customFoods.includes(food) ? 'Label' : 'USDA'}
                  foodState={foodState}
                  isOpen={open === food.name}
                  error={open === food.name ? errors.grams : undefined}
                  action="T58"
                  hint="Weigh what’s on your plate."
                  onToggle={() => setOpen(open === food.name ? null : food.name)}
                  onState={(s) => setStates({ ...states, [food.name]: s })}
                  onAdd={(grams) =>
                    dispatch({ type: 'T58', now: now(), food: food.name, state: foodState, grams })
                  }
                />
              );
            }}
          />
        </div>
        {tab === 'label' && (
          <LabelForm
            key={formKey}
            error={errors.label}
            action="T58"
            amountLabel="Amount eaten (g)"
            submitLabel="Save and log"
            onSave={(label) => dispatch({ type: 'T58', now: now(), label })}
          />
        )}
        {tab === 'quick' && (
          <QuickAddForm
            key={formKey}
            error={errors.quickAdd}
            onAdd={(quick) => dispatch({ type: 'T59', now: now(), quick })}
          />
        )}
      </div>

      <footer className="ai-foot">
        <div className="ai-grow">
          <p className="ai-tn">{fmt(eaten)} kcal</p>
          <p className="ai-m">
            {goal ? `of ${fmt(goal.calories)} today, all meals` : 'today, all meals'}
          </p>
        </div>
        <button type="button" className="ai-primary" data-action="T61" onClick={done}>
          Done
        </button>
      </footer>
    </main>
  );
}

// F55: just a name and calories, for food with no weight to hand. Macros are optional.
function QuickAddForm({
  error,
  onAdd,
}: {
  error?: string;
  onAdd: (quick: {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }) => void;
}) {
  const [f, setF] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' });
  const num = (key: 'calories' | 'protein' | 'carbs' | 'fat', label: string) => (
    <label>
      {label}
      <input
        type="number"
        step="any"
        inputMode="decimal"
        value={f[key]}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <form
      className="ai-lform"
      onSubmit={(e) => {
        e.preventDefault();
        onAdd({
          name: f.name,
          calories: toNumber(f.calories),
          protein: toNumber(f.protein),
          carbs: toNumber(f.carbs),
          fat: toNumber(f.fat),
        });
      }}
    >
      <p className="ai-m">No scale? Enter what the package or menu says.</p>
      <label>
        Name
        <input
          value={f.name}
          placeholder="Granola bar"
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
      </label>
      {num('calories', 'Calories (kcal)')}
      <div className="ai-grid3">
        {num('protein', 'Protein (g)')}
        {num('carbs', 'Carbs (g)')}
        {num('fat', 'Fat (g)')}
      </div>
      <p className="ai-m">Macros are optional. Blank counts as 0.</p>
      <ErrorMessage message={error} />
      <button type="submit" className="ai-primary ai-wide" data-action="T59">
        Log it
      </button>
    </form>
  );
}
