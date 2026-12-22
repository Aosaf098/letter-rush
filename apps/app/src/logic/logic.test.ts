import type { ScoredAnswer } from "@letter-rush/game-core";
import type { PublicStanding, RoundResults } from "@letter-rush/protocol";
import { describe, expect, it } from "vitest";
import { formatClock, offsetFrom, timeLeftMs, wholeSeconds } from "./clock";
import { ERROR_CODES, errorText } from "./errors";
import { gameGraph } from "./graph";
import { ordinal, perfectRoundsText, tieBreakNote, winnerLine } from "./standings";
import { answerNote, joinAnd } from "./wording";

const NAMES: Record<string, string> = { s1: "Sam", s2: "Lina", s3: "Omar", s4: "Priya" };
const names = (seatId: string) => NAMES[seatId] ?? "?";

const valid = (
  entry: string,
  extra: Partial<ScoredAnswer> = {},
  corrected = false,
): ScoredAnswer => ({
  text: entry,
  check: { status: "valid", entry, key: entry.toLowerCase(), corrected },
  points: 10,
  duplicate: false,
  sharedWith: [],
  ...extra,
});
const invalid = (
  text: string,
  reason: Extract<ScoredAnswer["check"], { status: "invalid" }>["reason"],
): ScoredAnswer => ({
  text,
  check: { status: "invalid", reason },
  points: 0,
  duplicate: false,
  sharedWith: [],
});

describe("clock", () => {
  it("timeLeftMs uses the server offset", () => {
    const offset = offsetFrom(10_000, 9_000); // server is 1 s ahead
    expect(timeLeftMs(20_000, offset, 9_000)).toBe(10_000);
  });

  it("a device clock 5 minutes fast still shows the server's time left", () => {
    const skew = 5 * 60_000;
    const offset = offsetFrom(1_000_000, 1_000_000 + skew);
    expect(timeLeftMs(1_042_000, offset, 1_000_000 + skew)).toBe(42_000);
    expect(timeLeftMs(1_042_000, offset, 1_050_000 + skew)).toBe(0);
  });

  it("formats and rounds up to whole seconds", () => {
    expect(formatClock(42_000)).toBe("0:42");
    expect(formatClock(90_000)).toBe("1:30");
    expect(formatClock(100)).toBe("0:01");
    expect(formatClock(0)).toBe("0:00");
    expect(wholeSeconds(6_001)).toBe(7);
  });
});

describe("wording", () => {
  it("a scored answer: +10, no note", () => {
    expect(answerNote(valid("Maya"), "name", "M", names)).toEqual({
      status: "scored",
      pill: "+10",
    });
  });

  it("a lenient correction: read as Mango", () => {
    expect(answerNote(valid("Mango", { text: "Mangoo" }, true), "fruit", "M", names)).toEqual({
      status: "scored",
      pill: "+10",
      note: "read as Mango",
    });
  });

  it("a duplicate names who else wrote it", () => {
    const dup = valid("Mexico", { points: 0, duplicate: true, sharedWith: ["s3"] });
    expect(answerNote(dup, "country", "M", names)).toEqual({
      status: "duplicate",
      pill: "Duplicate",
      note: "Omar too",
    });
    const two = valid("Mexico", { points: 0, duplicate: true, sharedWith: ["s2", "s4"] });
    expect(answerNote(two, "country", "M", names).note).toBe("Lina, Priya too");
  });

  it.each([
    ["not-in-list", "fruit", "not a fruit"],
    ["different-word", "fruit", "not a fruit"],
    ["not-in-list", "animal", "not an animal"],
    ["not-in-list", "name", "not a name"],
    ["not-in-list", "flower", "not a flower"],
    ["banned", "country", "not a country"],
  ] as const)("invalid (%s) in %s: %s", (code, category, note) => {
    expect(answerNote(invalid("Mint", { code }), category, "M", names)).toEqual({
      status: "invalid",
      pill: "Invalid",
      note,
    });
  });

  it("invalid: wrong first letter, and too close to two entries", () => {
    expect(
      answerNote(invalid("Ineapple", { code: "wrong-letter" }), "fruit", "P", names).note,
    ).toBe("doesn't start with P");
    const ambiguous = invalid("Lon", { code: "ambiguous", candidates: ["Lion", "Loon"] });
    expect(answerNote(ambiguous, "animal", "L", names).note).toBe("too close to Lion and Loon");
  });
  it("invalid names: doesn't look like a name, and another list's word is not a name", () => {
    const junk = invalid("fffss", { code: "not-name-like" });
    expect(answerNote(junk, "name", "F", names).note).toBe("doesn't look like a name");
    const mango = invalid("Mango", { code: "not-a-name" });
    expect(answerNote(mango, "name", "M", names).note).toBe("not a name");
  });

  it("blank", () => {
    const blank: ScoredAnswer = {
      text: "",
      check: { status: "blank" },
      points: 0,
      duplicate: false,
      sharedWith: [],
    };
    expect(answerNote(blank, "fruit", "M", names)).toEqual({ status: "blank", pill: "Blank" });
  });

  it("joinAnd", () => {
    expect(joinAnd(["Lina"])).toBe("Lina");
    expect(joinAnd(["Lina", "Sam"])).toBe("Lina and Sam");
    expect(joinAnd(["Lina", "Sam", "Omar"])).toBe("Lina, Sam and Omar");
  });
});

const standing = (
  seatId: string,
  total: number,
  r40: number,
  r30: number,
  r20: number,
  place: number,
): PublicStanding => ({
  seatId,
  total,
  rounds40: r40,
  rounds30: r30,
  rounds20: r20,
  place,
  winner: place === 1,
});

describe("standings", () => {
  it("winner lines for one, two and three winners", () => {
    expect(
      winnerLine([standing("s2", 260, 3, 0, 0, 1), standing("s1", 200, 0, 0, 0, 2)], names),
    ).toBe("Lina wins");
    const two = [standing("s2", 260, 3, 0, 0, 1), standing("s1", 260, 3, 0, 0, 1)];
    expect(winnerLine(two, names)).toBe("Lina and Sam win");
    const three = [...two, standing("s3", 260, 3, 0, 0, 1)];
    expect(winnerLine(three, names)).toBe("Lina, Sam and Omar win");
  });

  it("no tie-break note when the winner's total is not tied", () => {
    expect(
      tieBreakNote([standing("s2", 260, 3, 0, 0, 1), standing("s1", 250, 3, 0, 0, 2)], names),
    ).toBeNull();
  });

  it("explains a tie broken on 40-, 30- or 20-point rounds", () => {
    expect(
      tieBreakNote([standing("s2", 260, 3, 1, 0, 1), standing("s1", 260, 2, 3, 0, 2)], names),
    ).toBe("Lina and Sam both scored 260. Lina had more 40-point rounds (3 vs 2).");
    expect(
      tieBreakNote([standing("s2", 260, 2, 3, 0, 1), standing("s1", 260, 2, 1, 5, 2)], names),
    ).toBe("Lina and Sam both scored 260. Lina had more 30-point rounds (3 vs 1).");
    expect(
      tieBreakNote(
        [
          standing("s2", 100, 1, 1, 2, 1),
          standing("s1", 100, 1, 1, 1, 2),
          standing("s3", 100, 0, 0, 0, 3),
        ],
        names,
      ),
    ).toBe("Lina, Sam and Omar all scored 100. Lina had more 20-point rounds (2 vs 1).");
  });

  it("joint winners share the win", () => {
    const two = [
      standing("s2", 260, 3, 0, 0, 1),
      standing("s1", 260, 3, 0, 0, 1),
      standing("s3", 10, 0, 0, 0, 3),
    ];
    expect(tieBreakNote(two, names)).toBe(
      "Lina and Sam tied on every tie-break, so they share the win.",
    );
    const three = [
      standing("s2", 9, 0, 0, 0, 1),
      standing("s1", 9, 0, 0, 0, 1),
      standing("s3", 9, 0, 0, 0, 1),
    ];
    expect(tieBreakNote(three, names)).toBe(
      "Lina, Sam and Omar tied on every tie-break, so they share the win.",
    );
  });

  it("perfect rounds and ordinals", () => {
    expect(perfectRoundsText(0)).toBe("No perfect rounds");
    expect(perfectRoundsText(1)).toBe("1 perfect round");
    expect(perfectRoundsText(3)).toBe("3 perfect rounds");
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
      "1st",
      "2nd",
      "3rd",
      "4th",
      "11th",
      "12th",
      "13th",
      "21st",
      "22nd",
    ]);
  });
});

const results = (round: number, letter: string, s1: number, missed = false): RoundResults => ({
  round,
  letter,
  scores: [
    { seatId: "s1", total: s1, answers: {}, missed },
    { seatId: "s2", total: 10, answers: {}, missed: false },
  ],
  totals: {},
  last: false,
  openToAllAt: 0,
});

describe("game graph", () => {
  it("points per round, running total, best round, perfect rounds and missed notes", () => {
    const rounds = [
      results(1, "A", 40),
      results(2, "B", 20),
      results(3, "M", 0, true),
      results(4, "S", 40),
    ];
    expect(gameGraph(rounds, "s1")).toEqual({
      points: [
        { round: 1, letter: "A", points: 40, missed: false },
        { round: 2, letter: "B", points: 20, missed: false },
        { round: 3, letter: "M", points: 0, missed: true },
        { round: 4, letter: "S", points: 40, missed: false },
      ],
      running: [40, 60, 60, 100],
      total: 100,
      best: { round: 1, letter: "A", points: 40 },
      perfect: 2,
      missedNotes: ["Round 3 (M): you were disconnected, so it scored 0."],
    });
  });

  it("an empty game", () => {
    expect(gameGraph([], "s1")).toMatchObject({ total: 0, running: [], best: null, perfect: 0 });
  });
});

describe("errors", () => {
  it("has a plain sentence for every error code", () => {
    for (const code of ERROR_CODES) {
      const text = errorText(code);
      expect(text).toMatch(/^[A-Z].*\.$/);
      expect(text).not.toMatch(/!/);
    }
    expect(errorText("room-not-found")).toBe("No room has that code.");
    expect(errorText("nickname-taken")).toBe("Someone in this room already has that name.");
  });

  it("explains the account errors", () => {
    expect(errorText("account-in-room")).toBe("You're already in this room on another device.");
    expect(errorText("signed-out")).toBe(
      "Your sign-in has expired. Sign in again, or play as a guest.",
    );
  });
});
