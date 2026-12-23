/** A quick start shouldn't flash the waking screen. */
export const WAKING_AFTER_MS = 2_000;
/** A free server wakes in about a minute; after this, something else is wrong. */
export const UNREACHABLE_AFTER_MS = 90_000;

export type ConnectScreen = "none" | "waking" | "unreachable";

/**
 * What to show outside a room while the app can't reach the game server. The
 * free server sleeps when idle, so connecting (at launch, or after the phone
 * or laptop slept) can take a minute. In a room, drops are the Reconnecting
 * screen's job.
 */
export function connectScreen(s: {
  connected: boolean;
  inRoom: boolean;
  /** How long the app has been trying to connect (since launch or the last drop). */
  waitingMs: number;
}): ConnectScreen {
  if (s.connected || s.inRoom) return "none";
  if (s.waitingMs >= UNREACHABLE_AFTER_MS) return "unreachable";
  if (s.waitingMs >= WAKING_AFTER_MS) return "waking";
  return "none";
}
