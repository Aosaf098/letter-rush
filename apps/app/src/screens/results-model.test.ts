import type { PlayerRoundScore, ScoredAnswer } from "@letter-rush/game-core";
import type { PublicPlayer, PublicStanding, RoundResults } from "@letter-rush/protocol";
import { describe, expect, it } from "vitest";
import { answerRows, finalRows, footer, scoreLine, standingsRows } from "./results-model";

const players: PublicPlayer[] = ["Sam", "Lina", "Omar", "Priya"].map((nickname, i) => ({
  seatId: `s${i + 1}`,
  nickname,
  connected: true,
  isHost: i === 0,
}));
const nameOf = (seatId: string) => players.find((p) => p.seatId === seatId)!.nickname;

const answer = (
  text: string,
  check: ScoredAnswer["check"],
  points = 0,
  sharedWith: string[] = [],
): ScoredAnswer => ({
  text,
  check,
  points,
  duplicate: sharedWith.length > 0,
  sharedWith,
});

const RESULTS: RoundResults = {
  round: 3,
  letter: "M",
  scores: [
    {
      seatId: "s1",
      total: 20,
      missed: false,
      answers: {
        name: answer("Maya", { status: "valid", entry: "Maya", key: "maya", corrected: false }, 10),
        country: answer(
          "Mexico",
          { status: "valid", entry: "Mexico", key: "mexico", corrected: false },
          0,
          ["s3"],
        ),
        fruit: answer(
          "Mangoo",
          { status: "valid", entry: "Mango", key: "mango", corrected: true },
          10,
        ),
        animal: answer("Mint", { status: "invalid", reason: { code: "not-in-list" } }),
      } satisfies PlayerRoundScore["answers"],
    },
    { seatId: "s2", total: 30, missed: false, answers: {} },
    { seatId: "s3", total: 20, missed: false, answers: {} },
    { seatId: "s4", total: 0, missed: true, answers: {} },
  ],
  totals: { s1: 80, s2: 110, s3: 80, s4: 40 },
  last: false,
  openToAllAt: 60_000,
};

describe("results model", () => {
  it("answer rows follow the chosen categories, with picture entry, note and pill", () => {
    expect(answerRows(RESULTS, "s1", ["name", "country", "fruit", "animal"], nameOf)).toEqual([
      {
        category: "name",
        label: "Name",
        text: "Maya",
        entry: "Maya",
        status: "scored",
        pill: "+10",
      },
      {
        category: "country",
        label: "Country",
        text: "Mexico",
        entry: "Mexico",
        status: "duplicate",
        pill: "Duplicate",
        note: "Omar too",
      },
      {
        category: "fruit",
        label: "Fruit",
        text: "Mangoo",
        entry: "Mango",
        status: "scored",
        pill: "+10",
        note: "read as Mango",
      },
      {
        category: "animal",
        label: "Animal",
        text: "Mint",
        entry: undefined,
        status: "invalid",
        pill: "Invalid",
        note: "not an animal",
      },
    ]);
  });

  it("a missed round has no answer rows", () => {
    expect(answerRows(RESULTS, "s4", ["name", "country", "fruit", "animal"], nameOf)).toBeNull();
  });

  it("standings by total, round points or Missed, and who you are", () => {
    expect(standingsRows(RESULTS, players, "s1")).toEqual([
      { seatId: "s2", place: 1, name: "Lina", round: "+30", total: 110, you: false },
      { seatId: "s1", place: 2, name: "Sam (you)", round: "+20", total: 80, you: true },
      { seatId: "s3", place: 2, name: "Omar", round: "+20", total: 80, you: false },
      { seatId: "s4", place: 4, name: "Priya", round: "Missed", total: 40, you: false },
    ]);
  });

  it("footer: the host gets the button, everyone else a wait line", () => {
    expect(footer(RESULTS, true, "Sam", 0)).toEqual({ kind: "button", label: "Start next round" });
    expect(footer({ ...RESULTS, last: true }, true, "Sam", 0)).toEqual({
      kind: "button",
      label: "Show final scores",
    });
    expect(footer(RESULTS, false, "Sam", 59_999)).toEqual({
      kind: "wait",
      text: "Waiting for Sam to start the next round.",
    });
    expect(footer({ ...RESULTS, last: true }, false, "Sam", 0)).toEqual({
      kind: "wait",
      text: "Waiting for Sam to show the final scores.",
    });
  });

  it("host fallback: after 60 s everyone gets the button", () => {
    expect(footer(RESULTS, false, "Sam", 60_000)).toEqual({
      kind: "button",
      label: "Start next round",
    });
    expect(footer({ ...RESULTS, last: true }, false, "Sam", 75_000)).toEqual({
      kind: "button",
      label: "Show final scores",
    });
  });

  it("final rows with perfect rounds", () => {
    const standings: PublicStanding[] = [
      { seatId: "s2", total: 260, rounds40: 3, rounds30: 0, rounds20: 0, place: 1, winner: true },
      { seatId: "s1", total: 260, rounds40: 1, rounds30: 0, rounds20: 0, place: 2, winner: false },
      { seatId: "s4", total: 12, rounds40: 0, rounds30: 0, rounds20: 0, place: 3, winner: false },
    ];
    expect(finalRows(standings, players, "s1")).toEqual([
      { seatId: "s2", place: 1, name: "Lina", perfect: "3 perfect rounds", total: 260, you: false },
      {
        seatId: "s1",
        place: 2,
        name: "Sam (you)",
        perfect: "1 perfect round",
        total: 260,
        you: true,
      },
      {
        seatId: "s4",
        place: 3,
        name: "Priya",
        perfect: "No perfect rounds",
        total: 12,
        you: false,
      },
    ]);
  });
});

describe("score line (wide round results)", () => {
  it("says which number is the round and which is the total", () => {
    expect(scoreLine({ total: 20, missed: false }, 50)).toBe(
      "You scored 20 this round · 50 in total",
    );
    expect(scoreLine({ total: 0, missed: true }, 50)).toBe("You missed this round · 50 in total");
    expect(scoreLine(undefined, 0)).toBe("You scored 0 this round · 0 in total");
  });
});
