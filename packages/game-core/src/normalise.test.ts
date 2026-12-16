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
    expect(normaliseAnswer("Guinea—Bissau")).toBe("guinea bissau"); // em dash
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

describe("normaliseAnswer letter folding", () => {
  it("folds letters that act like accented letters", () => {
    expect(normaliseAnswer("Møller")).toBe("moller");
    expect(normaliseAnswer("Øresund")).toBe("oresund");
    expect(normaliseAnswer("Łukasz")).toBe("lukasz");
    expect(normaliseAnswer("Đorđe")).toBe("dorde");
    expect(normaliseAnswer("Strauß")).toBe("strauss");
    expect(normaliseAnswer("STRAUẞ")).toBe("strauss");
    expect(normaliseAnswer("Æsir")).toBe("aesir");
    expect(normaliseAnswer("Cœur")).toBe("coeur");
    expect(normaliseAnswer("Þórr")).toBe("thorr");
    expect(normaliseAnswer("Guðrún")).toBe("gudrun");
  });
  it("folded letters match their plain spelling", () => {
    expect(normaliseAnswer("Møller")).toBe(normaliseAnswer("Moller"));
    expect(normaliseAnswer("Strauß")).toBe(normaliseAnswer("Strauss"));
  });
});
