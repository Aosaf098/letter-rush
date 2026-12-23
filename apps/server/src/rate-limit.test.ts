import { describe, expect, it } from "vitest";
import { RateLimiter } from "./rate-limit";

function limiter() {
  let now = 0;
  const limit = new RateLimiter({ capacity: 20, perSecond: 10, now: () => now });
  return { limit, advance: (ms: number) => (now += ms) };
}

describe("RateLimiter", () => {
  it("allows a burst of `capacity` events, then refuses", () => {
    const { limit } = limiter();
    for (let i = 0; i < 20; i++) expect(limit.take()).toBe(true);
    expect(limit.take()).toBe(false);
  });

  it("refills at `perSecond`", () => {
    const { limit, advance } = limiter();
    for (let i = 0; i < 20; i++) limit.take();
    advance(99);
    expect(limit.take()).toBe(false);
    advance(1);
    expect(limit.take()).toBe(true);
    expect(limit.take()).toBe(false);
  });

  it("never stores more than `capacity`", () => {
    const { limit, advance } = limiter();
    advance(60_000);
    for (let i = 0; i < 20; i++) expect(limit.take()).toBe(true);
    expect(limit.take()).toBe(false);
  });

  it("keeps up with a steady 10 events a second forever", () => {
    const { limit, advance } = limiter();
    for (let i = 0; i < 1000; i++) {
      expect(limit.take()).toBe(true);
      advance(100);
    }
  });

  it("measures how long it has been refusing", () => {
    const { limit, advance } = limiter();
    for (let i = 0; i < 20; i++) limit.take();
    expect(limit.overForMs()).toBe(0);
    limit.take();
    advance(50);
    limit.take();
    expect(limit.overForMs()).toBe(50);
  });

  it("a steady flood stays over the limit even though a refill lets one event through every 100 ms", () => {
    const { limit, advance } = limiter();
    for (let ms = 0; ms <= 11_000; ms += 10) {
      limit.take();
      advance(10);
    }
    expect(limit.overForMs()).toBeGreaterThanOrEqual(10_000);
  });

  it("forgets the flood after a full second with nothing refused", () => {
    const { limit, advance } = limiter();
    for (let i = 0; i < 25; i++) limit.take();
    advance(1_100);
    expect(limit.take()).toBe(true);
    expect(limit.overForMs()).toBe(0);
  });
});
