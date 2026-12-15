import * as flags from "country-flag-icons/string/3x2";
import { wordlists } from "@letter-rush/wordlists";
import { flagCode } from "@letter-rush/wordlists/pictures";
import { describe, expect, it } from "vitest";
import { flagSvg } from "./flags";

describe("flags", () => {
  it("every country on the list has a flag image", () => {
    const missing: string[] = [];
    for (const entry of wordlists.country.entries) {
      const name = typeof entry === "string" ? entry : entry.name;
      const code = flagCode(name);
      if (!code || !flagSvg(code)) missing.push(`${name} (${code})`);
    }
    expect(missing).toEqual([]);
  });

  it("looks up subdivision flags by their code", () => {
    expect(flagSvg("GB-WLS")).toBe((flags as Record<string, string>).GB_WLS);
    expect(flagSvg("PS")).toMatch(/^<svg/);
    expect(flagSvg("ZZ")).toBeUndefined();
  });
});
