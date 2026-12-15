import { describe, expect, it } from "vitest";
import { InMemoryGameRecorder, type GameRecord } from "./game-recorder";

const record = (code: string): GameRecord => ({
  code,
  startedAt: 1,
  endedAt: 2,
  settings: {
    rounds: 5,
    timerSeconds: 45,
    mode: "strict",
    categories: ["name", "country", "flower", "fruit"],
  },
  players: [{ playerId: "player-1", seatId: "s1", nickname: "Sam" }],
  rounds: [],
  standings: [],
});

describe("InMemoryGameRecorder", () => {
  it("keeps recorded games in order", async () => {
    const recorder = new InMemoryGameRecorder();
    await recorder.record(record("AAAAA"));
    await recorder.record(record("BBBBB"));
    expect(recorder.games.map((g) => g.code)).toEqual(["AAAAA", "BBBBB"]);
  });
});
