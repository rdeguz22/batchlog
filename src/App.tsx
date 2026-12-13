import { useReducer } from 'react';
import { usePersist } from './hooks/usePersist';
import { useHashBack } from './hooks/useHashBack';
import { load } from './model/storage';
import type { AppData } from './model/types';
import { SCREEN_COMPONENTS } from './screens';
import { appReducer, initialState } from './state/appReducer';

export function App() {
  const [state, dispatch] = useReducer(appReducer, undefined, () => {
    const data = load();
    return initialState(data, firstScreen(data));
  });
  const saved = usePersist(state.data);
  useHashBack(state, dispatch); // the phone's Back gesture sends the screen's Back transition

  const Screen = SCREEN_COMPONENTS[state.ui.screen];
  return (
    <>
      {!saved && (
        <p className="error" role="alert">
          Changes can’t be saved in this browser and will be lost when you close it.
        </p>
      )}
      <Screen key={state.ui.screen} state={state} dispatch={dispatch} />
    </>
  );
}

// No accounts (instructor feedback): first launch runs setup, every later launch opens Home.
// A saved goal is the sign that setup was finished.
function firstScreen(data: AppData) {
  return data.goal ? 'S4' : 'S2';
}
