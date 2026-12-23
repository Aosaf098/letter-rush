/** A quick start shouldn't flash the waking screen. */
export const WAKING_AFTER_MS = 2_000;
/** A free server wakes in about a minute; after this, something else is wrong. */
export const UNREACHABLE_AFTER_MS = 90_000;

export type ConnectScreen = "none" | "waking" | "unreachable";

/**
 * What to show while the app's first connection to the game server is under way.
 * The free server sleeps when idle, so the first connection can take a minute.
 * After the first connection, drops are the Reconnecting screen's job.
 */
export function connectScreen(s: {
  everConnected: boolean;
  connected: boolean;
  /** How long the app has been trying to connect. */
  waitingMs: number;
}): ConnectScreen {
  if (s.connected || s.everConnected) return "none";
  if (s.waitingMs >= UNREACHABLE_AFTER_MS) return "unreachable";
  if (s.waitingMs >= WAKING_AFTER_MS) return "waking";
  return "none";
}
