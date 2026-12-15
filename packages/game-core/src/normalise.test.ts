import { describe, expect, it } from "vitest";
import { normaliseAnswer } from "./normalise";

describe("normaliseAnswer", () => {
  it("lower-cases, trims and collapses spaces", () => {
    expect(normaliseAnswer("  NEW   zealand ")).toBe("new zealand");
    expect(normaliseAnswer("New\tZealand\n")).toBe("new zealand");
  });
  it("removes accents", () => {
    expect(normaliseAnswer("Côte")).toBe("cote");
    expect(normaliseAnswer("Écuador")).toBe("ecuador");
  });
  it("turns hyphens into spaces", () => {
    expect(normaliseAnswer("Guinea-Bissau")).toBe("guinea bissau");
    expect(normaliseAnswer("Guinea – Bissau")).toBe("guinea bissau"); // en dash
  });
  it("drops apostrophes and full stops", () => {
    expect(normaliseAnswer("Côte d'Ivoire")).toBe("cote divoire");
    expect(normaliseAnswer("Cote d’Ivoire")).toBe("cote divoire");
    expect(normaliseAnswer("Cote dIvoire")).toBe("cote divoire");
    expect(normaliseAnswer("St. Lucia")).toBe("st lucia");
  });
  it("drops a leading The", () => {
    expect(normaliseAnswer("The Netherlands")).toBe("netherlands");
    expect(normaliseAnswer("  THE   gambia")).toBe("gambia");
    expect(normaliseAnswer("The")).toBe("the");
    expect(normaliseAnswer("Theodore")).toBe("theodore");
  });
  it("returns an empty key for blank or punctuation-only text", () => {
    for (const text of ["", "   ", "...", "-", "'", " . - ' "]) {
      expect(normaliseAnswer(text)).toBe("");
    }
  });
});

describe("normaliseAnswer invisible characters", () => {
  it("removes zero-width and format characters", () => {
    expect(normaliseAnswer("​")).toBe("");
    expect(normaliseAnswer("Pe­ar​")).toBe("pear");
    expect(normaliseAnswer("﻿Pear")).toBe("pear");
    expect(normaliseAnswer("Pe‌ar‍")).toBe("pear");
  });
});
