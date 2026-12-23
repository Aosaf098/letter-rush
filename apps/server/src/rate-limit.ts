/** A flood is over once nothing has been refused for this long. */
const FLOOD_QUIET_MS = 1_000;

export type RateLimitOptions = {
  /** Events allowed at once. */
  capacity: number;
  /** Events added back each second. */
  perSecond: number;
};

/**
 * A token bucket for one connection: up to `capacity` events at once, refilled
 * at `perSecond`. Lives with its socket, never shared between connections.
 */
export class RateLimiter {
  private tokens: number;
  private last: number;
  /** When the current flood started, or null. */
  private refusingSince: number | null = null;
  private lastRefused = 0;

  constructor(private readonly opts: RateLimitOptions & { now: () => number }) {
    this.tokens = opts.capacity;
    this.last = opts.now();
  }

  /** Spends one event; false when over the limit. */
  take(): boolean {
    const now = this.opts.now();
    const elapsed = Math.max(0, now - this.last);
    this.tokens = Math.min(
      this.opts.capacity,
      this.tokens + (elapsed * this.opts.perSecond) / 1000,
    );
    this.last = now;
    if (this.tokens >= 1) {
      this.tokens -= 1;
      // A refill lets a flood through now and then; the flood ends only after
      // a full second with nothing refused.
      if (now - this.lastRefused >= FLOOD_QUIET_MS) this.refusingSince = null;
      return true;
    }
    this.refusingSince ??= now;
    this.lastRefused = now;
    return false;
  }

  /** How long the current flood has lasted (0 if not flooding). */
  overForMs(): number {
    const now = this.opts.now();
    if (this.refusingSince === null || now - this.lastRefused >= FLOOD_QUIET_MS) return 0;
    return now - this.refusingSince;
  }
}
