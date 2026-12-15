/**
 * Time comes from the server. Every server message with `serverNow` gives the
 * offset between the server's clock and this device's; time left is the
 * server's end time minus "server now" (device now + offset).
 */

export function offsetFrom(serverNow: number, localNow: number): number {
  return serverNow - localNow;
}

export function timeLeftMs(endsAt: number, offset: number, localNow: number): number {
  return Math.max(0, endsAt - (localNow + offset));
}

/** Seconds left, rounded up: 6.001 s shows as 7. */
export function wholeSeconds(ms: number): number {
  return Math.max(0, Math.ceil(ms / 1000));
}

/** "0:42", "1:30". */
export function formatClock(ms: number): string {
  const total = wholeSeconds(ms);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
