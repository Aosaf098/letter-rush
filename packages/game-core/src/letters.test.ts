import { describe, expect, it } from "vitest";
import { pickLetter, ROUND_LETTERS } from "./letters";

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
