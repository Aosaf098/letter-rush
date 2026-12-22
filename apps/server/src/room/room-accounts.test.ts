import type { GameSettings } from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { finishGame, FOUR, id, makeRoom } from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 45, mode: "strict", categories: FOUR };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Room accounts", () => {
  it("hasSeat tells whether a player already holds a seat", () => {
    const { room } = makeRoom();
    expect(room.hasSeat(id(1))).toBe(false);
    room.join(id(1), "P1", "u1");
    expect(room.hasSeat(id(1))).toBe(true);
  });

  it("refuses a second seat for an account already in the room", () => {
    const { room } = makeRoom();
    room.join(id(1), "P1", "u1");
    expect(room.join(id(2), "P2", "u1")).toEqual({ ok: false, error: "account-in-room" });
  });

  it("the saved game carries each seat's account; guests have none", async () => {
    const { room, outbox, recorder } = makeRoom();
    room.join(id(1), "P1", "u1");
    for (let n = 2; n <= 4; n++) room.join(id(n), `P${n}`);
    room.join(id(3), "P3", "u3"); // a rejoin can't add an account
    expect(room.updateSettings(id(1), SETTINGS)).toEqual({ ok: true });
    expect(room.start(id(1))).toEqual({ ok: true });
    await finishGame(room, outbox, 5);
    expect(recorder.games[0]!.players.map((p) => p.userId)).toEqual([
      "u1",
      undefined,
      undefined,
      undefined,
    ]);
  });
});
