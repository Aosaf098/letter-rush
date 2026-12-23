import { afterEach, describe, expect, it } from "vitest";
import { fakeVerifier } from "./room/test-helpers";
import { collect, pause, request, startTestServer } from "./test-clients";

const verifier = fakeVerifier({ "tok-a": "u-a", "tok-b": "u-b", "tok-down": null });

describe("signing in to rooms", () => {
  let close: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await close?.();
  });

  async function server(accountsOn = true) {
    const s = await startTestServer({ verifier: accountsOn ? verifier : null });
    close = s.close;
    return s;
  }

  it("guests create and join with no token", async () => {
    const s = await server();
    const host = await s.client();
    const created = await request(host, "room:create", { playerId: "player-1", nickname: "Sam" });
    expect(created.ok).toBe(true);
    const guest = await s.client();
    const joined = await request(guest, "room:join", {
      code: created.snapshot.code,
      playerId: "player-2",
      nickname: "Lina",
    });
    expect(joined.ok).toBe(true);
  });

  it("refuses a new seat whose token doesn't verify", async () => {
    const s = await server();
    const host = await s.client();
    const bad = await request(host, "room:create", {
      playerId: "player-1",
      nickname: "Sam",
      accessToken: "expired",
    });
    expect(bad).toMatchObject({ ok: false, error: "signed-out" });
    const created = await request(host, "room:create", { playerId: "player-1", nickname: "Sam" });
    const joiner = await s.client();
    const joined = collect(host, "room:player-joined");
    const refused = await request(joiner, "room:join", {
      code: created.snapshot.code,
      playerId: "player-2",
      nickname: "Lina",
      accessToken: "nope",
    });
    expect(refused).toMatchObject({ ok: false, error: "signed-out" });
    await pause(30);
    expect(joined).toHaveLength(0);
  });

  it("refuses the same account on a second device", async () => {
    const s = await server();
    const host = await s.client();
    const created = await request(host, "room:create", {
      playerId: "player-1",
      nickname: "Sam",
      accessToken: "tok-a",
    });
    expect(created.ok).toBe(true);
    const second = await s.client();
    const refused = await request(second, "room:join", {
      code: created.snapshot.code,
      playerId: "player-2",
      nickname: "Sam2",
      accessToken: "tok-a",
    });
    expect(refused).toMatchObject({ ok: false, error: "account-in-room" });
    const other = await request(second, "room:join", {
      code: created.snapshot.code,
      playerId: "player-2",
      nickname: "Lina",
      accessToken: "tok-b",
    });
    expect(other.ok).toBe(true);
  });

  it("rejoining a seat never checks the token", async () => {
    const s = await server();
    const host = await s.client();
    const created = await request(host, "room:create", {
      playerId: "player-1",
      nickname: "Sam",
      accessToken: "tok-a",
    });
    host.disconnect();
    await pause(30);
    const back = await s.client();
    const rejoined = await request(back, "room:join", {
      code: created.snapshot.code,
      playerId: "player-1",
      nickname: "Sam",
      accessToken: "expired",
    });
    expect(rejoined.ok).toBe(true);
    // The seat still holds u-a: the same account can't take a second seat.
    const other = await s.client();
    const refused = await request(other, "room:join", {
      code: created.snapshot.code,
      playerId: "player-2",
      nickname: "Lina",
      accessToken: "tok-a",
    });
    expect(refused).toMatchObject({ ok: false, error: "account-in-room" });
  });

  it("rejects a token that isn't a short string", async () => {
    const s = await server();
    const host = await s.client();
    for (const accessToken of [42, "x".repeat(4097)]) {
      const ack = await request(host, "room:create", {
        playerId: "player-1",
        nickname: "Sam",
        accessToken,
      });
      expect(ack).toMatchObject({ ok: false, error: "bad-input" });
    }
  });

  it("with accounts off, tokens are ignored and everyone is a guest", async () => {
    const s = await server(false);
    const host = await s.client();
    const created = await request(host, "room:create", {
      playerId: "player-1",
      nickname: "Sam",
      accessToken: "tok-a",
    });
    expect(created.ok).toBe(true);
    const second = await s.client();
    const joined = await request(second, "room:join", {
      code: created.snapshot.code,
      playerId: "player-2",
      nickname: "Lina",
      accessToken: "tok-a",
    });
    expect(joined.ok).toBe(true);
  });

  it("sign-in can't be checked: the player is seated as a guest and told it won't be saved", async () => {
    const s = await server();
    const host = await s.client();
    const created = await request(host, "room:create", {
      playerId: "player-1",
      nickname: "Sam",
      accessToken: "tok-down",
    });
    expect(created.ok).toBe(true);
    expect(created.snapshot.unsaved).toBe(true);
    const guest = await s.client();
    const joined = await request(guest, "room:join", {
      code: created.snapshot.code,
      playerId: "player-2",
      nickname: "Lina",
    });
    expect(joined.snapshot.unsaved).toBeUndefined();
    // The same account on another device isn't blocked: neither seat holds it.
    const other = await s.client();
    const again = await request(other, "room:join", {
      code: created.snapshot.code,
      playerId: "player-3",
      nickname: "Sam2",
      accessToken: "tok-down",
    });
    expect(again.ok).toBe(true);
  });
});
