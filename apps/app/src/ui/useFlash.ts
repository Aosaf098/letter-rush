import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A flag that turns on for `ms` ("Copied"). Each call restarts the one timer, so
 * quick repeats don't cut it short, and the timer is cleared when the screen goes.
 */
export function useFlash(ms: number): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const flash = useCallback(() => {
    clearTimeout(timer.current);
    setOn(true);
    timer.current = setTimeout(() => setOn(false), ms);
  }, [ms]);
  return [on, flash];
}
