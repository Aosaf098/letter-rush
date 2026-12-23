import { useEffect, useState } from "react";
import { useGame } from "../state/game-context";
import { connectScreen, type ConnectScreen } from "./wake-model";

/** The waking screen to show (if any) on screens that need the game server. */
export function useConnectScreen(): { screen: ConnectScreen; retry: () => void } {
  const { link, retryLink, state } = useGame();
  const [now, setNow] = useState(() => Date.now());
  const inRoom = state !== null;
  const waiting = !link.connected && !inRoom;
  // Ticks only while waiting for the server outside a room.
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [waiting, link.since]);
  const screen = connectScreen({
    connected: link.connected,
    inRoom,
    waitingMs: now - link.since,
  });
  return { screen, retry: retryLink };
}
