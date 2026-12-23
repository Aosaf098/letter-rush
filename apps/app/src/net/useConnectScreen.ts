import { useEffect, useState } from "react";
import { useGame } from "../state/game-context";
import { connectScreen, type ConnectScreen } from "./wake-model";

/** The waking screen to show (if any) on screens that need the game server. */
export function useConnectScreen(): { screen: ConnectScreen; retry: () => void } {
  const { link, retryLink } = useGame();
  const [now, setNow] = useState(() => Date.now());
  const waiting = !link.everConnected;
  // Ticks only until the first connection; after that the screen is always "none".
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [waiting, link.since]);
  const screen = connectScreen({
    everConnected: link.everConnected,
    connected: link.connected,
    waitingMs: now - link.since,
  });
  return { screen, retry: retryLink };
}
