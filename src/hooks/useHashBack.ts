import { useEffect, useRef } from 'react';
import type { Action, AppState } from '../state/appReducer';
import type { ScreenId } from '../state/transitions';

// The on-screen Back (or Done / Got it) transition for each screen. The phone's Back gesture
// sends the same one. Home, Summary and About You during setup have nothing to go back to, so there Back
// leaves the app as usual. New Batch's only way out is Cancel (T30), which throws the draft
// away, so there an accidental swipe is swallowed instead (STAY).
const BACK: Partial<Record<ScreenId, (s: AppState) => string | null>> = {
  S2: (s) => (s.data.goal === null ? null : 'T74'), // first step of setup, or your details
  S3: (s) => (s.data.goal === null ? 'T14' : 'T14b'),
  S6: () => 'T37',
  S7: () => 'T42',
  S8: () => 'T49',
  S9: () => 'T50',
  S11: () => 'T61',
  S12: () => 'T16',
};

const STAY: ScreenId[] = ['S5'];

export function backAction(state: AppState): string | null {
  return BACK[state.ui.screen]?.(state) ?? null;
}

// Whether Back must stay inside the app on this screen (go back, or be swallowed).
const holdsBack = (state: AppState) => backAction(state) !== null || STAY.includes(state.ui.screen);

// The phone's Back gesture is a popstate event from outside React, so it is handled here.
// History holds one extra "guard" entry while Back must stay in the app: Back pops the guard,
// this dispatches the screen's Back transition (or, on a STAY screen, pushes the guard back
// and does nothing), and the next screen gets a fresh guard. Arriving on Home another way
// (e.g. Done) removes a leftover guard, so one Back always leaves the app from Home.
// The URL hash names the screen, e.g. #S8.
export function useHashBack(state: AppState, dispatch: (a: Action) => void): void {
  const { screen } = state.ui;
  const latest = useRef(state);
  const guarded = useRef(false);
  const ownPop = useRef(false); // the popstate caused by removing the guard ourselves

  useEffect(() => {
    latest.current = state;
  });

  useEffect(() => {
    const hash = `#${screen}`;
    const holds = holdsBack(latest.current);
    if (holds && !guarded.current) {
      history.replaceState(null, '', hash);
      history.pushState(null, '', hash);
      guarded.current = true;
    } else if (!holds && guarded.current) {
      guarded.current = false;
      ownPop.current = true;
      history.back(); // drop the guard; onPopState fixes the hash
    } else {
      history.replaceState(null, '', hash);
    }
  }, [screen]);

  useEffect(() => {
    const onPopState = () => {
      if (ownPop.current) {
        ownPop.current = false;
        history.replaceState(null, '', `#${latest.current.ui.screen}`);
        return;
      }
      guarded.current = false;
      const state = latest.current;
      const action = backAction(state);
      if (action) {
        dispatch({ type: action });
      } else if (STAY.includes(state.ui.screen)) {
        history.pushState(null, '', `#${state.ui.screen}`);
        guarded.current = true;
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [dispatch]);
}
