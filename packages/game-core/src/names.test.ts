import { describe, expect, it } from "vitest";
import type { Category } from "./categories";
import { checkAnswer } from "./check-answer";
import { hasNameCharacters, looksLikeName } from "./names";
import { normaliseAnswer } from "./normalise";
import { scoreRound } from "./score-round";
import type { SpellingMode } from "./settings";
import { FIXTURE_LISTS } from "./testing/fixture-lists";

const MODES = ["strict", "lenient"] as const;
const firstLetter = (text: string) => normaliseAnswer(text).charAt(0).toUpperCase();
const name = (text: string, mode: SpellingMode, letter = firstLetter(text)) =>
  checkAnswer({ text, category: "name", letter, mode }, FIXTURE_LISTS);
const notNameLike = { status: "invalid", reason: { code: "not-name-like" } };
const notAName = { status: "invalid", reason: { code: "not-a-name" } };

describe("looksLikeName (on the tidied answer)", () => {
  it.each(["aosaf", "namir", "nomrud", "wynn", "mohammed", "lulu", "kiki", "coco", "zoe"])(
    "%s passes",
    (key) => expect(looksLikeName(key)).toBe(true),
  );
  it.each([
    ["xkcd", "no vowel"],
    ["qwrtz", "no vowel"],
    ["fffss", "same letter 3 times"],
    ["nnnamir", "same letter 3 times"],
    ["armstrong", "5 consonants in a row"],
    ["ababab", "two letters repeated 3 times"],
    ["ab ab ab", "two letters repeated 3 times, with spaces"],
    ["lalala", "two letters repeated 3 times"],
    ["aaa", "one letter repeated"],
  ])("%s fails (%s)", (key) => expect(looksLikeName(key)).toBe(false));
  it("counts consonant runs within one word", () => {
    expect(looksLikeName("ann strom")).toBe(true);
    expect(looksLikeName("anns trom")).toBe(true);
  });
  it("counts y as a vowel", () => expect(looksLikeName("glynn")).toBe(true));
});

describe.each(MODES)("Name answers in %s mode", (mode) => {
  it.each(["Aosaf", "Namir", "Nomrud", "Wynn", "Mohammed"])(
    "%s (not on the names list) is valid",
    (text) =>
      expect(name(text, mode)).toEqual({
        status: "valid",
        entry: text,
        key: normaliseAnswer(text),
        corrected: false,
      }),
  );
  it.each(["fffss", "Kxcd", "Wrtzk", "Ababab"])("%s doesn't look like a name", (text) =>
    expect(name(text, mode)).toEqual(notNameLike),
  );
  it.each(["Am1r", "J.R.", "A", "Ann!", "Ann_Marie"])(
    "%s has characters a name can't have, or too few letters",
    (text) => expect(name(text, mode)).toEqual(notNameLike),
  );
  it.each(["Mary-Jane", "O'Neil", "José", "Chloë", "Anne Marie"])("%s is name-like", (text) =>
    expect(name(text, mode).status).toBe("valid"),
  );
  it("a listed name skips the junk filter (Armstrong has 5 consonants in a row)", () =>
    expect(name("Armstrong", mode)).toEqual(
      expect.objectContaining({ status: "valid", entry: "Armstrong" }),
    ));
  it("a word from another list is not a name (Mango, Monkey, Tulip, Czech Republic)", () => {
    for (const text of ["Mango", "Monkey", "Tulip", "Czech Republic", "Grey Wolf"]) {
      expect(name(text, mode)).toEqual(notAName);
    }
  });
  it("unless it is also on the names list (Rose, Pearl)", () => {
    expect(name("Rose", mode)).toEqual(expect.objectContaining({ status: "valid", entry: "Rose" }));
    expect(name("Pearl", mode)).toEqual(
      expect.objectContaining({ status: "valid", entry: "Pearl" }),
    );
  });
  it("a banned country name is judged as a name (Burma passes)", () =>
    expect(name("Burma", mode).status).toBe("valid"));
  it("a name is never corrected and never too close: Jonn and Marc stay as typed", () => {
    expect(name("Jonn", mode)).toEqual({
      status: "valid",
      entry: "Jonn",
      key: "jonn",
      corrected: false,
    });
    expect(name("Joh", mode)).toEqual({
      status: "valid",
      entry: "Joh",
      key: "joh",
      corrected: false,
    });
  });
  it("repeated letters are not collapsed for names", () =>
    expect(name("Jonnn", mode)).toEqual(notNameLike));
  it("still needs the round's letter", () =>
    expect(name("Aosaf", mode, "N")).toEqual({
      status: "invalid",
      reason: { code: "wrong-letter" },
    }));
  it("shows the answer as typed, tidied of outer and repeated spaces", () =>
    expect(name("  Anne   Marie ", mode)).toEqual(
      expect.objectContaining({ status: "valid", entry: "Anne Marie" }),
    ));
});

describe.each(MODES)("Name duplicates in %s mode", (mode) => {
  const score = (letter: string, a: string, b: string) =>
    scoreRound(
      {
        letter,
        mode,
        categories: ["name"] as Category[],
        players: ["a", "b"],
        answers: { a: { name: a }, b: { name: b } },
      },
      FIXTURE_LISTS,
    ).map((p) => p.total);
  it("Aosaf and Asaf are different answers", () =>
    expect(score("A", "Aosaf", "Asaf")).toEqual([10, 10]));
  it("Jon and John are different answers", () =>
    expect(score("J", "Jon", "John")).toEqual([10, 10]));
  it("the same name after tidying cancels: 'aosaf ' and 'Aosaf'", () =>
    expect(score("A", "aosaf ", "Aosaf")).toEqual([0, 0]));
  it("accents and hyphens are tidied: Chloë/Chloe and Mary-Jane/Mary Jane cancel", () => {
    expect(score("C", "Chloë", "Chloe")).toEqual([0, 0]);
    expect(score("M", "Mary-Jane", "Mary Jane")).toEqual([0, 0]);
  });
  it("en and em dashes count as hyphens: Mary–Jane and Mary—Jane are names and cancel Mary-Jane", () => {
    expect(score("M", "Mary–Jane", "Kofi")).toEqual([10, 0]);
    expect(score("M", "Mary—Jane", "Kofi")).toEqual([10, 0]);
    expect(score("M", "Mary–Jane", "Mary-Jane")).toEqual([0, 0]);
  });
});

describe("hasNameCharacters", () => {
  it("accepts hyphens, en dashes and em dashes", () => {
    expect(hasNameCharacters("Mary-Jane")).toBe(true);
    expect(hasNameCharacters("Mary–Jane")).toBe(true);
    expect(hasNameCharacters("Mary—Jane")).toBe(true);
  });
  it("still rejects digits and full stops", () => {
    expect(hasNameCharacters("Am1r")).toBe(false);
    expect(hasNameCharacters("J.R.")).toBe(false);
  });
});
