import type { RoundScore } from "@letter-rush/protocol";
import { describe, expect, it } from "vitest";
import type { GameRecord } from "./game-recorder";
import { historyRows } from "./history-rows";

const score = (seatId: string, total: number, missed = false): RoundScore => ({
  seatId,
  total,
  missed,
  answers: {},
});

const GAME: GameRecord = {
  code: "K7M2Q",
  startedAt: Date.UTC(2026, 11, 19, 21, 0),
  endedAt: Date.UTC(2026, 11, 19, 21, 40),
  settings: {
    rounds: 5,
    timerSeconds: 45,
    mode: "lenient",
    categories: ["name", "country", "flower", "fruit"],
  },
  players: [
    { playerId: "player-1", seatId: "s1", nickname: "Sam", userId: "u-sam" },
    { playerId: "player-2", seatId: "s2", nickname: "Lina" },
    { playerId: "player-3", seatId: "s3", nickname: "Omar", userId: "u-omar" },
  ],
  rounds: [
    { round: 1, letter: "M", scores: [score("s1", 40), score("s2", 30), score("s3", 0, true)] },
    { round: 2, letter: "B", scores: [score("s1", 20), score("s2", 30), score("s3", 10)] },
  ],
  standings: [
    { seatId: "s2", total: 60, rounds40: 0, rounds30: 2, rounds20: 0, place: 1, winner: true },
    { seatId: "s1", total: 60, rounds40: 1, rounds30: 0, rounds20: 1, place: 2, winner: false },
    { seatId: "s3", total: 10, rounds40: 0, rounds30: 0, rounds20: 0, place: 3, winner: false },
  ],
};

describe("historyRows", () => {
  it("makes one row per signed-in player and none for guests", () => {
    expect(historyRows(GAME).map((r) => r.user_id)).toEqual(["u-sam", "u-omar"]);
  });

  it("holds the game's date, code, settings and standings with nicknames", () => {
    const [sam] = historyRows(GAME);
    expect(sam).toMatchObject({
      room_code: "K7M2Q",
      started_at: "2026-12-19T21:00:00.000Z",
      ended_at: "2026-12-19T21:40:00.000Z",
      settings: GAME.settings,
      my_seat_id: "s1",
      my_place: 2,
      my_total: 60,
    });
    expect(sam!.standings.map((s) => [s.nickname, s.place, s.total])).toEqual([
      ["Lina", 1, 60],
      ["Sam", 2, 60],
      ["Omar", 3, 10],
    ]);
  });

  it("holds only that player's own rounds, missed ones included", () => {
    const omar = historyRows(GAME)[1]!;
    expect(omar.rounds).toEqual([
      { round: 1, letter: "M", total: 0, missed: true, answers: {} },
      { round: 2, letter: "B", total: 10, missed: false, answers: {} },
    ]);
  });

  it("never holds a player ID", () => {
    expect(JSON.stringify(historyRows(GAME))).not.toMatch(/player-\d/);
  });

  it("no signed-in players: no rows", () => {
    const guests = { ...GAME, players: GAME.players.map((p) => ({ ...p, userId: undefined })) };
    expect(historyRows(guests)).toEqual([]);
  });
});
