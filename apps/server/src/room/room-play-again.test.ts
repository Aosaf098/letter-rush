import type { GameSettings } from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answersFor, FOUR, id, makeRoom, seat } from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 45, mode: "strict", categories: FOUR };
const GAME_MS = 5 * (45_000 + 1_000 + 10_000);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  vi.useRealTimers();
});

async function finishedGame(players = 5) {
  const made = makeRoom();
  seat(made.room, players);
  made.room.updateSettings(id(1), SETTINGS);
  made.room.start(id(1));
  made.room.submitAnswers(id(1), 1, answersFor("A"));
  await vi.advanceTimersByTimeAsync(GAME_MS);
  expect(made.room.phase).toBe("finished");
  return made;
}

describe("Play again", () => {
  it("returns the room to its lobby with the same settings and host", async () => {
    const { room, outbox } = await finishedGame(4);
    const result = room.playAgain(id(3));
    expect(result.ok).toBe(true);
    expect(room.phase).toBe("lobby");
    if (!result.ok) return;
    expect(result.snapshot).toMatchObject({
      phase: "lobby",
      settings: SETTINGS,
      rounds: [],
      current: null,
      standings: null,
    });
    expect(result.snapshot.players.find((p) => p.isHost)?.playerId).toBe(id(1));
    expect(outbox.last("room:lobby")).toEqual({
      players: result.snapshot.players,
      settings: SETTINGS,
    });
  });

  it("disconnected players lose their seats", async () => {
    const { room } = await finishedGame(5);
    room.disconnect(id(4));
    room.playAgain(id(1));
    expect(room.snapshot(id(1)).players.map((p) => p.playerId)).toEqual([1, 2, 3, 5].map(id));
  });

  it("if the host was disconnected, the earliest connected player becomes host", async () => {
    const { room, outbox } = await finishedGame(5);
    room.disconnect(id(1));
    room.disconnect(id(2));
    room.playAgain(id(4));
    expect(room.snapshot(id(3)).players.find((p) => p.isHost)?.playerId).toBe(id(3));
    expect(outbox.last("room:host-changed")).toEqual({ playerId: id(3) });
  });

  it("is refused before the game has finished, and from players without a seat", async () => {
    const { room } = makeRoom();
    seat(room, 4);
    expect(room.playAgain(id(1))).toEqual({ ok: false, error: "wrong-phase" });
    room.start(id(1));
    expect(room.playAgain(id(1))).toEqual({ ok: false, error: "wrong-phase" });
    const done = await finishedGame(4);
    expect(done.room.playAgain("stranger-1")).toEqual({ ok: false, error: "not-in-room" });
  });

  it("a second game starts fresh and is recorded on its own", async () => {
    const { room, outbox, recorder, onClose } = await finishedGame(4);
    room.playAgain(id(2));
    await vi.advanceTimersByTimeAsync(600_000);
    expect(onClose).not.toHaveBeenCalled();
    expect(room.start(id(1))).toEqual({ ok: true });
    expect(outbox.last("round:started")).toMatchObject({ round: 1, letter: "A" });
    room.submitAnswers(id(2), 1, answersFor("A"));
    await vi.advanceTimersByTimeAsync(GAME_MS);
    expect(recorder.games).toHaveLength(2);
    expect(recorder.games[1]!.rounds).toHaveLength(5);
    expect(recorder.games[1]!.standings[0]).toMatchObject({ playerId: id(2), total: 40 });
  });
});
