import { describe, expect, it } from "vitest";
import { connectScreen, UNREACHABLE_AFTER_MS, WAKING_AFTER_MS } from "./wake-model";

const outside = (waitingMs: number) =>
  connectScreen({ connected: false, inRoom: false, waitingMs });

describe("connectScreen", () => {
  it("shows nothing while connected", () => {
    expect(connectScreen({ connected: true, inRoom: false, waitingMs: 120_000 })).toBe("none");
  });

  it("waits 2 s before showing the waking screen, so a quick start doesn't flash it", () => {
    expect(WAKING_AFTER_MS).toBe(2_000);
    expect(outside(0)).toBe("none");
    expect(outside(1_999)).toBe("none");
    expect(outside(2_000)).toBe("waking");
  });

  it("gives up waiting after 90 s", () => {
    expect(UNREACHABLE_AFTER_MS).toBe(90_000);
    expect(outside(89_999)).toBe("waking");
    expect(outside(90_000)).toBe("unreachable");
  });

  it("also covers a later drop outside a room (the server fell asleep while the phone did)", () => {
    // waitingMs counts from the drop, not from app start.
    expect(outside(5_000)).toBe("waking");
  });

  it("leaves drops during a game to the Reconnecting screen", () => {
    expect(connectScreen({ connected: false, inRoom: true, waitingMs: 120_000 })).toBe("none");
  });
});
