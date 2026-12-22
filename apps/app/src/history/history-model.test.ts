import type { HistoryRow, RoundResults } from "@letter-rush/protocol";
import { describe, expect, it } from "vitest";
import { gameGraph } from "../logic/graph";
import { answerRows } from "../screens/results-model";
import {
  dateLabel,
  dateTitle,
  isGameId,
  nameOfSeat,
  othersLine,
  placeLine,
  resultLine,
  roundTitle,
  roundsAsResults,
} from "./history-model";

const standing = (seatId: string, nickname: string, place: number, total: number) => ({
  seatId,
  nickname,
  place,
  total,
  rounds40: 0,
  rounds30: 0,
  rounds20: 0,
  winner: place === 1,
});

const ROW: HistoryRow & { id: string } = {
  id: "g1",
  user_id: "u1",
  room_code: "K7M2Q",
  started_at: "2026-12-19T21:00:00.000Z",
  ended_at: "2026-12-19T21:40:00.000Z",
  settings: {
    rounds: 5,
    timerSeconds: 45,
    mode: "lenient",
    categories: ["name", "country", "flower", "fruit"],
  },
  standings: [
    standing("s2", "Sam", 1, 260),
    standing("s4", "Priya", 2, 200),
    standing("s1", "Omar", 3, 150),
    standing("s3", "Lina", 4, 90),
    standing("s5", "Tom", 5, 40),
  ],
  my_seat_id: "s2",
  my_place: 1,
  my_total: 260,
  rounds: [
    {
      round: 1,
      letter: "M",
      total: 30,
      missed: false,
      answers: {
        name: {
          text: "Mia",
          check: { status: "valid", entry: "Mia", key: "mia", corrected: false },
          points: 10,
          duplicate: false,
          sharedWith: [],
        },
        country: {
          text: "Mali",
          check: { status: "valid", entry: "Mali", key: "mali", corrected: false },
          points: 0,
          duplicate: true,
          sharedWith: ["s1"],
        },
      },
    },
    { round: 2, letter: "B", total: 0, missed: true, answers: {} },
    { round: 3, letter: "T", total: 40, missed: false, answers: {} },
  ],
};

describe("history labels", () => {
  it("date and time in the given time zone", () => {
    expect(dateLabel(ROW.ended_at, "UTC")).toBe("Sat 19 Dec · 21:40");
    expect(dateLabel(ROW.ended_at, "Asia/Dhaka")).toBe("Sun 20 Dec · 03:40");
    expect(dateTitle(ROW.ended_at, "UTC")).toBe("Sat 19 Dec");
  });

  it("place line: winner, joint winner, others", () => {
    expect(placeLine(ROW)).toBe("1st of 5 · Won");
    const joint = {
      ...ROW,
      standings: [standing("s2", "Sam", 1, 260), standing("s1", "Omar", 1, 260)],
    };
    expect(placeLine(joint)).toBe("1st of 2 · Joint win");
    expect(placeLine({ ...ROW, my_place: 3 })).toBe("3rd of 5");
  });

  it("result line and the other players", () => {
    expect(resultLine(ROW)).toBe("1st of 5 · 260 points");
    expect(othersLine(ROW)).toBe("with Lina, Omar, Priya, Tom");
  });

  it("round titles", () => {
    expect(roundTitle(ROW.rounds[0]!)).toBe("Round 1 · M · 30 points");
    expect(roundTitle(ROW.rounds[1]!)).toBe("Round 2 · B · Missed: 0 points");
  });

  it("names seats from the saved standings", () => {
    expect(nameOfSeat(ROW)("s1")).toBe("Omar");
    expect(nameOfSeat(ROW)("s9")).toBe("Player");
  });
});

describe("roundsAsResults", () => {
  it("feeds the same game graph the live game showed", () => {
    const live: RoundResults[] = ROW.rounds.map((r, i) => ({
      round: r.round,
      letter: r.letter,
      scores: [
        { seatId: "s2", total: r.total, missed: r.missed, answers: r.answers },
        { seatId: "s1", total: 10, missed: false, answers: {} },
      ],
      totals: {},
      last: i === ROW.rounds.length - 1,
      openToAllAt: 0,
    }));
    expect(gameGraph(roundsAsResults(ROW), ROW.my_seat_id)).toEqual(gameGraph(live, "s2"));
  });

  it("feeds the answer rows, with duplicates named from the standings", () => {
    const [first, second] = roundsAsResults(ROW);
    const rows = answerRows(first!, "s2", ROW.settings.categories, nameOfSeat(ROW))!;
    expect(rows.map((r) => [r.label, r.text])).toEqual([
      ["Name", "Mia"],
      ["Country", "Mali"],
      ["Flower", ""],
      ["Fruit", ""],
    ]);
    expect(rows[1]).toMatchObject({ status: "duplicate" });
    expect(JSON.stringify(rows[1])).toContain("Omar too");
    expect(answerRows(second!, "s2", ROW.settings.categories, nameOfSeat(ROW))).toBeNull();
  });
});

describe("isGameId", () => {
  it("only database IDs reach the query", () => {
    expect(isGameId("3f1c2b9a-8d7e-4c6b-9a5f-1e2d3c4b5a69")).toBe(true);
    expect(isGameId("g1")).toBe(false);
    expect(isGameId("")).toBe(false);
  });
});
