import { describe, expect, it } from "vitest";
import { wordlists } from "./index";

describe("wordlists", () => {
  it.each(["name", "country", "flower", "fruit", "animal"] as const)(
    "has a list for %s",
    (key) => {
      expect(Array.isArray(wordlists[key])).toBe(true);
    },
  );
});
