import { describe, expect, it } from "vitest";
import { CATEGORIES, type Category } from "./categories";
import { validateSettings, type GameSettings, type SpellingMode } from "./settings";
import { filler, withEveryLetter } from "./testing/full-lists";
import { prepareWordLists, type PreparedWordLists, type WordListInput } from "./wordlists";

const empty: WordListInput = {
  name: { entries: [] },
  country: { entries: [] },
  flower: { entries: [] },
  fruit: { entries: [] },
  animal: { entries: [] },
};
const fullInput = withEveryLetter(empty);
const full = prepareWordLists(fullInput);
/** Country can only answer A and B. */
const twoLetters = prepareWordLists({
  ...fullInput,
  country: { entries: [filler("A"), filler("B")] },
});
/** Country has no W: 22 usable letters. */
const noW = prepareWordLists({
  ...fullInput,
  country: { entries: fullInput.country.entries.filter((e) => e !== filler("W")) },
});

const valid: GameSettings = {
  rounds: 10,
  timerSeconds: 60,
  mode: "lenient",
  categories: ["name", "country", "fruit", "animal"],
};
const codes = (s: GameSettings, lists: PreparedWordLists = full) =>
  validateSettings(s, lists).map((p) => p.code);

describe("validateSettings", () => {
  it("accepts every allowed option", () => {
    for (const rounds of [5, 10, 12, 15, 20]) expect(codes({ ...valid, rounds })).toEqual([]);
    for (const timerSeconds of [45, 60, 90]) expect(codes({ ...valid, timerSeconds })).toEqual([]);
    for (const mode of ["strict", "lenient"] as const)
      expect(codes({ ...valid, mode })).toEqual([]);
  });
  it("accepts any 4 of the 5 categories", () => {
    expect(codes({ ...valid, categories: ["country", "flower", "fruit", "animal"] })).toEqual([]);
  });
  it("rejects other round counts", () =>
    expect(codes({ ...valid, rounds: 7 })).toEqual(["rounds"]));
  it("rejects other timers", () =>
    expect(codes({ ...valid, timerSeconds: 30 })).toEqual(["timer"]));
  it("rejects unknown modes", () =>
    expect(codes({ ...valid, mode: "loose" as SpellingMode })).toEqual(["mode"]));
  it("rejects 3 or 5 categories", () => {
    expect(codes({ ...valid, categories: ["name", "country", "fruit"] })).toEqual([
      "categories-count",
    ]);
    expect(codes({ ...valid, categories: [...CATEGORIES] })).toEqual(["categories-count"]);
  });
  it("rejects repeated categories", () => {
    expect(codes({ ...valid, categories: ["name", "name", "fruit", "animal"] })).toEqual([
      "categories-repeated",
    ]);
  });
  it("rejects unknown categories", () => {
    expect(
      codes({ ...valid, categories: ["name", "colour" as Category, "fruit", "animal"] }),
    ).toEqual(["categories-unknown"]);
  });
  it("reports every problem at once", () => {
    expect(codes({ rounds: 7, timerSeconds: 30, mode: "lenient", categories: ["name"] })).toEqual([
      "rounds",
      "timer",
      "categories-count",
    ]);
  });
  it("rejects more rounds than usable letters", () => {
    expect(codes({ ...valid, rounds: 5 }, twoLetters)).toEqual(["not-enough-letters"]);
    expect(codes({ ...valid, rounds: 20 }, noW)).toEqual([]);
  });
  it("accepts rounds equal to the usable letters", () => {
    const fiveLetters = prepareWordLists({
      ...fullInput,
      country: { entries: ["A", "B", "C", "D", "E"].map(filler) },
    });
    expect(codes({ ...valid, rounds: 5 }, fiveLetters)).toEqual([]);
    expect(codes({ ...valid, rounds: 10 }, fiveLetters)).toEqual(["not-enough-letters"]);
  });
  it("skips the letter check when the categories or rounds are invalid", () => {
    expect(
      codes({ ...valid, categories: ["name", "name", "fruit", "animal"] }, twoLetters),
    ).toEqual(["categories-repeated"]);
    expect(codes({ ...valid, rounds: 7 }, twoLetters)).toEqual(["rounds"]);
  });
});
