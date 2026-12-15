import { describe, expect, it } from "vitest";
import { CATEGORIES, type Category } from "./categories";
import { validateSettings, type GameSettings, type SpellingMode } from "./settings";

const valid: GameSettings = {
  rounds: 10,
  timerSeconds: 60,
  mode: "lenient",
  categories: ["name", "country", "fruit", "animal"],
};
const codes = (s: GameSettings) => validateSettings(s).map((p) => p.code);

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
});
