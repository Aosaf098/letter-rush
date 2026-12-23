import type { GameSettings } from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { finishGame, FOUR, id, makeRoom, toRound } from "./test-helpers";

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

  it("a signed-in player who leaves mid-game is still in the saved game, missed rounds 0", async () => {
    const { room, outbox, recorder } = makeRoom();
    room.join(id(1), "P1");
    room.join(id(2), "P2", "u2");
    for (let n = 3; n <= 4; n++) room.join(id(n), `P${n}`);
    room.updateSettings(id(1), SETTINGS);
    room.start(id(1));
    await toRound(room, outbox, 2);
    room.leave(id(2));
    await finishGame(room, outbox, 5);
    const game = recorder.games[0]!;
    expect(game.players.find((p) => p.userId === "u2")?.seatId).toBe("s2");
    const missed = game.rounds[1]!.scores.find((s) => s.seatId === "s2")!;
    expect(missed).toMatchObject({ total: 0, missed: true });
  });

  it("an unsaved seat holds no account and its own snapshot says so", () => {
    const { room } = makeRoom();
    room.join(id(1), "P1", undefined, true);
    room.join(id(2), "P2");
    expect(room.snapshot(id(1)).unsaved).toBe(true);
    expect(room.snapshot(id(2)).unsaved).toBeUndefined();
  });

  it("a join that arrives after the room closed is refused", () => {
    const { room } = makeRoom();
    room.join(id(1), "P1");
    room.leave(id(1)); // last player leaves the lobby: the room closes
    expect(room.join(id(2), "P2")).toEqual({ ok: false, error: "room-not-found" });
  });
});
