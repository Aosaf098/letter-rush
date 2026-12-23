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
  /** When the current run of refused events started, or null. */
  private refusingSince: number | null = null;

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
      this.refusingSince = null;
      return true;
    }
    this.refusingSince ??= now;
    return false;
  }

  /** How long events have been refused without a success in between (0 if not refusing). */
  overForMs(): number {
    return this.refusingSince === null ? 0 : this.opts.now() - this.refusingSince;
  }
}
