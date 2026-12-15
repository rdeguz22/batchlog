import { useCallback, useState } from 'react';
import { FoodSearchList } from '../components/FoodSearchList';
import { fmt } from '../components/format';
import { Header } from '../components/Header';
import { FoodRow, LabelForm } from '../components/FoodPicker';
import { Icon, type IconName } from '../components/Icon';
import { UndoNotice } from '../components/UndoNotice';
import { useRestoreFocus } from '../hooks/useRestoreFocus';
import { useUndoShortcut } from '../hooks/useUndoShortcut';
import { allFoods, defaultState } from '../model/foodRepository';
import { batchTotals } from '../model/nutrition';
import type { Food, FoodState } from '../model/types';
import type { ScreenProps } from './types';
import './batchFlow.css';
import './AddIngredientsScreen.css';

type Tab = 'search' | 'label';

const TABS: [Tab, IconName, string][] = [
  ['search', 'search', 'Search'],
  ['label', 'label', 'Label'],
];

// S6 Add Ingredients (F28–F34, D7). Tapping a food opens a grams row; Add (T33) puts it in
// the batch tray right away, Update (T75) changes the grams of a food already there, ✕ on a
// chip (T63) takes it out, and Done (T35) returns to S5.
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
  const { errors, removed, undone } = state.ui;
  const undo = useCallback(() => dispatch({ type: 'T67' }), [dispatch]);
  const redo = useCallback(() => dispatch({ type: 'T71' }), [dispatch]);
  useUndoShortcut(
    removed?.kind === 'ingredient' ? undo : null,
    undone?.kind === 'ingredient' ? redo : null,
  );

  // F33: once a label food is saved it is in the batch, so go back to Search.
  const [savedFoods, setSavedFoods] = useState(customFoods.length);
  if (customFoods.length !== savedFoods) {
    setSavedFoods(customFoods.length);
    setTab('search');
  }
  // Close the grams row once its food has been added or changed, keeping focus on that food.
  const restoreFocus = useRestoreFocus();
  const [shown, setShown] = useState(items);
  if (items !== shown) {
    setShown(items);
    if (open && items.length >= shown.length) {
      restoreFocus(open);
      setOpen(null);
    }
  }

  const stateOf = (food: Food) => states[food.name] ?? defaultState(food);
  const inBatchOf = (food: Food) =>
    items.find((i) => i.food === food.name && i.state === stateOf(food))?.grams;
  const add = (food: Food, grams: number) =>
    dispatch({
      type: inBatchOf(food) ? 'T75' : 'T33',
      food: food.name,
      state: stateOf(food),
      grams,
    });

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
          <p className="ai-m" aria-live="polite">
            In this batch: {items.length}
          </p>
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
          {removed?.kind === 'ingredient' && (
            <UndoNotice message={`Removed ${removed.item.food}.`} action="T67" onUndo={undo} />
          )}
          {undone?.kind === 'ingredient' && (
            <UndoNotice
              message={`Put back ${undone.item.food}.`}
              action="T71"
              verb="Redo"
              onUndo={redo}
            />
          )}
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
                inBatch={inBatchOf(food)}
                isOpen={open === food.name}
                error={open === food.name ? errors.grams : undefined}
                action={inBatchOf(food) ? 'T75' : 'T33'}
                hint={
                  inBatchOf(food)
                    ? 'Already in this batch. Type the new amount.'
                    : 'Weigh it before it goes in the pot.'
                }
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
        {tab === 'label' && (
          <LabelForm
            error={errors.label}
            action="T36"
            amountLabel="Amount used (g)"
            submitLabel="Save and add"
            onSave={(label) => dispatch({ type: 'T36', label })}
          />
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
