import {
  CATEGORIES,
  collapseRepeats,
  isWithinOneEdit,
  normaliseAnswer,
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
  it("names: any name-like answer scores; other lists' words are not names unless listed", () => {
    for (const mode of ["strict", "lenient"] as const) {
      for (const text of ["Aosaf", "Namir", "Nomrud", "Wynn", "Mohammed"]) {
        expect(entryOf(text, "name", mode)).toBe(text);
      }
      for (const text of ["Rose", "Lily", "Chad", "Jordan", "Georgia", "Robin"]) {
        expect(entryOf(text, "name", mode)).toBe(text);
      }
      for (const text of ["Mango", "France"]) {
        expect(check(text, "name", mode)).toEqual({
          status: "invalid",
          reason: { code: "not-a-name" },
        });
      }
      // "xkcd" and "qwrtz" fail too (see game-core names.test.ts), but X and Q are never round letters.
      for (const text of ["fffss", "Kxcd", "Brrkt", "Ababab"]) {
        expect(check(text, "name", mode)).toEqual({
          status: "invalid",
          reason: { code: "not-name-like" },
        });
      }
      // On the names list, so the junk filter is skipped.
      expect(entryOf("Armstrong", "name", mode)).toBe("Armstrong");
      expect(entryOf("Gottschalk", "name", mode)).toBe("Gottschalk");
    }
  });
  it("Aosaf and Asaf are different names; Asaf is not read as anything else", () => {
    expect(check("Aosaf", "name", "lenient")).toEqual(
      expect.objectContaining({ entry: "Aosaf", corrected: false }),
    );
    expect(check("Asaf", "name", "lenient")).toEqual(
      expect.objectContaining({ entry: "Asaf", corrected: false }),
    );
  });
  it("lenient forgives repeated letters: Nicaraguaaaa is Nicaragua; strict doesn't", () => {
    expect(check("Nicaraguaaaa", "country", "lenient")).toEqual(
      expect.objectContaining({ entry: "Nicaragua", corrected: true }),
    );
    expect(check("Nicaraguaaaa", "country", "strict").status).toBe("invalid");
    expect(entryOf("Gooseberry", "fruit", "lenient")).toBe("Gooseberry");
    expect(check("Hollland", "country", "lenient")).toEqual({
      status: "invalid",
      reason: { code: "banned" },
    });
  });
  it.each(["country", "flower", "fruit", "animal"] as const)(
    "%s: no two entries (or an entry and a banned name) collapse to the same key",
    (category) => {
      const owner = new Map<string, string>();
      const clashes: string[] = [];
      const { entries, banned = [] } = wordlists[category];
      for (const entry of entries) {
        const name = typeof entry === "string" ? entry : entry.name;
        const forms =
          typeof entry === "string" ? [entry] : [entry.name, ...(entry.alternates ?? [])];
        for (const form of forms) {
          const key = collapseRepeats(normaliseAnswer(form));
          const other = owner.get(key);
          if (other !== undefined && other !== name) clashes.push(`${other} / ${name}`);
          owner.set(key, name);
        }
      }
      for (const word of banned) {
        const other = owner.get(collapseRepeats(normaliseAnswer(word)));
        if (other !== undefined) clashes.push(`${other} / banned ${word}`);
      }
      expect(clashes).toEqual([]);
    },
  );
  it.each([
    ["Catt", "animal", "Cat"],
    ["Bearr", "animal", "Bear"],
    ["Irelandd", "country", "Ireland"],
    ["Irreland", "country", "Ireland"],
    ["Iraan", "country", "Iran"],
    ["Maltt", "country", "Malta"],
  ] as const)("one extra letter is still one typo: %s is %s", (typed, category, entry) => {
    expect(entryOf(typed, category, "lenient")).toBe(entry);
  });
  it("an extra last letter is never 'too close' unless plain one-typo matching already finds two words", () => {
    const bad: string[] = [];
    for (const category of ["country", "flower", "fruit", "animal"] as const) {
      const forms = wordlists[category].entries.flatMap((e) =>
        typeof e === "string"
          ? [[e, e]]
          : [e.name, ...(e.alternates ?? [])].map((f) => [f, e.name]),
      );
      for (const [, name] of forms) {
        const typed = name! + name!.slice(-1);
        const key = normaliseAnswer(typed);
        if (!ROUND_LETTERS.includes(key.charAt(0).toUpperCase())) continue;
        if (key.replace(/[^\p{L}]/gu, "").length < 4) continue; // short answers: exact only
        const plain = new Set(
          forms.filter(([f]) => isWithinOneEdit(key, normaliseAnswer(f!))).map(([, n]) => n),
        );
        const result = check(typed, category, "lenient");
        if (result.status !== "valid" && plain.size === 1) bad.push(`${typed} (${category})`);
      }
    }
    expect(bad).toEqual([]);
  });
  it("short answers get no typo help: Bx isn't Bee, Apl isn't Apple; Fig, Emu, Cat score; Catt is Cat", () => {
    expect(check("Bx", "animal", "lenient").status).toBe("invalid");
    expect(check("Apl", "fruit", "lenient").status).toBe("invalid");
    expect(entryOf("Fig", "fruit", "lenient")).toBe("Fig");
    expect(entryOf("Emu", "animal", "lenient")).toBe("Emu");
    expect(entryOf("Cat", "animal", "lenient")).toBe("Cat");
    expect(entryOf("Catt", "animal", "lenient")).toBe("Cat");
  });
  it("Eggplant and Aubergine are valid fruits; Monkey is an animal", () => {
    expect(entryOf("Eggplant", "fruit")).toBeDefined();
    expect(entryOf("Aubergine", "fruit")).toBeDefined();
    expect(entryOf("Monkey", "animal")).toBe("Monkey");
  });
});
