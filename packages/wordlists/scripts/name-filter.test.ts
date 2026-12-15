import { describe, expect, it } from "vitest";
import { cleanNames } from "./name-filter";

const raw = (...names: [string, number][]) => names.map(([name, weight]) => ({ name, weight }));

describe("cleanNames", () => {
  it("keeps Latin-script names, hyphens, apostrophes and accents", () => {
    expect(cleanNames(raw(["Jean-Luc", 5], ["O'Neil", 5], ["Zoë", 5], ["Anna", 5]), [])).toEqual([
      "Anna",
      "Jean-Luc",
      "O'Neil",
      "Zoë",
    ]);
  });
  it.each([
    ["Balqis FARIS"],
    ["JR"],
    ["pirobo hp"],
    ["Анна"],
    ["陈"],
    ["Anna2"],
    ["Anna (name)"],
    ["A"],
    ["Maximilianusalexander"],
    [""],
  ])("drops %j", (name) => {
    expect(cleanNames(raw([name, 5]), [])).toEqual([]);
  });
  it("drops excluded names, ignoring case and accents", () => {
    expect(cleanNames(raw(["Anna", 5], ["Bob", 5]), ["anna"])).toEqual(["Bob"]);
  });
  it("trims and collapses spaces", () => {
    expect(cleanNames(raw(["  Mary   Ann ", 5]), [])).toEqual(["Mary Ann"]);
  });
  it("folds spellings with the same key into the heaviest one", () => {
    expect(cleanNames(raw(["Jose", 3], ["José", 9]), [])).toEqual(["José"]);
    expect(cleanNames(raw(["Søren", 2], ["Soren", 4]), [])).toEqual(["Soren"]);
  });
  it("keeps different names that are close", () => {
    expect(cleanNames(raw(["Jon", 5], ["John", 5]), [])).toEqual(["John", "Jon"]);
  });
  it("keeps the first spelling seen on equal weight", () => {
    expect(cleanNames(raw(["Zoe", 5], ["Zoë", 5]), [])).toEqual(["Zoe"]);
  });
});
