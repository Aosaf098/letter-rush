import type { GameSettings } from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FOUR, id, makeRoom, runOutRound, seat, sid } from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 60, mode: "lenient", categories: FOUR };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  vi.useRealTimers();
});

function startGame() {
  const made = makeRoom();
  seat(made.room, 4);
  made.room.updateSettings(id(1), SETTINGS);
  made.room.start(id(1));
  return made;
}

describe("host hand-over during the game", () => {
  it("the host drops between rounds: after 15 s the earliest connected player is host", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    room.disconnect(id(1));
    await vi.advanceTimersByTimeAsync(14_999);
    expect(outbox.of("room:host-changed")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(outbox.last("room:host-changed")).toEqual({ seatId: sid(2) });
    expect(room.nextRound(id(2), 1)).toEqual({ ok: true });
  });

  it("the old host returns as a normal player", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    room.disconnect(id(1));
    await vi.advanceTimersByTimeAsync(15_000);
    room.join(id(1), "P1");
    expect(room.snapshot(id(1)).players.find((p) => p.isHost)?.seatId).toBe(sid(2));
    expect(room.nextRound(id(1), 1)).toEqual({ ok: false, error: "not-host" });
  });

  it("a host back within 15 s stays host", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    room.disconnect(id(1));
    await vi.advanceTimersByTimeAsync(10_000);
    room.join(id(1), "P1");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(outbox.of("room:host-changed")).toHaveLength(0);
    expect(room.nextRound(id(1), 1)).toEqual({ ok: true });
  });

  it("also applies mid-round", async () => {
    const { room, outbox } = startGame();
    room.disconnect(id(1));
    await vi.advanceTimersByTimeAsync(15_000);
    expect(outbox.last("room:host-changed")).toEqual({ seatId: sid(2) });
  });

  it("nobody connected when the 15 s end: the next player to reconnect becomes host", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    for (const n of [1, 2, 3, 4]) room.disconnect(id(n));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(outbox.of("room:host-changed")).toHaveLength(0);
    room.join(id(3), "P3");
    expect(outbox.last("room:host-changed")).toEqual({ seatId: sid(3) });
    expect(room.nextRound(id(3), 1)).toEqual({ ok: true });
  });

  it("unless the old host is the one who reconnects first", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    for (const n of [1, 2, 3, 4]) room.disconnect(id(n));
    await vi.advanceTimersByTimeAsync(20_000);
    room.join(id(1), "P1");
    room.join(id(2), "P2");
    expect(outbox.of("room:host-changed")).toHaveLength(0);
    expect(room.nextRound(id(1), 1)).toEqual({ ok: true });
  });

  it("the same reconnect rule works in the lobby", async () => {
    const { room, outbox } = makeRoom();
    seat(room, 4);
    for (const n of [1, 2, 3, 4]) room.disconnect(id(n));
    await vi.advanceTimersByTimeAsync(20_000);
    room.join(id(4), "P4");
    expect(outbox.last("room:host-changed")).toEqual({ seatId: sid(4) });
  });
});

describe("the host presses Leave during the game", () => {
  it("mid-round: the earliest connected player is host at once", () => {
    const { room, outbox } = startGame();
    room.leave(id(1));
    expect(outbox.last("room:host-changed")).toEqual({ seatId: sid(2) });
  });

  it("between rounds: the new host can start the next round at once", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    room.leave(id(1));
    expect(outbox.last("room:host-changed")).toEqual({ seatId: sid(2) });
    expect(room.nextRound(id(2), 1)).toEqual({ ok: true });
  });

  it("the old host keeps their seat and rejoins as a normal player", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    room.leave(id(1));
    const seat1 = room.snapshot(id(2)).players.find((p) => p.seatId === sid(1));
    expect(seat1).toEqual(expect.objectContaining({ connected: false, isHost: false }));
    room.join(id(1), "P1");
    expect(room.snapshot(id(1)).players.find((p) => p.isHost)?.seatId).toBe(sid(2));
    expect(room.nextRound(id(1), 1)).toEqual({ ok: false, error: "not-host" });
  });

  it("nobody else connected: the next player to reconnect becomes host", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    for (const n of [2, 3, 4]) room.disconnect(id(n));
    room.leave(id(1));
    expect(outbox.of("room:host-changed")).toHaveLength(0);
    room.join(id(3), "P3");
    expect(outbox.last("room:host-changed")).toEqual({ seatId: sid(3) });
  });

  it("a player who isn't host keeps their seat and the host stays", () => {
    const { room, outbox } = startGame();
    room.leave(id(3));
    expect(outbox.of("room:host-changed")).toHaveLength(0);
    const seat3 = room.snapshot(id(1)).players.find((p) => p.seatId === sid(3));
    expect(seat3).toEqual(expect.objectContaining({ connected: false }));
  });
});
