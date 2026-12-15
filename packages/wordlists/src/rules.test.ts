import {
  CATEGORIES,
  ROUND_LETTERS,
  usableLetters,
  validateSettings,
  type Category,
} from "@letter-rush/game-core";
import { describe, expect, it } from "vitest";
import { checkWordLists } from "./check";
import { wordlists } from "./index";
import { check, entryOf, prepared } from "./testing";

const sets: Category[][] = CATEGORIES.map((left) => CATEGORIES.filter((c) => c !== left));

describe("letters with the real lists", () => {
  it("has no category gaps (pinned: update with care if a list loses a letter)", () => {
    const { gaps } = checkWordLists(wordlists);
    expect(gaps).toEqual({ name: [], country: [], flower: [], fruit: [], animal: [] });
  });
  it.each(sets.map((set) => [set.join(", "), set] as const))(
    "%s: every round letter is usable and a 20-round game is allowed",
    (_label, set) => {
      expect(usableLetters(prepared, set)).toEqual(ROUND_LETTERS);
      expect(
        validateSettings(
          { rounds: 20, timerSeconds: 60, mode: "lenient", categories: set },
          prepared,
        ),
      ).toEqual([]);
    },
  );
});

describe("spec examples with the real lists", () => {
  it("Holland is banned and Netherlands valid, in both modes", () => {
    for (const mode of ["strict", "lenient"] as const) {
      expect(check("Holland", "country", mode)).toEqual({
        status: "invalid",
        reason: { code: "banned" },
      });
      expect(entryOf("The Netherlands", "country", mode)).toBe("Netherlands");
    }
  });
  it("Israel is banned as a country and valid as a name", () => {
    expect(check("Israel", "country", "lenient")).toEqual({
      status: "invalid",
      reason: { code: "banned" },
    });
    expect(entryOf("Israel", "name")).toBe("Israel");
  });
  it("Pinapple: invalid in strict, Pineapple in lenient", () => {
    expect(check("Pinapple", "fruit", "strict").status).toBe("invalid");
    expect(entryOf("Pinapple", "fruit", "lenient")).toBe("Pineapple");
  });
  it.each([
    ["Brazill", "country", "Brazil"],
    ["Tulipp", "flower", "Tulip"],
    ["Netherland", "country", "Netherlands"],
  ] as const)("lenient corrects %s to %s", (typed, category, entry) => {
    expect(entryOf(typed, category, "lenient")).toBe(entry);
  });
  it("names don't block typo help: Pearl is read as Pear, Leon as Lemon", () => {
    expect(entryOf("Pearl", "name")).toBe("Pearl");
    expect(entryOf("Pearl", "fruit", "lenient")).toBe("Pear");
    expect(entryOf("Leon", "name")).toBe("Leon");
    expect(entryOf("Leon", "fruit", "lenient")).toBe("Lemon");
  });
  it("other lists still block typo help: Chile is not read as Chili", () => {
    expect(check("Chile", "fruit", "lenient")).toEqual({
      status: "invalid",
      reason: { code: "different-word" },
    });
  });
  it("Eggplant and Aubergine are valid fruits; Monkey is an animal", () => {
    expect(entryOf("Eggplant", "fruit")).toBeDefined();
    expect(entryOf("Aubergine", "fruit")).toBeDefined();
    expect(entryOf("Monkey", "animal")).toBe("Monkey");
  });
});
