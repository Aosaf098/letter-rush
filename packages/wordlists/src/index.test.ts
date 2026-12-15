import { prepareWordLists } from "@letter-rush/game-core";
import { describe, expect, it } from "vitest";
import { makeHelpers, type WordLists } from "./helpers";
import { wordlists } from "./index";

const lists: WordLists = {
  name: { entries: ["Rose"] },
  country: {
    entries: [
      { name: "Netherlands", code: "NL" },
      { name: "Northern Ireland", code: "GB-NIR", flag: "GB" },
    ],
    banned: ["Holland"],
  },
  flower: { entries: [{ name: "Hibiscus", emoji: "🌺" }, "Aster"] },
  fruit: { entries: [{ name: "Mango", emoji: "🥭" }, { name: "Lime" }] },
  animal: { entries: [{ name: "Monkey", emoji: "🐒" }] },
};
const h = makeHelpers(lists);

describe("emojiFor", () => {
  it("returns an entry's own emoji", () => {
    expect(h.emojiFor("fruit", "Mango")).toBe("🥭");
    expect(h.emojiFor("flower", "Hibiscus")).toBe("🌺");
    expect(h.emojiFor("animal", "Monkey")).toBe("🐒");
  });
  it("falls back to 🌼 for a flower without one", () => {
    expect(h.emojiFor("flower", "Aster")).toBe("🌼");
  });
  it("returns nothing for a fruit without one", () => {
    expect(h.emojiFor("fruit", "Lime")).toBeUndefined();
  });
  it("returns nothing for names, countries and unknown entries", () => {
    expect(h.emojiFor("name", "Rose")).toBeUndefined();
    expect(h.emojiFor("country", "Netherlands")).toBeUndefined();
    expect(h.emojiFor("fruit", "Banana")).toBeUndefined();
  });
});

describe("flagCode", () => {
  it("finds a country's flag code", () => expect(h.flagCode("Netherlands")).toBe("NL"));
  it("prefers the flag over the code", () => expect(h.flagCode("Northern Ireland")).toBe("GB"));
  it("returns nothing for an unknown country", () => expect(h.flagCode("Holland")).toBeUndefined());
});

describe("wordlists", () => {
  it("is accepted by prepareWordLists", () => {
    expect(() => prepareWordLists(wordlists)).not.toThrow();
  });
});
