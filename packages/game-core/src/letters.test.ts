import { describe, expect, it } from "vitest";
import { pickLetter, ROUND_LETTERS, usableLetters } from "./letters";
import { filler, withEveryLetter } from "./testing/full-lists";
import { prepareWordLists, type WordListInput } from "./wordlists";

describe("round letters", () => {
  it("has 23 letters without Q, X or Z", () => {
    expect(ROUND_LETTERS).toHaveLength(23);
    for (const hard of ["Q", "X", "Z"]) expect(ROUND_LETTERS).not.toContain(hard);
    expect(ROUND_LETTERS[0]).toBe("A");
    expect(ROUND_LETTERS[22]).toBe("Y");
  });
});

describe("pickLetter", () => {
  it("uses the random source to pick from unused letters", () => {
    expect(pickLetter([], () => 0)).toBe("A");
    expect(pickLetter([], () => 0.9999)).toBe("Y");
    expect(pickLetter(["A"], () => 0)).toBe("B");
  });
  it("never repeats a letter, case-insensitively", () => {
    expect(pickLetter(["a", "B"], () => 0)).toBe("C");
  });
  it("gives 20 different letters for a 20-round game", () => {
    const used: string[] = [];
    for (let i = 0; i < 20; i++) used.push(pickLetter(used, Math.random));
    expect(new Set(used).size).toBe(20);
    for (const hard of ["Q", "X", "Z"]) expect(used).not.toContain(hard);
  });
  it("throws when every letter is used", () => {
    expect(() => pickLetter(ROUND_LETTERS, () => 0)).toThrow(/no letters left/i);
  });
});

describe("pickLetter with out-of-range random", () => {
  it("clamps a random value of 1 to the last unused letter", () => {
    expect(pickLetter([], () => 1)).toBe("Y");
    expect(pickLetter(["Y"], () => 1)).toBe("W");
  });
  it("treats a negative random value as 0", () => {
    expect(pickLetter([], () => -0.5)).toBe("A");
  });
});

const empty: WordListInput = {
  name: { entries: [] },
  country: { entries: [] },
  flower: { entries: [] },
  fruit: { entries: [] },
  animal: { entries: [] },
};
const full = withEveryLetter(empty);
/** Country has no W, and only an alternate for V; Fruit has only an accented E. */
const gappy = prepareWordLists({
  ...full,
  country: {
    entries: [
      ...full.country.entries.filter((e) => e !== filler("W") && e !== filler("V")),
      { name: "Holy See", alternates: ["Vatican City"] },
    ],
  },
  fruit: { entries: [...full.fruit.entries.filter((e) => e !== filler("E")), "Éclair"] },
});

describe("usableLetters", () => {
  it("drops letters a category can't answer", () => {
    expect(usableLetters(gappy, ["name", "country", "fruit", "animal"])).not.toContain("W");
    expect(usableLetters(gappy, ["name", "flower", "fruit", "animal"])).toContain("W");
  });
  it("counts alternates and accented first letters", () => {
    const letters = usableLetters(gappy, ["name", "country", "fruit", "animal"]);
    expect(letters).toContain("V");
    expect(letters).toContain("E");
    expect(letters).toHaveLength(22);
  });
  it("keeps ROUND_LETTERS order", () => {
    expect(usableLetters(prepareWordLists(full), ["name", "country", "fruit", "animal"])).toEqual(
      ROUND_LETTERS,
    );
  });
});

describe("pickLetter with allowed letters", () => {
  it("picks only from the given letters", () => {
    expect(pickLetter(["A"], () => 0.99, ["A", "B", "C"])).toBe("C");
    expect(pickLetter([], () => 0, ["W", "B"])).toBe("W");
  });
  it("throws when every allowed letter is used", () => {
    expect(() => pickLetter(["A", "b"], () => 0, ["A", "B"])).toThrow(/no letters left/i);
  });
});
