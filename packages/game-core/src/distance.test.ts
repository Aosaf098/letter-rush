import { describe, expect, it } from "vitest";
import { isWithinOneEdit } from "./distance";

describe("isWithinOneEdit", () => {
  it.each([
    ["pineapple", "pinapple", "missing letter"],
    ["brazil", "brazill", "extra letter"],
    ["pear", "peas", "wrong letter"],
    ["tulip", "tuilp", "swapped neighbours"],
    ["netherlands", "netherland", "missing last letter"],
    ["new zealand", "newzealand", "missing space"],
    ["a", "", "one character vs empty"],
    ["lion", "lion", "identical"],
  ])("accepts %s / %s (%s)", (a, b) => {
    expect(isWithinOneEdit(a, b)).toBe(true);
    expect(isWithinOneEdit(b, a)).toBe(true);
  });
  it.each([
    ["pineapple", "pinaple", "two missing letters"],
    ["abcd", "adcb", "non-neighbour swap"],
    ["tulip", "tulipps", "two extra letters"],
    ["pear", "peach", "wrong letter plus extra letter"],
  ])("rejects %s / %s (%s)", (a, b) => {
    expect(isWithinOneEdit(a, b)).toBe(false);
    expect(isWithinOneEdit(b, a)).toBe(false);
  });
});
