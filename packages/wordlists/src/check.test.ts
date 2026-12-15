import { describe, expect, it } from "vitest";
import { checkWordLists } from "./check";
import type { ListEntry, WordLists } from "./helpers";
import { wordlists } from "./index";

const loose = { countryCount: 1, minUsableLetters: 0 };

/** A clean input: passes every check with `loose` options. */
function base(): WordLists {
  return {
    name: { entries: ["Rose", "Jon", "John"] },
    country: { entries: [{ name: "Netherlands", code: "NL" }], banned: ["Holland"] },
    flower: { entries: [{ name: "Rose", emoji: "🌹" }, "Aster"] },
    fruit: { entries: [{ name: "Mango", emoji: "🥭" }] },
    animal: { entries: [{ name: "Lion", emoji: "🦁" }, "Loon"] },
  };
}
const errorsOf = (lists: WordLists, options = loose) => checkWordLists(lists, options).errors;
const withFruit = (...entries: ListEntry[]): WordLists => ({
  ...base(),
  fruit: { entries },
});
const withCountries = (...entries: ListEntry[]): WordLists => ({
  ...base(),
  country: { entries, banned: ["Holland"] },
});

describe("checkWordLists", () => {
  it("passes a clean input", () => {
    expect(errorsOf(base())).toEqual([]);
  });

  it("finds duplicate forms in a category", () => {
    expect(errorsOf(withFruit("Mango", "Mango")).join()).toMatch(/Mango/);
    expect(errorsOf(withFruit("Mango", { name: "Kiwi", alternates: ["mango"] }))).toHaveLength(1);
  });

  it("finds a banned name that is also valid", () => {
    const lists = withCountries(
      { name: "Netherlands", code: "NL" },
      { name: "Holland", code: "HL" },
    );
    expect(errorsOf(lists).join()).toMatch(/Holland/);
  });

  it.each(["Mango2", "Man$go", "", " Mango", "Mango ", "Red  Mango", "-Mango"])(
    "finds the bad entry %j",
    (bad) => {
      expect(errorsOf(withFruit("Kiwi", bad)).length).toBeGreaterThan(0);
    },
  );

  it("allows letters with accents, hyphens, apostrophes and full stops", () => {
    expect(
      errorsOf(
        withCountries(
          { name: "Côte d'Ivoire", code: "CI" },
          { name: "Guinea-Bissau", code: "GW" },
          { name: "Saint Lucia", alternates: ["St. Lucia"], code: "LC" },
        ),
        { countryCount: 3, minUsableLetters: 0 },
      ),
    ).toEqual([]);
  });

  it.each([
    ["two emoji", "🥭🍎"],
    ["a joined (ZWJ) emoji", "🍋‍🟩"],
    ["a letter", "A"],
  ])("finds a bad emoji: %s", (_label, emoji) => {
    expect(errorsOf(withFruit({ name: "Mango", emoji })).length).toBeGreaterThan(0);
  });

  it("finds an emoji on a name or a country", () => {
    expect(
      errorsOf({ ...base(), name: { entries: [{ name: "Rose", emoji: "🌹" }] } }),
    ).toHaveLength(1);
    expect(errorsOf(withCountries({ name: "Netherlands", code: "NL", emoji: "🌷" }))).toHaveLength(
      1,
    );
  });

  it("checks the number of countries", () => {
    expect(errorsOf(base(), { countryCount: 2, minUsableLetters: 0 }).join()).toMatch(
      /1 countries/,
    );
  });

  it.each([
    ["missing", { name: "Peru" }],
    ["lower case", { name: "Peru", code: "pe" }],
    ["three letters", { name: "Peru", code: "PER" }],
    ["repeated", { name: "Peru", code: "NL" }],
    ["bad flag", { name: "Peru", code: "PE", flag: "pe" }],
  ])("finds a bad country code: %s", (_label, peru) => {
    const lists = withCountries({ name: "Netherlands", code: "NL" }, peru);
    expect(errorsOf(lists, { countryCount: 2, minUsableLetters: 0 }).length).toBeGreaterThan(0);
  });

  it("accepts subdivision codes and a differing flag", () => {
    const lists = withCountries(
      { name: "Wales", code: "GB-WLS" },
      { name: "Northern Ireland", code: "GB-NIR", flag: "GB" },
    );
    expect(errorsOf(lists, { countryCount: 2, minUsableLetters: 0 })).toEqual([]);
  });

  it("finds a category set with too few usable letters", () => {
    const errors = errorsOf(base(), { countryCount: 1, minUsableLetters: 20 });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.join()).toMatch(/usable letters/);
  });

  it("reports letters with no answers, never Q, X or Z", () => {
    const { gaps } = checkWordLists(base(), loose);
    expect(gaps.fruit).toContain("A");
    expect(gaps.fruit).not.toContain("M");
    expect(gaps.fruit).toHaveLength(22);
    for (const hard of ["Q", "X", "Z"]) expect(gaps.fruit).not.toContain(hard);
  });

  it("counts entries per letter, alternates under their own letter", () => {
    const lists = withCountries({ name: "Holy See", alternates: ["Vatican City"], code: "VA" });
    const { coverage } = checkWordLists(lists, loose);
    expect(coverage.country.H).toBe(1);
    expect(coverage.country.V).toBe(1);
    expect(coverage.country.N).toBe(0);
  });

  it("lists entries one typo apart for review, but not names", () => {
    const { nearPairs } = checkWordLists(base(), loose);
    expect(nearPairs.animal).toEqual([["Lion", "Loon"]]);
    expect(nearPairs.name).toEqual([]);
  });
});

describe("near pairs", () => {
  it("only lists pairs that share a first letter", () => {
    const lists = { ...base(), animal: { entries: ["Bat", "Cat", "Lion", "Loon"] } };
    expect(checkWordLists(lists, loose).nearPairs.animal).toEqual([["Lion", "Loon"]]);
  });
});

describe("the real lists", () => {
  it.skip("have no errors", () => {
    expect(checkWordLists(wordlists).errors).toEqual([]);
  });
});
