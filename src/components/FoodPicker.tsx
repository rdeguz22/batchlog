import { useState, type ChangeEvent } from 'react';
import { toNumber, fmt } from './format';
import { ErrorMessage } from './ErrorMessage';
import { Icon } from './Icon';
import type { LabelForm as LabelValues } from '../model/validate';
import type { Food, FoodState } from '../model/types';

// The food-picking pieces shared by Add Ingredients (S6) and Log Other Food (S11): a food row
// that opens a grams field, and the nutrition-label form. Each screen passes the transition
// its Add sends and the wording that differs; what happens next is up to its reducer case.
// Styles live in AddIngredientsScreen.css under .ai, which both screens use.

// Label foods are stored per 100 g unrounded (5 g per 60 g serving is 8.333… g), so values
// show to one decimal place, and whole numbers stay whole: 31, 8.3.
const macro = (n: number) => String(Math.round(n * 10) / 10);

// One food: name and raw / cooked / dry on top, values per 100 g below, and a + button.
// "+ 500 g" adds the amount used last time in one tap (D7). A food already in the batch shows
// "✓ 500 g" instead; tapping it opens the grams field filled in, to change it (T75).
export function FoodRow({
  food,
  source,
  foodState,
  lastAmount,
  inBatch,
  isOpen,
  error,
  action,
  hint,
  onToggle,
  onState,
  onAdd,
}: {
  food: Food;
  source: string;
  foodState: FoodState;
  lastAmount?: number;
  inBatch?: number; // grams of this food (in this state) already in the batch
  isOpen: boolean;
  error?: string;
  action: string; // the transition an Add sends: T33 on Add Ingredients, T58 on Log Other Food
  hint: string; // one line under the grams field
  onToggle: () => void;
  onState: (s: FoodState) => void;
  onAdd: (grams: number) => void;
}) {
  const v = food.states[foodState]!;
  const states = Object.keys(food.states) as FoodState[];

  return (
    <>
      <div className="ai-r" data-food={food.name}>
        <div className="ai-grow">
          <div className="ai-rt">
            <button
              type="button"
              className="ai-nb"
              data-action="grams-open"
              aria-expanded={isOpen}
              onClick={onToggle}
            >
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
            {fmt(v.kcal)} kcal, P {macro(v.protein)}, C {macro(v.carbs)}, F {macro(v.fat)}{' '}
            <span className="ai-src">per 100 g, {source}</span>
          </p>
        </div>
        {inBatch ? (
          <button
            type="button"
            className="ai-sm"
            data-action="grams-open"
            aria-label={`Change ${food.name}, ${fmt(inBatch)} g`} // includes the visible "500 g"
            aria-expanded={isOpen}
            onClick={onToggle}
          >
            {/* ✓, not +: it's already in the batch, and tapping changes the amount. */}
            <Icon name="check" size={14} /> {fmt(inBatch)} g
          </button>
        ) : lastAmount ? (
          <button
            type="button"
            className="ai-sm"
            data-action={action}
            aria-label={`Add ${fmt(lastAmount)} g of ${food.name}`} // includes the visible "500 g"
            onClick={() => onAdd(lastAmount)}
          >
            <Icon name="plus" size={14} /> {fmt(lastAmount)} g
          </button>
        ) : (
          <button
            type="button"
            className="ai-sm ai-plus"
            data-action="grams-open"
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
          action={action}
          hint={hint}
          initialGrams={inBatch}
          onAdd={onAdd}
        />
      )}
    </>
  );
}

// The grams row under an open food. It unmounts on close, so the field starts empty each time,
// or with the amount already in the batch, which Update then replaces.
function GramsPanel({
  name,
  foodState,
  kcalPer100,
  error,
  action,
  hint,
  initialGrams,
  onAdd,
}: {
  name: string;
  foodState: FoodState;
  kcalPer100: number;
  error?: string;
  action: string;
  hint: string;
  initialGrams?: number;
  onAdd: (grams: number) => void;
}) {
  const [grams, setGrams] = useState(initialGrams ? String(initialGrams) : '');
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
          step="any"
          inputMode="numeric"
          placeholder="450"
          aria-label={`Grams of ${name}`}
          autoFocus
          onFocus={(e) => e.target.select()} // typing replaces the amount that's there
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
        />
        <span className="ai-m">
          g {foodState}
          {n > 0 && `, ${fmt((kcalPer100 * n) / 100)} kcal`}
        </span>
        <button type="submit" className="ai-sm ai-acc" data-action={action}>
          {initialGrams ? 'Update' : 'Add'}
        </button>
      </div>
      <p className="ai-m">{hint}</p>
      <ErrorMessage message={error} />
    </form>
  );
}

// F33: copy the numbers from a nutrition label. Typing stays local until Save.
export function LabelForm({
  error,
  action,
  amountLabel,
  submitLabel,
  onSave,
}: {
  error?: string;
  action: string; // T36 on Add Ingredients, T58 on Log Other Food
  amountLabel: string;
  submitLabel: string;
  onSave: (label: LabelValues) => void;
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
  // No native min: the app's own check names the field, where a browser bubble would block the
  // submit and leave an older error showing next to a field that is now fine.
  const num = (key: keyof typeof f, label: string, mode: 'decimal' | 'numeric' = 'decimal') => (
    <label>
      {label}
      <input type="number" step="any" inputMode={mode} value={f[key]} onChange={set(key)} />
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
        {num('grams', amountLabel, 'numeric')}
      </div>
      <ErrorMessage message={error} />
      <button type="submit" className="ai-primary ai-wide" data-action={action}>
        {submitLabel}
      </button>
    </form>
  );
}
