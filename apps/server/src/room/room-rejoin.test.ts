import type { GameSettings } from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answersFor, FOUR, id, makeRoom, seat } from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 60, mode: "lenient", categories: FOUR };
const CYCLE_MS = 60_000 + 1_000 + 10_000;
const TWO_MINUTES = 120_000;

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
  const t0 = Date.now();
  made.room.start(id(1));
  const toRound = (n: number) => vi.advanceTimersByTimeAsync(t0 + (n - 1) * CYCLE_MS - Date.now());
  const toResultsOf = (n: number) =>
    vi.advanceTimersByTimeAsync(t0 + (n - 1) * CYCLE_MS + 61_000 - Date.now());
  return { ...made, t0, toRound, toResultsOf };
}

describe("Rejoin and missed rounds", () => {
  it("rejoin takes back the seat and gets the running round", async () => {
    const { room, outbox, toRound } = startGame();
    await toRound(2);
    room.submitAnswers(id(3), 2, { name: "B name" });
    room.disconnect(id(3));
    expect(outbox.last("room:player-connection")).toEqual({ playerId: id(3), connected: false });
    const result = room.join(id(3), "Someone else");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { snapshot } = result;
    expect(snapshot.players).toHaveLength(4);
    expect(snapshot.players[2]).toMatchObject({ playerId: id(3), nickname: "P3", connected: true });
    expect(snapshot.phase).toBe("playing");
    expect(snapshot.rounds.map((r) => r.letter)).toEqual(["A"]);
    expect(snapshot.current).toMatchObject({
      round: 2,
      letter: "B",
      countdown: null,
      yourAnswers: { name: "B name" },
      youAreDone: false,
    });
    expect(snapshot.current!.endsAt).toBe(outbox.last("round:started").endsAt);
    expect(outbox.last("room:player-connection")).toEqual({ playerId: id(3), connected: true });
  });

  it("a missed round scores 0 and the player is scored again after rejoining", async () => {
    const { room, outbox, toRound, toResultsOf } = startGame();
    await toRound(2);
    room.disconnect(id(3));
    await toResultsOf(2);
    expect(outbox.last("round:results").scores[2]).toMatchObject({
      playerId: id(3),
      total: 0,
      missed: true,
    });
    await toRound(3);
    room.join(id(3), "P3");
    room.submitAnswers(id(3), 3, answersFor("C"));
    await toResultsOf(3);
    expect(outbox.last("round:results").scores[2]).toMatchObject({ total: 40, missed: false });
    expect(outbox.last("round:results").totals[id(3)]).toBe(40);
  });

  it("a missed player's typed answers are dropped and don't cancel anyone", async () => {
    const { room, outbox, toResultsOf } = startGame();
    room.submitAnswers(id(1), 1, { name: "A name" });
    room.submitAnswers(id(3), 1, { name: "A name" });
    room.disconnect(id(3));
    await toResultsOf(1);
    const scores = outbox.last("round:results").scores;
    expect(scores[0]!.total).toBe(10);
    expect(scores[2]).toMatchObject({ total: 0, missed: true, answers: {} });
  });

  it("answers locked with Done still count after a disconnect", async () => {
    const { room, outbox, toResultsOf } = startGame();
    room.submitAnswers(id(1), 1, { name: "A name" });
    room.done(id(3), 1, answersFor("A"));
    room.disconnect(id(3));
    await toResultsOf(1);
    const scores = outbox.last("round:results").scores;
    expect(scores[0]!.total).toBe(0);
    expect(scores[2]).toMatchObject({ total: 30, missed: false });
  });
});

describe("Lobby seats", () => {
  it("a disconnected player's lobby seat is freed after 2 minutes", async () => {
    const { room, outbox } = makeRoom();
    seat(room, 3);
    room.disconnect(id(1));
    await vi.advanceTimersByTimeAsync(TWO_MINUTES - 1);
    expect(room.snapshot(id(2)).players).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(1);
    expect(room.snapshot(id(2)).players.map((p) => p.playerId)).toEqual([id(2), id(3)]);
    expect(outbox.last("room:player-left")).toEqual({ playerId: id(1) });
    expect(outbox.last("room:host-changed")).toEqual({ playerId: id(2) });
  });

  it("reconnecting within 2 minutes keeps the lobby seat", async () => {
    const { room } = makeRoom();
    seat(room, 2);
    room.disconnect(id(2));
    await vi.advanceTimersByTimeAsync(60_000);
    room.join(id(2), "P2");
    await vi.advanceTimersByTimeAsync(TWO_MINUTES);
    expect(room.snapshot(id(1)).players).toHaveLength(2);
  });

  it("start removes seats whose player is disconnected", () => {
    const { room, outbox } = makeRoom();
    seat(room, 5);
    room.updateSettings(id(1), SETTINGS);
    room.disconnect(id(5));
    expect(room.start(id(1))).toEqual({ ok: true });
    expect(room.snapshot(id(1)).players.map((p) => p.playerId)).toEqual([1, 2, 3, 4].map(id));
    expect(outbox.last("room:player-left")).toEqual({ playerId: id(5) });
    expect(room.join(id(5), "P5")).toEqual({ ok: false, error: "game-running" });
  });
});

describe("Room lifetime", () => {
  it("abandons a game nobody is connected to for 2 minutes, without saving it", async () => {
    const { room, onClose, recorder, outbox } = startGame();
    for (const n of [1, 2, 3, 4]) room.disconnect(id(n));
    await vi.advanceTimersByTimeAsync(TWO_MINUTES - 1);
    expect(onClose).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    const sentBefore = outbox.sent.length;
    await vi.advanceTimersByTimeAsync(10 * CYCLE_MS);
    expect(outbox.sent.length).toBe(sentBefore);
    expect(recorder.games).toHaveLength(0);
  });

  it("a reconnect cancels abandoning", async () => {
    const { room, onClose } = startGame();
    for (const n of [1, 2, 3, 4]) room.disconnect(id(n));
    await vi.advanceTimersByTimeAsync(60_000);
    room.join(id(2), "P2");
    await vi.advanceTimersByTimeAsync(TWO_MINUTES);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes a finished room when everyone has gone, with standings in the snapshot", async () => {
    const { room, onClose, toResultsOf } = startGame();
    await toResultsOf(5);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(room.phase).toBe("finished");
    expect(room.snapshot(id(1)).standings).toHaveLength(4);
    for (const n of [1, 2, 3]) room.disconnect(id(n));
    expect(onClose).not.toHaveBeenCalled();
    room.leave(id(4));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes a finished room 10 minutes after the end", async () => {
    const { onClose, toResultsOf } = startGame();
    await toResultsOf(5);
    await vi.advanceTimersByTimeAsync(10_000 + 600_000 - 1);
    expect(onClose).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("dispose clears every timer", () => {
    const { room } = startGame();
    room.disconnect(id(4));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    room.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});
