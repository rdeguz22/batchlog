import { useCallback, useEffect, useRef } from 'react';

// When Add closes a food's grams row, the button that had focus disappears and focus falls to
// the top of the page, so a screen-reader or keyboard user loses their place in a long list.
// Call the returned function with the food's name; after the next render, if focus was lost,
// it moves to that food's name button (the row may have moved, e.g. into "Used last time").
export function useRestoreFocus(): (food: string) => void {
  const pending = useRef<string | null>(null);
  useEffect(() => {
    const food = pending.current;
    if (!food) return;
    pending.current = null;
    const lost = !document.activeElement || document.activeElement === document.body;
    if (lost)
      document.querySelector<HTMLElement>(`[data-food="${CSS.escape(food)}"] .ai-nb`)?.focus();
  });
  return useCallback((food: string) => {
    pending.current = food;
  }, []);
}
