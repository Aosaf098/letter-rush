import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { emojiFor, flagCode, wordlists } from "./index";
import * as pictures from "./pictures";

const nameOf = (e: string | { name: string }) => (typeof e === "string" ? e : e.name);

describe("@letter-rush/wordlists/pictures", () => {
  it("gives the same pictures as the full package for every entry", () => {
    for (const category of ["flower", "fruit", "animal"] as const) {
      for (const entry of wordlists[category].entries) {
        expect(pictures.emojiFor(category, nameOf(entry))).toBe(emojiFor(category, nameOf(entry)));
      }
    }
    for (const entry of wordlists.country.entries) {
      expect(pictures.flagCode(nameOf(entry))).toBe(flagCode(nameOf(entry)));
    }
  });

  it("doesn't load the names list (keeps it out of the app)", () => {
    const source = readFileSync(new URL("./pictures.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/names\.json|from "\.\/index"/);
  });
});
