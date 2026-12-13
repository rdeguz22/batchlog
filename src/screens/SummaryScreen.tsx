import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import type { ScreenProps } from './types';

// S10 Summary. TODO: build this screen (F52, F53, F59).
export function SummaryScreen(_props: ScreenProps) {
  return (
    <main>
      <Header title="Summary" />
      <div className="empty-state">
        <span className="brand-mark">
          <Icon name="chart" size={24} />
        </span>
        <p className="muted">S10 is not built yet.</p>
      </div>
    </main>
  );
}
