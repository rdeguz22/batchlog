import { useState, type ChangeEvent } from 'react';
import { ErrorMessage } from '../components/ErrorMessage';
import { FoodSearchList } from '../components/FoodSearchList';
import { fmt, fromNumber, toNumber } from '../components/format';
import { TopBar } from '../components/TopBar';
import { selectedCount, type Picker } from '../model/batchDraft';
import { allFoods, defaultState } from '../model/foodRepository';
import type { Food, FoodState } from '../model/types';
import type { Action } from '../state/appReducer';
import type { ScreenProps } from './types';
import './batchFlow.css';

type Tab = 'search' | 'label';

// S6 Add Ingredients (F28–F34, D7). Checked foods and their grams live in the reducer's
// picker, so Back (T37) discards them and "Add N ingredients" (T35) adds them all at once.
export function AddIngredientsScreen({ state, dispatch }: ScreenProps) {
  const [tab, setTab] = useState<Tab>('search');
  const picker = state.ui.picker ?? {};
  const foods = allFoods(state.data.customFoods);
  const lastAmounts = state.data.lastAmounts ?? {};
  const count = selectedCount(picker);
  const { errors, notice } = state.ui;

  return (
    <main className="flow">
      <TopBar
        title="Add ingredients"
        subtitle={state.ui.batchDraft?.name.trim() || 'New batch'}
        left={
          <button
            type="button"
            className="flow-back"
            data-action="T37"
            aria-label="Back to New batch"
            onClick={() => dispatch({ type: 'T37' })}
          >
            ← Back
          </button>
        }
      />

      <div className="flow-tabs" role="tablist" aria-label="How to add">
        {(['search', 'label'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? 'on' : undefined}
            data-action="T31"
            onClick={() => setTab(t)}
          >
            {t === 'search' ? 'Search' : 'Label'}
          </button>
        ))}
      </div>

      {notice && (
        <p className="flow-ok" role="status">
          {notice}
        </p>
      )}

      {tab === 'search' ? (
        <FoodSearchList
          mode="ingredients"
          foods={foods}
          recentNames={Object.keys(lastAmounts)}
          onAddFromLabel={() => setTab('label')}
          renderItem={(food) => (
            <FoodRow
              food={food}
              picker={picker}
              lastAmount={lastAmounts[food.name]}
              dispatch={dispatch}
            />
          )}
        />
      ) : (
        <LabelForm error={errors.label} onSave={(label) => dispatch({ type: 'T36', label })} />
      )}

      <footer className="flow-foot">
        <ErrorMessage message={errors.picker} />
        <button
          type="button"
          className="flow-primary"
          data-action="T35"
          disabled={count === 0}
          aria-describedby={count === 0 ? 'add-reason' : undefined}
          onClick={() => dispatch({ type: 'T35' })}
        >
          {count === 0 ? 'Add ingredients' : `Add ${count} ingredient${count === 1 ? '' : 's'}`}
        </button>
        {count === 0 && (
          <p className="flow-reason" id="add-reason">
            Select at least one food to add.
          </p>
        )}
      </footer>
    </main>
  );
}

// One food in the list: checkbox, raw / cooked / dry, and a grams field once it is checked.
function FoodRow({
  food,
  picker,
  lastAmount,
  dispatch,
}: {
  food: Food;
  picker: Picker;
  lastAmount?: number;
  dispatch: (a: Action) => void;
}) {
  const item = picker[food.name];
  const selected = item?.selected ?? false;
  const foodState: FoodState = item?.state ?? defaultState(food);
  const v = food.states[foodState]!;
  const states = Object.keys(food.states) as FoodState[];
  const grams = item?.grams ?? NaN;

  return (
    <div className={selected ? 'flow-food on' : 'flow-food'}>
      <div className="flow-row">
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          className="flow-check"
          data-action="T33"
          aria-label={`Select ${food.name}`}
          onClick={() => dispatch({ type: 'T33', food: food.name, selected: !selected })}
        >
          {selected ? '✓' : ''}
        </button>
        <div className="flow-grow">
          <p>{food.name}</p>
          <p className="flow-muted">
            {fmt(v.kcal)} kcal, P {v.protein}, C {v.carbs}, F {v.fat} per 100 g
          </p>
        </div>
        {lastAmount && !selected && (
          <button
            type="button"
            className="flow-small"
            data-action="T33"
            aria-label={`Select ${food.name} with ${lastAmount} grams`}
            onClick={() =>
              dispatch({ type: 'T33', food: food.name, selected: true, grams: lastAmount })
            }
          >
            + {fmt(lastAmount)} g
          </button>
        )}
      </div>
      {states.length > 1 && (
        <div className="flow-states" role="group" aria-label={`${food.name} state`}>
          {states.map((s) => (
            <button
              key={s}
              type="button"
              data-action="T34"
              aria-pressed={s === foodState}
              className={s === foodState ? 'on' : undefined}
              onClick={() => dispatch({ type: 'T34', food: food.name, state: s })}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {selected && (
        <label className="flow-grams">
          <input
            type="number"
            inputMode="numeric"
            min={1}
            data-action="T33"
            aria-label={`Grams of ${food.name}`}
            placeholder="grams"
            value={fromNumber(grams)}
            onChange={(e) =>
              dispatch({ type: 'T33', food: food.name, grams: toNumber(e.target.value) })
            }
          />
          <span className="flow-muted" aria-live="polite">
            g {foodState}
            {grams > 0 && `, ${fmt((v.kcal * grams) / 100)} kcal`}
          </span>
        </label>
      )}
    </div>
  );
}

// F33: copy the numbers from a nutrition label. Typing stays local; Save sends T36.
function LabelForm({
  error,
  onSave,
}: {
  error?: string;
  onSave: (label: {
    name: string;
    servingGrams: number;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    grams: number;
  }) => void;
}) {
  const [f, setF] = useState({
    name: '',
    servingGrams: '',
    kcal: '',
    protein: '',
    carbs: '',
    fat: '',
    grams: '',
  });
  const set = (key: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [key]: e.target.value });
  const num = (key: keyof typeof f, label: string, mode: 'decimal' | 'numeric' = 'decimal') => (
    <label className="flow-field">
      <span className="flow-label">{label}</span>
      <input type="number" inputMode={mode} min={0} value={f[key]} onChange={set(key)} />
    </label>
  );

  return (
    <form
      className="flow-card"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          name: f.name,
          servingGrams: toNumber(f.servingGrams),
          kcal: toNumber(f.kcal),
          protein: toNumber(f.protein),
          carbs: toNumber(f.carbs),
          fat: toNumber(f.fat),
          grams: toNumber(f.grams),
        });
      }}
    >
      <p className="flow-muted">Copy the numbers from the package’s nutrition label.</p>
      <label className="flow-field">
        <span className="flow-label">Food name</span>
        <input value={f.name} onChange={set('name')} placeholder="Greek yogurt, plain" />
      </label>
      <div className="flow-grid2">
        {num('servingGrams', 'Serving size (g)')}
        {num('kcal', 'Calories per serving')}
        {num('protein', 'Protein (g)')}
        {num('carbs', 'Carbs (g)')}
        {num('fat', 'Fat (g)')}
        {num('grams', 'Amount used (g)', 'numeric')}
      </div>
      <ErrorMessage message={error} />
      <button type="submit" className="flow-primary" data-action="T36">
        Save and select
      </button>
    </form>
  );
}
