import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { localDateKey, msUntilTomorrow } from '@/game/date';

/**
 * Today's date key. Changes at local midnight while the app is open, and on returning to the
 * app. With `hold`, midnight waits, so a game in play isn't pulled away mid-card.
 */
export function useToday(hold = false): string {
  const [today, setToday] = useState(() => localDateKey());

  useEffect(() => {
    // Notification Center only makes the app inactive. That is not leaving it.
    let left = false;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') left = true;
      if (state !== 'active' || !left) return;
      left = false;
      setToday(localDateKey());
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (hold) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      // A little past midnight, and checked again if the timer ever fires early.
      timer = setTimeout(() => {
        setToday(localDateKey());
        wait();
      }, msUntilTomorrow() + 50);
    };
    wait();
    return () => clearTimeout(timer);
  }, [hold]);

  return today;
}
