import { fmt } from '../components/format';
import { Icon } from '../components/Icon';
import { TopBar } from '../components/TopBar';
import { draftToGoal } from '../model/goalDraft';
import { DEFAULT_SPLIT, KCAL_PER_GRAM, macroBreakdown, type Split } from '../model/macros';
import type { ScreenProps } from './types';
import './batchFlow.css';

const MACROS: { macro: keyof Split; name: string; about: string }[] = [
  {
    macro: 'protein',
    name: 'Protein',
    about:
      'Builds and repairs muscle, and keeps you full longer. Meat, fish, eggs, beans and dairy are rich in it.',
  },
  {
    macro: 'carbs',
    name: 'Carbs',
    about:
      'Your body’s main source of energy, especially for exercise. Rice, pasta, bread, potatoes and fruit are rich in them.',
  },
  {
    macro: 'fat',
    name: 'Fat',
    about:
      'Helps you absorb vitamins and make hormones. It has more than twice the calories per gram of the other two. Oils, nuts, cheese and avocado are rich in it.',
  },
];

const percent = (share: number) => `${Math.round(share * 100)}%`;

// S12 Macros Explainer (F14). Opened from Daily Goal (T15) or Home (T25); Got it (T16) returns
// to whichever opened it. From Daily Goal it explains the goal being typed, which T16 keeps.
export function MacrosScreen({ state, dispatch }: ScreenProps) {
  const draft = state.ui.goalDraft;
  const goal = draft ? draftToGoal(draft) : state.data.goal;
  const rows = goal && macroBreakdown(goal);
  const shares = rows
    ? Object.fromEntries(rows.map((r) => [r.macro, r.share]))
    : (DEFAULT_SPLIT as Record<string, number>);
  const back = () => dispatch({ type: 'T16' });

  return (
    <main className="flow">
      <TopBar
        title="What are macros?"
        subtitle="The three nutrients in food that carry calories."
        left={
          <button
            type="button"
            className="flow-back icon-button"
            data-action="T16"
            aria-label="Back"
            onClick={back}
          >
            <Icon name="back" />
          </button>
        }
      />

      <ul className="macro-list" aria-label="The three macros">
        {MACROS.map(({ macro, name, about }) => (
          <li key={macro} className={`flow-card macro-card macro-${macro}`}>
            <div className="flow-row">
              <h2 className="flow-card-title flow-grow">{name}</h2>
              <span className="flow-pill">{KCAL_PER_GRAM[macro]} kcal per gram</span>
            </div>
            <p className="flow-muted">{about}</p>
          </li>
        ))}
      </ul>

      <section className="flow-card" aria-labelledby="split-title">
        <h2 id="split-title" className="flow-card-title">
          {rows ? (draft ? 'The goal you’re setting' : 'Your daily goal') : 'The suggested split'}
        </h2>
        <div
          className="macro-bar"
          role="img"
          aria-label={MACROS.map((m) => `${m.name} ${percent(shares[m.macro])}`).join(', ')}
        >
          {MACROS.map(({ macro }) => (
            <span
              key={macro}
              className={`macro-${macro}`}
              style={{ width: percent(shares[macro]) }}
            />
          ))}
        </div>
        {rows ? (
          rows.map((r, i) => (
            <div key={r.macro} className={`flow-kv macro-${r.macro}`}>
              <span className="macro-name">{MACROS[i].name}</span>
              <span>
                {fmt(r.grams)} g × {KCAL_PER_GRAM[r.macro]} = {fmt(r.kcal)} kcal ·{' '}
                {percent(r.share)}
              </span>
            </div>
          ))
        ) : (
          <p className="flow-muted">
            BatchLog suggests 30% protein, 45% carbs and 25% fat. Enter your calories on Daily Goal
            and it fills in the grams for you.
          </p>
        )}
      </section>

      <p className="flow-note">
        Every portion you log counts toward these, using the ingredients you weighed for the batch.
      </p>

      <footer className="flow-foot">
        <button type="button" className="flow-primary" data-action="T16" onClick={back}>
          Got it
        </button>
      </footer>
    </main>
  );
}
