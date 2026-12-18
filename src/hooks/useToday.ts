import { useEffect, useState } from 'react';
import { systemClock, type Clock } from '../model/clock';
import { localDateKey } from '../model/schedule';

// D6: re-read the clock at midnight, and when the app is reopened, so today's totals reset
// even if the screen stays open past midnight.
export function useToday(clock: Clock = systemClock): string {
  const [today, setToday] = useState(() => localDateKey(clock()));
  useEffect(() => {
    const refresh = () => setToday(localDateKey(clock()));
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const now = clock();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 1000);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [clock, today]);
  return today;
}
