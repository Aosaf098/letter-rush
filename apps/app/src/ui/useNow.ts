import { useEffect, useState } from "react";

/** The device time, refreshed every `ms` for on-screen countdowns. Combine with the server offset. */
export function useNow(ms = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(timer);
  }, [ms]);
  return now;
}
