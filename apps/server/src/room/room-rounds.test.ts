import {
  rankPlayers,
  ROUND_LETTERS,
  usableLetters,
  type GameSettings,
} from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RoomDeps } from "./room";
import {
  answersFor,
  FOUR,
  id,
  makeLists,
  makeRoom,
  seat,
  sid,
  toResultsOf,
  toRound,
} from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 60, mode: "lenient", categories: FOUR };
const ROUND_MS = 60_000;
const GRACE_MS = 1_000;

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
    const { room, outbox } = startGame();
    expect(room.submitAnswers(id(1), 2, answersFor("A"))).toEqual({
      ok: false,
      error: "wrong-round",
    });
    await toResultsOf(room, outbox, 1);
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
    const { room, outbox } = startGame();
    room.submitAnswers(id(1), 1, answersFor("A"));
    room.submitAnswers(id(1), 1, { name: "A name" });
    await toResultsOf(room, outbox, 1);
    expect(outbox.last("round:results").scores[0]!.total).toBe(10);
  });

  it("two players with the same answer both score 0; a unique valid one scores 10", async () => {
    const { room, outbox } = startGame();
    room.submitAnswers(id(1), 1, { name: "A name" });
    room.submitAnswers(id(2), 1, { name: "a  NAME" });
    room.submitAnswers(id(3), 1, { name: "A name two" });
    await toResultsOf(room, outbox, 1);
    const totals = outbox.last("round:results").scores.map((s) => [s.seatId, s.total]);
    expect(totals).toEqual([
      [sid(1), 0],
      [sid(2), 0],
      [sid(3), 10],
      [sid(4), 0],
    ]);
  });

  it("round:results carries the letter, every player's round score and the game totals", async () => {
    const { room, outbox } = startGame();
    room.submitAnswers(id(1), 1, answersFor("A"));
    await toRound(room, outbox, 2);
    room.submitAnswers(id(1), 2, answersFor("B"));
    room.submitAnswers(id(2), 2, { fruit: "B fruit two" });
    await toResultsOf(room, outbox, 2);
    const results = outbox.last("round:results");
    expect(results).toMatchObject({ round: 2, letter: "B", last: false });
    expect(results.scores.map((s) => [s.seatId, s.total, s.missed])).toEqual([
      [sid(1), 40, false],
      [sid(2), 10, false],
      [sid(3), 0, false],
      [sid(4), 0, false],
    ]);
    expect(results.totals).toEqual({ [sid(1)]: 80, [sid(2)]: 10, [sid(3)]: 0, [sid(4)]: 0 });
  });

  it("a 20-round game uses 20 different letters, all usable, never Q, X or Z", async () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    // Lists with no answers for B or K in any category: those letters must never be picked.
    const lists = makeLists(ROUND_LETTERS.filter((l) => l !== "B" && l !== "K"));
    const { room, outbox } = startGame({ rounds: 20 }, { random, lists });
    await toResultsOf(room, outbox, 20);
    const letters = outbox.of("round:started").map((s) => s.letter);
    expect(letters).toHaveLength(20);
    expect(new Set(letters).size).toBe(20);
    const usable = usableLetters(lists, FOUR);
    expect(letters.every((l) => usable.includes(l))).toBe(true);
    expect(letters.some((l) => ["Q", "X", "Z", "B", "K"].includes(l))).toBe(false);
  });

  it("game:finished comes when the host shows the final scores, ranked by rankPlayers", async () => {
    const { room, outbox } = startGame();
    const letters = "ABCDE";
    for (let n = 1; n <= 5; n++) {
      const l = letters[n - 1]!;
      await toRound(room, outbox, n);
      room.submitAnswers(id(1), n, answersFor(l)); // 40 every round: 200
      // Players 2 and 3 tie on 40; player 2 wins the tie-break with one 40-point round.
      room.submitAnswers(id(2), n, n === 1 ? answersFor(l, FOUR, " two") : {});
      const two = { name: `${l} name two`, fruit: `${l} fruit two` };
      room.submitAnswers(id(3), n, n === 2 || n === 3 ? two : {});
      await toResultsOf(room, outbox, n);
    }
    expect(outbox.last("round:results")).toMatchObject({ round: 5, last: true });
    expect(outbox.of("game:finished")).toHaveLength(0);
    room.nextRound(id(1), 5);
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
    const { room, outbox, recorder, t0 } = startGame();
    room.submitAnswers(id(1), 1, answersFor("A"));
    await toResultsOf(room, outbox, 5);
    room.nextRound(id(1), 5);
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
    const { room, outbox } = startGame({}, { recorder });
    await toResultsOf(room, outbox, 5);
    room.nextRound(id(1), 5);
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
  });
});
