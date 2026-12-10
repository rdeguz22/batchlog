import { useState, type ChangeEvent } from 'react';
import { ErrorMessage } from '../components/ErrorMessage';
import { FoodSearchList } from '../components/FoodSearchList';
import { fmt, toNumber } from '../components/format';
import { Header } from '../components/Header';
import { allFoods, defaultState } from '../model/foodRepository';
import { batchTotals } from '../model/nutrition';
import type { Food, FoodState } from '../model/types';
import type { ScreenProps } from './types';
import './batchFlow.css';
import './AddIngredientsScreen.css';

type Tab = 'search' | 'scan' | 'label';

// Stroke icons from the mockup (24 x 24 viewBox).
const PATHS = {
  back: 'M19 12H5M11 6l-6 6 6 6',
  x: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  search: 'M16 10a6 6 0 1 1-12 0a6 6 0 0 1 12 0M14.5 14.5L20 20',
  barcode: 'M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12',
  label: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7',
};

function Icon({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg
      className="ai-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

const TABS: [Tab, keyof typeof PATHS, string][] = [
  ['search', 'search', 'Search'],
  ['scan', 'barcode', 'Scan'],
  ['label', 'label', 'Label'],
];

// S6 Add Ingredients (F28–F34, D7). Tapping a food opens a grams row; Add (T33) puts it in
// the batch tray right away, ✕ on a chip (T63) takes it out, and Done (T35) returns to S5.
export function AddIngredientsScreen({ state, dispatch }: ScreenProps) {
  const [tab, setTab] = useState<Tab>('search');
  const [open, setOpen] = useState<string | null>(null); // food whose grams row is showing
  const [states, setStates] = useState<Record<string, FoodState>>({}); // T34, per food
  const { customFoods } = state.data;
  const foods = allFoods(customFoods);
  const lastAmounts = state.data.lastAmounts ?? {};
  const draft = state.ui.batchDraft;
  const items = draft?.ingredients ?? [];
  const totals = batchTotals(items, foods);
  const { errors } = state.ui;

  // F33: once a label food is saved it is in the batch, so go back to Search.
  const [savedFoods, setSavedFoods] = useState(customFoods.length);
  if (customFoods.length !== savedFoods) {
    setSavedFoods(customFoods.length);
    setTab('search');
  }
  // Close the grams row once its food has been added.
  const [addedGrams, setAddedGrams] = useState(0);
  const inBatch = items.reduce((sum, i) => sum + i.grams, 0);
  if (inBatch !== addedGrams) {
    setAddedGrams(inBatch);
    if (inBatch > addedGrams) setOpen(null);
  }

  const stateOf = (food: Food) => states[food.name] ?? defaultState(food);
  const add = (food: Food, grams: number) =>
    dispatch({ type: 'T33', food: food.name, state: stateOf(food), grams });

  return (
    <main className="flow ai">
      <header className="ai-hdr">
        <button
          type="button"
          className="ai-ib"
          data-action="T37"
          aria-label="Back"
          onClick={() => dispatch({ type: 'T37' })}
        >
          <Icon name="back" size={20} />
        </button>
        <div className="ai-ht">
          <Header title="Add ingredients" />
          <p className="ai-m">{draft?.name.trim() || 'New batch'}</p>
        </div>
      </header>

      <div className="ai-pad0">
        <section className="ai-tray" aria-label="In this batch">
          <p className="ai-m">In this batch: {items.length}</p>
          <div className="ai-chips">
            {items.length ? (
              items.map((item, i) => (
                <span key={`${item.food}-${item.state}`} className="ai-tchip">
                  {item.food} {fmt(item.grams)} g
                  <button
                    type="button"
                    data-action="T63"
                    aria-label={`Remove ${item.food}`}
                    onClick={() => dispatch({ type: 'T63', index: i })}
                  >
                    <Icon name="x" size={14} />
                  </button>
                </span>
              ))
            ) : (
              <span className="ai-m">Nothing yet. Tap + to add.</span>
            )}
          </div>
        </section>

        <div className="ai-seg" role="tablist" aria-label="How to add">
          {TABS.map(([t, icon, text]) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? 'on' : undefined}
              data-action="T31"
              onClick={() => {
                setTab(t);
                setOpen(null);
              }}
            >
              <Icon name={icon} size={16} /> {text}
            </button>
          ))}
        </div>
      </div>

      <div className="ai-scroll">
        {/* Hidden rather than unmounted, so the search text survives a tab switch. */}
        <div hidden={tab !== 'search'}>
          <FoodSearchList
            mode="ingredients"
            foods={foods}
            recentNames={Object.keys(lastAmounts)}
            onAddFromLabel={() => setTab('label')}
            renderItem={(food) => (
              <FoodRow
                food={food}
                source={customFoods.includes(food) ? 'Label' : 'USDA'}
                foodState={stateOf(food)}
                lastAmount={lastAmounts[food.name]}
                isOpen={open === food.name}
                error={open === food.name ? errors.grams : undefined}
                onToggle={() => setOpen(open === food.name ? null : food.name)}
                onState={(s) => {
                  setStates({ ...states, [food.name]: s });
                  dispatch({ type: 'T34' });
                }}
                onAdd={(grams) => add(food, grams)}
              />
            )}
          />
        </div>
        {tab === 'scan' && (
          <div className="ai-scan">
            <Icon name="barcode" size={28} />
            <p className="ai-tn">Point the camera at a barcode</p>
            <p className="ai-m">
              The camera isn’t connected yet. Search for the food or copy it from its label.
            </p>
          </div>
        )}
        {tab === 'label' && (
          <LabelForm error={errors.label} onSave={(label) => dispatch({ type: 'T36', label })} />
        )}
      </div>

      <footer className="ai-foot">
        <div className="ai-grow">
          <p className="ai-tn">{fmt(totals.kcal)} kcal</p>
          <p className="ai-m">
            {items.length} ingredient{items.length === 1 ? '' : 's'}, {fmt(totals.protein)} g
            protein
          </p>
        </div>
        <button
          type="button"
          className="ai-primary"
          data-action="T35"
          onClick={() => dispatch({ type: 'T35' })}
        >
          Done
        </button>
      </footer>
    </main>
  );
}

// One food: name and raw / cooked / dry on top, values per 100 g below, and a + button.
// "+ 500 g" adds the amount used last time in one tap (D7).
function FoodRow({
  food,
  source,
  foodState,
  lastAmount,
  isOpen,
  error,
  onToggle,
  onState,
  onAdd,
}: {
  food: Food;
  source: string;
  foodState: FoodState;
  lastAmount?: number;
  isOpen: boolean;
  error?: string;
  onToggle: () => void;
  onState: (s: FoodState) => void;
  onAdd: (grams: number) => void;
}) {
  const v = food.states[foodState]!;
  const states = Object.keys(food.states) as FoodState[];

  return (
    <>
      <div className="ai-r">
        <div className="ai-grow">
          <div className="ai-rt">
            <button type="button" className="ai-nb" aria-expanded={isOpen} onClick={onToggle}>
              {food.name}
            </button>
            {states.length > 1 ? (
              <span className="ai-vt" role="group" aria-label={`${food.name} state`}>
                {states.map((s) => (
                  <button
                    key={s}
                    type="button"
                    data-action="T34"
                    aria-pressed={s === foodState}
                    className={s === foodState ? 'on' : undefined}
                    onClick={() => onState(s)}
                  >
                    {s}
                  </button>
                ))}
              </span>
            ) : (
              <span className="ai-m">{states[0]}</span>
            )}
          </div>
          <p className="ai-m">
            {fmt(v.kcal)} kcal, P {v.protein}, C {v.carbs}, F {v.fat}{' '}
            <span className="ai-src">per 100 g, {source}</span>
          </p>
        </div>
        {lastAmount ? (
          <button
            type="button"
            className="ai-sm"
            data-action="T33"
            aria-label={`Add ${lastAmount} grams of ${food.name}`}
            onClick={() => onAdd(lastAmount)}
          >
            <Icon name="plus" size={14} /> {fmt(lastAmount)} g
          </button>
        ) : (
          <button
            type="button"
            className="ai-sm ai-plus"
            aria-label={`Add ${food.name}`}
            aria-expanded={isOpen}
            onClick={onToggle}
          >
            <Icon name="plus" size={14} />
          </button>
        )}
      </div>
      {isOpen && (
        <GramsPanel
          name={food.name}
          foodState={foodState}
          kcalPer100={v.kcal}
          error={error}
          onAdd={onAdd}
        />
      )}
    </>
  );
}

// The grams row under an open food. It unmounts on close, so the field starts empty each time.
function GramsPanel({
  name,
  foodState,
  kcalPer100,
  error,
  onAdd,
}: {
  name: string;
  foodState: FoodState;
  kcalPer100: number;
  error?: string;
  onAdd: (grams: number) => void;
}) {
  const [grams, setGrams] = useState('');
  const n = toNumber(grams);
  return (
    <form
      className="ai-panel"
      onSubmit={(e) => {
        e.preventDefault();
        onAdd(n);
      }}
    >
      <div className="ai-row">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          placeholder="450"
          aria-label={`Grams of ${name}`}
          autoFocus
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
        />
        <span className="ai-m">
          g {foodState}
          {n > 0 && `, ${fmt((kcalPer100 * n) / 100)} kcal`}
        </span>
        <button type="submit" className="ai-sm ai-acc" data-action="T33">
          Add
        </button>
      </div>
      <p className="ai-m">Weigh it before it goes in the pot.</p>
      <ErrorMessage message={error} />
    </form>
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
    <label>
      {label}
      <input type="number" inputMode={mode} min={0} value={f[key]} onChange={set(key)} />
    </label>
  );

  return (
    <form
      className="ai-lform"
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
      <p className="ai-m">Copy the numbers from the package’s nutrition label.</p>
      <label>
        Food name
        <input value={f.name} onChange={set('name')} placeholder="Greek yogurt, plain" />
      </label>
      <div className="ai-grid2">
        {num('servingGrams', 'Serving size (g)')}
        {num('kcal', 'Calories')}
        {num('protein', 'Protein (g)')}
        {num('carbs', 'Carbs (g)')}
        {num('fat', 'Fat (g)')}
        {num('grams', 'Amount used (g)', 'numeric')}
      </div>
      <ErrorMessage message={error} />
      <button type="submit" className="ai-primary ai-wide" data-action="T36">
        Save and add
      </button>
    </form>
  );
}
