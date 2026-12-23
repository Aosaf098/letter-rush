import { afterEach, describe, expect, it, vi } from "vitest";
import { storedSession, withTimeout } from "./stored-session";

afterEach(() => {
  vi.useRealTimers();
});

describe("withTimeout", () => {
  it("gives the answer when it comes in time", async () => {
    await expect(withTimeout(Promise.resolve("tok"), 3000)).resolves.toBe("tok");
  });

  it("gives up after the limit", async () => {
    vi.useFakeTimers();
    const slow = new Promise<string>(() => {});
    const result = withTimeout(slow, 3000);
    await vi.advanceTimersByTimeAsync(3000);
    await expect(result).resolves.toBe("timeout");
  });

  it("a failure counts as giving up too", async () => {
    await expect(withTimeout(Promise.reject(new Error("down")), 3000)).resolves.toBe("timeout");
  });
});

describe("storedSession", () => {
  it("reads the token and user that supabase-js keeps on the device", () => {
    const raw = JSON.stringify({
      access_token: "tok",
      refresh_token: "r",
      user: { id: "u1", email: "sam@example.com", user_metadata: { given_name: "Sam" } },
    });
    expect(storedSession(raw)).toEqual({
      accessToken: "tok",
      user: { email: "sam@example.com", user_metadata: { given_name: "Sam" } },
    });
  });

  it("nothing usable: null", () => {
    expect(storedSession(null)).toBeNull();
    expect(storedSession("not json")).toBeNull();
    expect(storedSession(JSON.stringify({ user: {} }))).toBeNull();
    expect(storedSession(JSON.stringify({ access_token: "tok" }))).toBeNull();
  });
});
