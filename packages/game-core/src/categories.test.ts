import { describe, expect, it } from "vitest";
import { CATEGORIES, CATEGORIES_PER_GAME } from "./index";

describe("categories", () => {
  it("offers the five categories from the spec", () => {
    expect(CATEGORIES).toEqual(["name", "country", "flower", "fruit", "animal"]);
  });

  it("plays exactly 4 categories per game", () => {
    expect(CATEGORIES_PER_GAME).toBe(4);
  });
});
