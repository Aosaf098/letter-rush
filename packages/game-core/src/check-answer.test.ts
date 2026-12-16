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

describe("lenient mode", () => {
  const lenient = (text: string, category: Category, letter: string) =>
    check(text, category, letter, "lenient");
  it("forgives a missing letter", () =>
    expect(lenient("Pinapple", "fruit", "P")).toEqual(valid("Pineapple", true)));
  it("forgives an extra letter", () =>
    expect(lenient("Brazill", "country", "B")).toEqual(valid("Brazil", true)));
  it("forgives a wrong letter", () =>
    expect(lenient("Peas", "fruit", "P")).toEqual(valid("Pear", true)));
  it("forgives swapped neighbours", () =>
    expect(lenient("Tuilp", "flower", "T")).toEqual(valid("Tulip", true)));
  it("corrects the spec examples", () => {
    expect(lenient("Tulipp", "flower", "T")).toEqual(valid("Tulip", true));
    expect(lenient("Netherland", "country", "N")).toEqual(valid("Netherlands", true));
    expect(lenient("Czech Republik", "country", "C")).toEqual(valid("Czechia", true));
  });
  it("Pimaple (two typos) is not-in-list", () =>
    expect(lenient("Pimaple", "fruit", "P")).toEqual(invalid("not-in-list")));
  it("Pinaple (a missing double letter and one typo) is read as Pineapple", () =>
    expect(lenient("Pinaple", "fruit", "P")).toEqual(valid("Pineapple", true)));
  it("Ineapple is wrong-letter even in lenient", () =>
    expect(lenient("Ineapple", "fruit", "P")).toEqual(invalid("wrong-letter")));
  it("a first name does not block typo help: Pearl in a Fruit round is Pear", () =>
    expect(lenient("Pearl", "fruit", "P")).toEqual(valid("Pear", true)));
  it("a name that is also on another list still blocks: Rose is a flower", () =>
    expect(lenient("Rose", "fruit", "R")).toEqual(invalid("different-word")));
  it("Mango as a country is a different word", () =>
    expect(lenient("Mango", "country", "M")).toEqual(invalid("different-word")));
  it("Holland stays banned", () =>
    expect(lenient("Holland", "country", "H")).toEqual(invalid("banned")));
  it("Hollland (a banned name with a repeated letter) stays banned", () =>
    expect(lenient("Hollland", "country", "H")).toEqual(invalid("banned")));
  it("Hollande (a typo of a banned name) is not-in-list", () =>
    expect(lenient("Hollande", "country", "H")).toEqual(invalid("not-in-list")));
  it("repeated letters collapse: Nicaraguaaaa is read as Nicaragua", () =>
    expect(lenient("Nicaraguaaaa", "country", "N")).toEqual(valid("Nicaragua", true)));
  it("repeated letters plus one more typo still match: Nicarraguaaa, Nicaragaaa", () => {
    expect(lenient("Nicarraguaaa", "country", "N")).toEqual(valid("Nicaragua", true));
    expect(lenient("Nikaraguaaaa", "country", "N")).toEqual(valid("Nicaragua", true));
  });
  it("correct double letters stay exact; extra ones collapse: Gooseberry, Goooseberrry", () => {
    expect(lenient("Gooseberry", "fruit", "G")).toEqual(valid("Gooseberry"));
    expect(lenient("Goooseberrry", "fruit", "G")).toEqual(valid("Gooseberry", true));
    expect(lenient("Gosebery", "fruit", "G")).toEqual(valid("Gooseberry", true));
    expect(lenient("Apppple", "fruit", "A")).toEqual(valid("Apple", true));
  });
  it("the different-word check uses the answer as typed: Chilee is read as Chili", () => {
    expect(lenient("Chile", "fruit", "C")).toEqual(invalid("different-word"));
    expect(lenient("Chilee", "fruit", "C")).toEqual(valid("Chili", true));
  });
  it("repeated letters are not collapsed in strict mode", () => {
    expect(check("Nicaraguaaaa", "country", "N", "strict")).toEqual(invalid("not-in-list"));
    expect(check("Gooseberry", "fruit", "G", "strict")).toEqual(valid("Gooseberry"));
  });
  it("Israel typed as a country is banned, not a typo of anything", () =>
    expect(lenient("Israel", "country", "I")).toEqual(invalid("banned")));
  it("Lioon is ambiguous between Lion and Loon", () => {
    expect(lenient("Lioon", "animal", "L")).toEqual({
      status: "invalid",
      reason: { code: "ambiguous", candidates: ["Lion", "Loon"] },
    });
  });
  it("Irax is ambiguous between Iran and Iraq", () => {
    expect(lenient("Irax", "country", "I")).toEqual({
      status: "invalid",
      reason: { code: "ambiguous", candidates: ["Iran", "Iraq"] },
    });
  });
  it("answers under 4 letters get no typo help: Bx, Apl, Lon, Ira, Ctt", () => {
    expect(lenient("Bx", "animal", "B")).toEqual(invalid("not-in-list"));
    expect(lenient("Apl", "fruit", "A")).toEqual(invalid("not-in-list"));
    expect(lenient("Lon", "animal", "L")).toEqual(invalid("not-in-list"));
    expect(lenient("Ira", "country", "I")).toEqual(invalid("not-in-list"));
    expect(lenient("Ct", "animal", "C")).toEqual(invalid("not-in-list"));
  });
  it("short answers spelled right still score: Fig, Emu, Cat", () => {
    expect(lenient("Fig", "fruit", "F")).toEqual(valid("Fig"));
    expect(lenient("Emu", "animal", "E")).toEqual(valid("Emu"));
    expect(lenient("Cat", "animal", "C")).toEqual(valid("Cat"));
  });
  it("4 letters is enough: Catt is read as Cat, Beee as Bee", () => {
    expect(lenient("Catt", "animal", "C")).toEqual(valid("Cat", true));
    expect(lenient("Beee", "animal", "B")).toEqual(valid("Bee", true));
  });
  it("letters are counted after tidying: 'Ca-t' has 3 letters", () =>
    expect(lenient("Ca-t", "animal", "C")).toEqual(invalid("not-in-list")));
  it("Gry Wolf maps to Gray Wolf (two forms of one entry are not two words)", () => {
    expect(lenient("Gry Wolf", "animal", "G")).toEqual(valid("Gray Wolf", true));
  });
  it("only matches entries that start with the round's letter", () => {
    expect(lenient("Pran", "country", "P")).toEqual(invalid("not-in-list")); // one letter from Iran, but Iran is an I word
  });
});

describe("checkAnswer round letter validation", () => {
  it.each(["", "Q", "pp", " ", "1"])("throws for round letter %j", (letter) => {
    expect(() => check("Mango", "fruit", letter)).toThrow();
  });
  it("accepts a lower-case round letter", () => {
    expect(check("pear", "fruit", "p")).toEqual(valid("Pear"));
  });
});
