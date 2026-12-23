import { describe, expect, it } from "vitest";
import { connectScreen, WAKING_AFTER_MS, UNREACHABLE_AFTER_MS } from "./wake-model";

const before = (waitingMs: number) =>
  connectScreen({ everConnected: false, connected: false, waitingMs });

describe("connectScreen", () => {
  it("shows nothing once connected", () => {
    expect(connectScreen({ everConnected: true, connected: true, waitingMs: 120_000 })).toBe(
      "none",
    );
  });

  it("waits 2 s before showing the waking screen, so a quick start doesn't flash it", () => {
    expect(WAKING_AFTER_MS).toBe(2_000);
    expect(before(0)).toBe("none");
    expect(before(1_999)).toBe("none");
    expect(before(2_000)).toBe("waking");
  });

  it("gives up waiting after 90 s", () => {
    expect(UNREACHABLE_AFTER_MS).toBe(90_000);
    expect(before(89_999)).toBe("waking");
    expect(before(90_000)).toBe("unreachable");
  });

  it("leaves later drops to the Reconnecting screen", () => {
    expect(connectScreen({ everConnected: true, connected: false, waitingMs: 120_000 })).toBe(
      "none",
    );
  });
});
