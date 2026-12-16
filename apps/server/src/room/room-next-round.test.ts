import type { GameSettings } from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answersFor, FOUR, id, makeRoom, runOutRound, seat, toResultsOf } from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 60, mode: "lenient", categories: FOUR };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  vi.useRealTimers();
});

function startGame(settings: Partial<GameSettings> = {}) {
  const made = makeRoom();
  seat(made.room, 4);
  made.room.updateSettings(id(1), { ...SETTINGS, ...settings });
  const started = made.room.start(id(1));
  if (!started.ok) throw new Error(`start failed: ${started.error}`);
  return made;
}

describe("the host starts each round", () => {
  it("results stay on screen: no round starts by itself", async () => {
    const { outbox } = startGame();
    await runOutRound(outbox);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(outbox.of("round:started")).toHaveLength(1);
    expect(outbox.last("round:results")).not.toHaveProperty("nextAt");
  });

  it("Start next round by the host starts the next round at once", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    expect(room.nextRound(id(1), 1)).toEqual({ ok: true });
    expect(outbox.last("round:started")).toMatchObject({ round: 2, endsAt: Date.now() + 60_000 });
  });

  it("a guest can't start the next round", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    expect(room.nextRound(id(2), 1)).toEqual({ ok: false, error: "not-host" });
    expect(outbox.of("round:started")).toHaveLength(1);
  });

  it("refuses during a round, for a stale round, twice, and for bad input", async () => {
    const { room, outbox } = startGame();
    expect(room.nextRound(id(1), 1)).toEqual({ ok: false, error: "wrong-phase" });
    await runOutRound(outbox);
    expect(room.nextRound(id(1), 0)).toEqual({ ok: false, error: "bad-input" });
    expect(room.nextRound(id(1), 2)).toEqual({ ok: false, error: "wrong-phase" });
    expect(room.nextRound(id(1), "1")).toEqual({ ok: false, error: "bad-input" });
    expect(room.nextRound("nobody-here", 1)).toEqual({ ok: false, error: "not-in-room" });
    expect(room.nextRound(id(1), 1)).toEqual({ ok: true });
    // A double tap: round 2 is running now.
    expect(room.nextRound(id(1), 1)).toEqual({ ok: false, error: "wrong-phase" });
    expect(outbox.of("round:started").map((r) => r.round)).toEqual([1, 2]);
  });

  it("refuses in the lobby", () => {
    const { room } = makeRoom();
    seat(room, 4);
    expect(room.nextRound(id(1), 1)).toEqual({ ok: false, error: "wrong-phase" });
  });

  it("after the last round, Show final scores sends game:finished", async () => {
    const { room, outbox } = startGame();
    await toResultsOf(room, outbox, 5);
    expect(outbox.last("round:results")).toMatchObject({ round: 5, last: true });
    await vi.advanceTimersByTimeAsync(30_000);
    expect(outbox.of("game:finished")).toHaveLength(0);
    expect(room.phase).toBe("playing");
    expect(room.nextRound(id(2), 5)).toEqual({ ok: false, error: "not-host" });
    expect(room.nextRound(id(1), 5)).toEqual({ ok: true });
    expect(outbox.of("game:finished")).toHaveLength(1);
    expect(outbox.of("round:started")).toHaveLength(5);
    expect(room.phase).toBe("finished");
    expect(room.nextRound(id(1), 5)).toEqual({ ok: false, error: "wrong-phase" });
  });

  it("the game is saved when the last round is scored, before Show final scores", async () => {
    const { room, outbox, recorder } = startGame();
    room.submitAnswers(id(1), 1, answersFor("A"));
    await toResultsOf(room, outbox, 4);
    expect(recorder.games).toHaveLength(0);
    await toResultsOf(room, outbox, 5);
    expect(recorder.games).toHaveLength(1);
    expect(recorder.games[0]!.endedAt).toBe(Date.now());
    expect(recorder.games[0]!.standings[0]).toMatchObject({ total: 40, winner: true });
    room.nextRound(id(1), 5);
    expect(recorder.games).toHaveLength(1);
    expect(outbox.last("game:finished").standings).toEqual(recorder.games[0]!.standings);
  });

  it("a game abandoned while waiting after the last round is still saved", async () => {
    const { room, outbox, recorder, onClose } = startGame();
    await toResultsOf(room, outbox, 5);
    for (const n of [1, 2, 3, 4]) room.disconnect(id(n));
    await vi.advanceTimersByTimeAsync(120_000);
    expect(onClose).toHaveBeenCalled();
    expect(recorder.games).toHaveLength(1);
  });

  it("a player who rejoins while waiting gets the results, with no open round", async () => {
    const { room, outbox } = startGame();
    await runOutRound(outbox);
    room.disconnect(id(3));
    const back = room.join(id(3), "P3");
    expect(back.ok && back.snapshot).toMatchObject({ phase: "playing", current: null });
    expect(back.ok && back.snapshot.rounds.map((r) => r.round)).toEqual([1]);
  });

  describe("host fallback after 60 seconds", () => {
    it("results say when anyone may press: 60 s after they appear", async () => {
      const { outbox } = startGame();
      await runOutRound(outbox);
      expect(outbox.last("round:results").openToAllAt).toBe(Date.now() + 60_000);
    });

    it("a guest can press Start next round once 60 s have passed, not before", async () => {
      const { room, outbox } = startGame();
      await runOutRound(outbox);
      await vi.advanceTimersByTimeAsync(59_999);
      expect(room.nextRound(id(3), 1)).toEqual({ ok: false, error: "not-host" });
      await vi.advanceTimersByTimeAsync(1);
      expect(room.nextRound(id(3), 1)).toEqual({ ok: true });
      expect(outbox.last("round:started").round).toBe(2);
      // The second press does nothing.
      expect(room.nextRound(id(2), 1)).toEqual({ ok: false, error: "wrong-phase" });
      expect(outbox.of("round:started")).toHaveLength(2);
    });

    it("the host keeps the button after 60 s too", async () => {
      const { room, outbox } = startGame();
      await runOutRound(outbox);
      await vi.advanceTimersByTimeAsync(90_000);
      expect(room.nextRound(id(1), 1)).toEqual({ ok: true });
    });

    it("works for Show final scores after the last round", async () => {
      const { room, outbox } = startGame();
      await toResultsOf(room, outbox, 5);
      expect(room.nextRound(id(4), 5)).toEqual({ ok: false, error: "not-host" });
      await vi.advanceTimersByTimeAsync(60_000);
      expect(room.nextRound(id(4), 5)).toEqual({ ok: true });
      expect(outbox.of("game:finished")).toHaveLength(1);
    });

    it("scales with timing.scale", async () => {
      const made = makeRoom({ timing: { scale: 0.01 } });
      seat(made.room, 4);
      made.room.updateSettings(id(1), SETTINGS);
      made.room.start(id(1));
      await runOutRound(made.outbox);
      // Results come at endsAt + grace (10 ms scaled); anyone may press 600 ms later.
      const { endsAt } = made.outbox.last("round:started");
      expect(made.outbox.last("round:results").openToAllAt).toBe(endsAt + 10 + 600);
    });
  });
});
