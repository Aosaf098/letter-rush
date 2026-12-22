import type { GameSettings } from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answersFor, FOUR, id, makeRoom, seat } from "./test-helpers";
import { finishGame } from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 45, mode: "lenient", categories: FOUR };

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("player IDs stay secret", () => {
  // A player ID is the key that takes a seat back. Anyone who saw it could take over the seat.
  it("no message or snapshot carries a player ID; players are named by seat ID", async () => {
    const { room, outbox, recorder } = makeRoom();
    seat(room, 5);
    room.leave(id(5));
    room.updateSettings(id(1), SETTINGS);
    room.start(id(1));
    room.done(id(2), 1, answersFor("A"));
    room.submitAnswers(id(3), 1, answersFor("A"));
    room.disconnect(id(4));
    const midRound = room.snapshot(id(1));
    room.join(id(4), "P4");
    await finishGame(room, outbox, SETTINGS.rounds);
    room.playAgain(id(1));

    const visible = JSON.stringify([outbox.sent, midRound, room.snapshot(id(2))]);
    expect(visible).not.toMatch(/player-\d/);
    expect(midRound.you).toBe("s1");
    expect(midRound.players.map((p) => p.seatId)).toEqual(["s1", "s2", "s3", "s4"]);
    expect(outbox.last("round:countdown").bySeatId).toBe("s2");
    // The saved game keeps the player IDs (Milestone 5 needs them), with their seat IDs.
    expect(recorder.games[0]!.players[0]).toEqual({
      playerId: id(1),
      seatId: "s1",
      nickname: "P1",
    });
  });

  it("a signed-in player's account ID is never sent to anyone", async () => {
    const { room, outbox, recorder } = makeRoom();
    room.join(id(1), "P1", "user-aaaa");
    room.join(id(2), "P2", "user-bbbb");
    for (let n = 3; n <= 4; n++) room.join(id(n), `P${n}`);
    room.updateSettings(id(1), SETTINGS);
    room.start(id(1));
    room.disconnect(id(2));
    room.join(id(2), "P2");
    const midRound = room.snapshot(id(2));
    await finishGame(room, outbox, SETTINGS.rounds);
    room.playAgain(id(1));

    const visible = JSON.stringify([outbox.sent, midRound, room.snapshot(id(1))]);
    expect(visible).not.toMatch(/user-/);
    expect(recorder.games[0]!.players[1]).toMatchObject({ seatId: "s2", userId: "user-bbbb" });
  });
});
