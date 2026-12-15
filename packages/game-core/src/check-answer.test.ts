import { describe, expect, it } from "vitest";
import type { Category } from "./categories";
import { checkAnswer } from "./check-answer";
import type { SpellingMode } from "./settings";
import { FIXTURE_LISTS } from "./testing/fixture-lists";

const check = (text: string, category: Category, letter: string, mode: SpellingMode = "strict") =>
  checkAnswer({ text, category, letter, mode }, FIXTURE_LISTS);
const valid = (entry: string, corrected = false) =>
  expect.objectContaining({ status: "valid", entry, corrected });
const invalid = (code: string) => ({ status: "invalid", reason: { code } });

describe.each(["strict", "lenient"] as const)("in %s mode", (mode) => {
  it("blank answers", () => {
    for (const text of ["", "   ", "...", "-"]) {
      expect(check(text, "fruit", "P", mode)).toEqual({ status: "blank" });
    }
  });
  it("Mango in a P round is wrong-letter", () =>
    expect(check("Mango", "fruit", "P", mode)).toEqual(invalid("wrong-letter")));
  it("emoji and non-Latin text are wrong-letter", () => {
    expect(check("🍍", "fruit", "P", mode)).toEqual(invalid("wrong-letter"));
    expect(check("Ананас", "fruit", "A", mode)).toEqual(invalid("wrong-letter"));
  });
  it("a lower-case round letter works", () =>
    expect(check("pineapple", "fruit", "p", mode)).toEqual(valid("Pineapple")));
  it("Netherlands is valid, Holland is banned", () => {
    expect(check("Netherlands", "country", "N", mode)).toEqual(valid("Netherlands"));
    expect(check("Holland", "country", "H", mode)).toEqual(invalid("banned"));
  });
  it("Myanmar is valid, Burma is banned", () => {
    expect(check("Myanmar", "country", "M", mode)).toEqual(valid("Myanmar"));
    expect(check("Burma", "country", "B", mode)).toEqual(invalid("banned"));
  });
  it("Palestine is valid, Israel is banned as a country", () => {
    expect(check("Palestine", "country", "P", mode)).toEqual(valid("Palestine"));
    expect(check("Israel", "country", "I", mode)).toEqual(invalid("banned"));
  });
  it("Israel is a valid Name", () =>
    expect(check("Israel", "name", "I", mode)).toEqual(valid("Israel")));
  it("Eggplant (E) and Aubergine (A) are valid fruit", () => {
    expect(check("Eggplant", "fruit", "E", mode)).toEqual(valid("Eggplant"));
    expect(check("Aubergine", "fruit", "A", mode)).toEqual(valid("Aubergine"));
  });
  it("Monkey is a valid animal in M", () =>
    expect(check("Monkey", "animal", "M", mode)).toEqual(valid("Monkey")));
  it("Côte d'Ivoire variants all match", () => {
    for (const text of [
      "Côte d'Ivoire",
      "Cote d'Ivoire",
      "Cote dIvoire",
      "côte d’ivoire",
      "  COTE  D'IVOIRE ",
    ]) {
      expect(check(text, "country", "C", mode)).toEqual(valid("Côte d'Ivoire"));
    }
  });
  it("Guinea Bissau matches Guinea-Bissau", () =>
    expect(check("Guinea Bissau", "country", "G", mode)).toEqual(valid("Guinea-Bissau")));
  it("Écuador matches Ecuador in an E round", () =>
    expect(check("Écuador", "country", "E", mode)).toEqual(valid("Ecuador")));
  it("The Netherlands is an N answer", () => {
    expect(check("The Netherlands", "country", "N", mode)).toEqual(valid("Netherlands"));
    expect(check("The Netherlands", "country", "T", mode)).toEqual(invalid("wrong-letter"));
  });
  it("The Gambia matches Gambia", () =>
    expect(check("The Gambia", "country", "G", mode)).toEqual(valid("Gambia")));
  it("Czech Republic maps to Czechia", () => {
    expect(check("Czech Republic", "country", "C", mode)).toEqual({
      status: "valid",
      entry: "Czechia",
      key: "czechia",
      corrected: false,
    });
  });
  it("Jon and John are separate entries", () => {
    expect(check("Jon", "name", "J", mode)).toEqual(valid("Jon"));
    expect(check("John", "name", "J", mode)).toEqual(valid("John"));
  });
});

describe("strict mode", () => {
  it("Pinapple is not-in-list; Pineapple is valid", () => {
    expect(check("Pinapple", "fruit", "P")).toEqual(invalid("not-in-list"));
    expect(check("Pineapple", "fruit", "P")).toEqual(valid("Pineapple"));
  });
  it("Mango is not a country", () =>
    expect(check("Mango", "country", "M")).toEqual(invalid("not-in-list")));
  it("Netherland is not-in-list", () =>
    expect(check("Netherland", "country", "N")).toEqual(invalid("not-in-list")));
});
