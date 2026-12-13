import { createPortal } from 'react-dom';
import type { Action } from '../state/appReducer';
import { Icon, type IconName } from './Icon';
import type { ScreenId } from '../state/transitions';

// F21: Home, New batch, Summary. I2: every target is at least 44 x 44 px.
// Rendered into <body>, outside <main>: the screen's fade-in animates a transform on <main>,
// and a transformed ancestor would pin this "fixed" bar to the end of a long page in Chrome.
// It appears on Home and Summary only: Figure 1 gives tab transitions to those two screens.
export function BottomNav({
  screen,
  dispatch,
}: {
  screen: ScreenId;
  dispatch: (a: Action) => void;
}) {
  const tabs: { label: string; icon: IconName; target: ScreenId; action: string }[] = [
    { label: 'Home', icon: 'home', target: 'S4', action: 'T55' },
    { label: 'New batch', icon: 'plus', target: 'S5', action: screen === 'S4' ? 'T18' : 'T56' },
    { label: 'Summary', icon: 'chart', target: 'S10', action: 'T23' },
  ];
  return createPortal(
    <nav className="bottom-nav" aria-label="Main">
      {tabs.map((t) => (
        <button
          key={t.label}
          type="button"
          data-action={t.action}
          className={
            [t.icon === 'plus' && 'nav-create', screen === t.target && 'active']
              .filter(Boolean)
              .join(' ') || undefined
          }
          aria-current={screen === t.target ? 'page' : undefined}
          onClick={() => dispatch({ type: t.action })}
        >
          <span className="nav-icon">
            <Icon name={t.icon} size={22} strokeWidth={t.icon === 'plus' ? 2.4 : 1.9} />
          </span>
          {t.label}
        </button>
      ))}
    </nav>,
    document.body,
  );
}
