import { useState, type ReactNode } from 'react';
import { FOODS, searchFoods } from '../model/foodRepository';
import type { Food } from '../model/types';

// Shared by Add Ingredients (S6) and Log Other Food (S11) through the mode prop.
// The list handles searching, sections, and the "No match" message (F29); each screen
// decides what a row looks like and does through renderItem.
export function FoodSearchList({
  mode,
  foods = FOODS,
  recentNames = [],
  renderItem = (food) => <span>{food.name}</span>,
  onAddFromLabel,
}: {
  mode: 'ingredients' | 'other';
  foods?: Food[];
  recentNames?: string[]; // D7: foods used before are listed first
  renderItem?: (food: Food) => ReactNode;
  onAddFromLabel?: () => void;
}) {
  const [query, setQuery] = useState('');
  const results = searchFoods(query, foods);
  const searching = query.trim().length > 0;
  const recent = searching ? [] : results.filter((f) => recentNames.includes(f.name));
  const rest = searching ? results : results.filter((f) => !recentNames.includes(f.name));

  const list = (items: Food[]) => (
    <ul className="flow-list">
      {items.map((f) => (
        <li key={f.name}>{renderItem(f)}</li>
      ))}
    </ul>
  );

  return (
    <div className={`food-search ${mode}`}>
      <div className="food-search-box">
        <svg
          className="food-search-icon"
          width={16}
          height={16}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M16 10a6 6 0 1 1-12 0a6 6 0 0 1 12 0M14.5 14.5L20 20" />
        </svg>
        <input
          type="search"
          data-action={mode === 'ingredients' ? 'T32' : 'T57'}
          aria-label="Search foods"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search foods"
          autoComplete="off"
        />
      </div>
      {searching && results.length === 0 ? (
        <div className="flow-card flow-empty" role="status">
          <p>
            <strong>No match for “{query.trim()}”</strong>
          </p>
          <p className="flow-muted">Enter it from the nutrition label instead.</p>
          {onAddFromLabel && (
            <button type="button" data-action="T31" onClick={onAddFromLabel}>
              Add from label
            </button>
          )}
        </div>
      ) : (
        <>
          {recent.length > 0 && (
            <>
              <h2 className="flow-section">
                {mode === 'ingredients' ? 'Used in your last batches' : 'You’ve logged before'}
              </h2>
              {list(recent)}
            </>
          )}
          <h2 className="flow-section">
            {searching
              ? `${results.length} result${results.length === 1 ? '' : 's'}`
              : mode === 'ingredients'
                ? 'Whole foods'
                : 'Foods'}
          </h2>
          {list(rest)}
        </>
      )}
    </div>
  );
}
