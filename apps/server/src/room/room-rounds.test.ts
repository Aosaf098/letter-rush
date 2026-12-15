import {
  rankPlayers,
  ROUND_LETTERS,
  usableLetters,
  type GameSettings,
} from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RoomDeps } from "./room";
import { answersFor, FOUR, id, makeLists, makeRoom, seat, sid } from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 60, mode: "lenient", categories: FOUR };
const ROUND_MS = 60_000;
const GRACE_MS = 1_000;
const RESULTS_MS = 10_000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  vi.useRealTimers();
});

function startGame(settings: Partial<GameSettings> = {}, deps: Partial<RoomDeps> = {}) {
  const made = makeRoom(deps);
  const ids = seat(made.room, 4);
  made.room.updateSettings(id(1), { ...SETTINGS, ...settings });
  const t0 = Date.now();
  const started = made.room.start(id(1));
  if (!started.ok) throw new Error(`start failed: ${started.error}`);
  return { ...made, ids, t0 };
}

const CYCLE_MS = ROUND_MS + GRACE_MS + RESULTS_MS;

/** Moves to the moment round `n` starts (no Done pressed in earlier rounds). */
async function toRound(n: number, t0: number) {
  await vi.advanceTimersByTimeAsync(t0 + (n - 1) * CYCLE_MS - Date.now());
}

/** Moves to the moment round `n`'s results are sent (no Done pressed). */
async function toResultsOf(n: number, t0: number) {
  const roundStart = t0 + (n - 1) * (ROUND_MS + GRACE_MS + RESULTS_MS);
  await vi.advanceTimersByTimeAsync(roundStart + ROUND_MS + GRACE_MS - Date.now());
}

describe("Room rounds", () => {
  it("round:started goes to all with one letter and endsAt", () => {
    const { outbox, t0 } = startGame();
    const started = outbox.of("round:started");
    expect(started).toEqual([{ round: 1, letter: "A", endsAt: t0 + ROUND_MS, serverNow: t0 }]);
    expect(outbox.sent.find((s) => s.event === "round:started")?.to).toBe("all");
  });

  it("sends round:results only after endsAt + grace", async () => {
    const { outbox } = startGame();
    await vi.advanceTimersByTimeAsync(ROUND_MS + GRACE_MS - 1);
    expect(outbox.of("round:results")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(outbox.of("round:results")).toHaveLength(1);
  });

  it("accepts answers during the grace period", async () => {
    const { room, outbox } = startGame();
    await vi.advanceTimersByTimeAsync(ROUND_MS + 500);
    expect(room.submitAnswers(id(1), 1, answersFor("A"))).toEqual({ ok: true });
    await vi.advanceTimersByTimeAsync(500);
    expect(outbox.last("round:results").scores[0]!.total).toBe(40);
  });

  it("refuses answers after the round is scored, and for another round", async () => {
    const { room, t0 } = startGame();
    expect(room.submitAnswers(id(1), 2, answersFor("A"))).toEqual({
      ok: false,
      error: "wrong-round",
    });
    await toResultsOf(1, t0);
    expect(room.submitAnswers(id(1), 1, answersFor("A"))).toEqual({
      ok: false,
      error: "round-closed",
    });
  });

  it("refuses malformed answers and players without a seat", () => {
    const { room } = startGame();
    expect(room.submitAnswers(id(1), 1, { name: 7 })).toEqual({ ok: false, error: "bad-input" });
    expect(room.submitAnswers(id(1), "1", {})).toEqual({ ok: false, error: "bad-input" });
    expect(room.submitAnswers("stranger-1", 1, {})).toEqual({ ok: false, error: "not-in-room" });
  });

  it("keeps only the latest answers a player sent", async () => {
    const { room, outbox, t0 } = startGame();
    room.submitAnswers(id(1), 1, answersFor("A"));
    room.submitAnswers(id(1), 1, { name: "A name" });
    await toResultsOf(1, t0);
    expect(outbox.last("round:results").scores[0]!.total).toBe(10);
  });

  it("two players with the same answer both score 0; a unique valid one scores 10", async () => {
    const { room, outbox, t0 } = startGame();
    room.submitAnswers(id(1), 1, { name: "A name" });
    room.submitAnswers(id(2), 1, { name: "a  NAME" });
    room.submitAnswers(id(3), 1, { name: "A name two" });
    await toResultsOf(1, t0);
    const totals = outbox.last("round:results").scores.map((s) => [s.seatId, s.total]);
    expect(totals).toEqual([
      [sid(1), 0],
      [sid(2), 0],
      [sid(3), 10],
      [sid(4), 0],
    ]);
  });

  it("round:results carries the letter, every player's round score and the game totals", async () => {
    const { room, outbox, t0 } = startGame();
    room.submitAnswers(id(1), 1, answersFor("A"));
    await toRound(2, t0);
    room.submitAnswers(id(1), 2, answersFor("B"));
    room.submitAnswers(id(2), 2, { fruit: "B fruit two" });
    await toResultsOf(2, t0);
    const results = outbox.last("round:results");
    expect(results).toMatchObject({ round: 2, letter: "B", last: false });
    expect(results.nextAt).toBe(Date.now() + RESULTS_MS);
    expect(results.scores.map((s) => [s.seatId, s.total, s.missed])).toEqual([
      [sid(1), 40, false],
      [sid(2), 10, false],
      [sid(3), 0, false],
      [sid(4), 0, false],
    ]);
    expect(results.totals).toEqual({ [sid(1)]: 80, [sid(2)]: 10, [sid(3)]: 0, [sid(4)]: 0 });
  });

  it("starts the next round after the results pause", async () => {
    const { outbox, t0 } = startGame();
    await toResultsOf(1, t0);
    await vi.advanceTimersByTimeAsync(RESULTS_MS - 1);
    expect(outbox.of("round:started")).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(outbox.last("round:started")).toMatchObject({ round: 2, letter: "B" });
  });

  it("a 20-round game uses 20 different letters, all usable, never Q, X or Z", async () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    // Lists with no answers for B or K in any category: those letters must never be picked.
    const lists = makeLists(ROUND_LETTERS.filter((l) => l !== "B" && l !== "K"));
    const { outbox, t0 } = startGame({ rounds: 20 }, { random, lists });
    await toResultsOf(20, t0);
    const letters = outbox.of("round:started").map((s) => s.letter);
    expect(letters).toHaveLength(20);
    expect(new Set(letters).size).toBe(20);
    const usable = usableLetters(lists, FOUR);
    expect(letters.every((l) => usable.includes(l))).toBe(true);
    expect(letters.some((l) => ["Q", "X", "Z", "B", "K"].includes(l))).toBe(false);
  });

  it("game:finished comes after the last results pause, ranked by rankPlayers", async () => {
    const { room, outbox, t0 } = startGame();
    const letters = "ABCDE";
    for (let n = 1; n <= 5; n++) {
      const l = letters[n - 1]!;
      await toRound(n, t0);
      room.submitAnswers(id(1), n, answersFor(l)); // 40 every round: 200
      // Players 2 and 3 tie on 40; player 2 wins the tie-break with one 40-point round.
      room.submitAnswers(id(2), n, n === 1 ? answersFor(l, FOUR, " two") : {});
      const two = { name: `${l} name two`, fruit: `${l} fruit two` };
      room.submitAnswers(id(3), n, n === 2 || n === 3 ? two : {});
      await toResultsOf(n, t0);
    }
    expect(outbox.last("round:results")).toMatchObject({ round: 5, last: true });
    expect(outbox.of("game:finished")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(RESULTS_MS);
    const results = outbox.of("round:results");
    const roundTotals = Object.fromEntries(
      [sid(1), sid(2), sid(3), sid(4)].map((p) => [
        p,
        results.map((r) => r.scores.find((s) => s.seatId === p)!.total),
      ]),
    );
    const { standings } = outbox.last("game:finished");
    expect(standings).toEqual(
      rankPlayers(roundTotals).map(({ playerId, ...rest }) => ({ seatId: playerId, ...rest })),
    );
    expect(standings.map((s) => [s.seatId, s.total, s.place])).toEqual([
      [sid(1), 200, 1],
      [sid(2), 40, 2],
      [sid(3), 40, 3],
      [sid(4), 0, 4],
    ]);
    expect(room.phase).toBe("finished");
  });

  it("the recorder gets one GameRecord for the finished game", async () => {
    const { room, recorder, t0 } = startGame();
    room.submitAnswers(id(1), 1, answersFor("A"));
    await toResultsOf(5, t0);
    await vi.advanceTimersByTimeAsync(RESULTS_MS);
    expect(recorder.games).toHaveLength(1);
    const game = recorder.games[0]!;
    expect(game).toMatchObject({
      code: "ABCDE",
      startedAt: t0,
      endedAt: Date.now(),
      settings: SETTINGS,
    });
    expect(game.players).toEqual(
      [1, 2, 3, 4].map((n) => ({ playerId: id(n), seatId: sid(n), nickname: `P${n}` })),
    );
    expect(game.rounds.map((r) => r.letter)).toEqual(["A", "B", "C", "D", "E"]);
    expect(game.rounds[0]!.scores[0]!.total).toBe(40);
    expect(game.standings[0]).toMatchObject({ seatId: sid(1), total: 40, winner: true });
  });

  it("a failing recorder does not stop game:finished", async () => {
    const recorder = { record: vi.fn().mockRejectedValue(new Error("db down")) };
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { outbox, t0 } = startGame({}, { recorder });
    await toResultsOf(5, t0);
    await vi.advanceTimersByTimeAsync(RESULTS_MS);
    expect(outbox.of("game:finished")).toHaveLength(1);
    expect(recorder.record).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it("scales every duration with timing.scale", async () => {
    const { outbox, t0 } = startGame({}, { timing: { scale: 0.01 } });
    expect(outbox.last("round:started").endsAt).toBe(t0 + 600);
    await vi.advanceTimersByTimeAsync(600 + 10);
    expect(outbox.of("round:results")).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(100);
    expect(outbox.of("round:started")).toHaveLength(2);
  });
});
