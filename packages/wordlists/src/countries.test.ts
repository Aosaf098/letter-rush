import { describe, expect, it } from "vitest";
import { flagCode, wordlists } from "./index";
import { check, entryOf } from "./testing";

const codes = wordlists.country.entries.map((e) => (typeof e === "string" ? undefined : e.code));

describe("countries", () => {
  it("has 198 countries", () => {
    expect(wordlists.country.entries).toHaveLength(198);
  });
  it("has a unique code for each", () => {
    expect(new Set(codes).size).toBe(198);
  });
  it("includes Palestine, the Holy See and the UK nations, and not Israel", () => {
    for (const code of ["PS", "VA", "GB", "GB-ENG", "GB-SCT", "GB-WLS", "GB-NIR"]) {
      expect(codes).toContain(code);
    }
    expect(codes).not.toContain("IL");
  });
  it("gives the UK nations the right flags", () => {
    expect(flagCode("England")).toBe("GB-ENG");
    expect(flagCode("Scotland")).toBe("GB-SCT");
    expect(flagCode("Wales")).toBe("GB-WLS");
    expect(flagCode("Northern Ireland")).toBe("GB");
    expect(flagCode("United Kingdom")).toBe("GB");
    expect(flagCode("Netherlands")).toBe("NL");
  });

  it.each([
    "Russia",
    "South Korea",
    "North Korea",
    "Syria",
    "Laos",
    "Bolivia",
    "Tanzania",
    "Iran",
    "Netherlands",
    "The Netherlands",
    "Myanmar",
    "Palestine",
    "Holy See",
    "Gambia",
    "The Gambia",
    "Côte d'Ivoire",
    "Cote dIvoire",
    "Guinea-Bissau",
    "Guinea Bissau",
    "Congo",
    "Democratic Republic of the Congo",
    "Eswatini",
    "North Macedonia",
    "Timor-Leste",
    "Sri Lanka",
    "England",
    "Scotland",
    "Wales",
    "Northern Ireland",
    "United Kingdom",
    "United States",
    "Venezuela",
    "Moldova",
    "Micronesia",
    "Brunei",
    "Bahamas",
    "Peru",
  ])("%s is valid", (name) => {
    expect(check(name, "country").status).toBe("valid");
  });

  it.each([
    ["Czechia", "Czech Republic"],
    ["Viet Nam", "Vietnam"],
    ["Türkiye", "Turkey"],
    ["Cabo Verde", "Cape Verde"],
    ["Holy See", "Vatican City"],
    ["Saint Lucia", "St Lucia"],
    ["Saint Kitts and Nevis", "St. Kitts and Nevis"],
    ["United States", "United States of America"],
    ["Russia", "Russian Federation"],
    ["Brunei", "Brunei Darussalam"],
    ["United Kingdom", "Great Britain"],
    ["Democratic Republic of the Congo", "DR Congo"],
  ])("%s and %s are the same answer", (a, b) => {
    expect(entryOf(a, "country")).toBeDefined();
    expect(entryOf(b, "country")).toBe(entryOf(a, "country"));
  });

  it.each([
    "Republic of Korea",
    "United Republic of Tanzania",
    "Republic of the Congo",
    "USA",
    "UK",
    "UAE",
    "DRC",
    "Atlantis",
  ])("%s is not valid", (name) => {
    expect(check(name, "country").status).toBe("invalid");
  });

  it.each([
    "Holland",
    "Burma",
    "Israel",
    "Swaziland",
    "Macedonia",
    "East Timor",
    "Ivory Coast",
    "Ceylon",
    "Persia",
    "Siam",
    "Western Samoa",
  ])("%s is banned in strict and lenient mode", (name) => {
    for (const mode of ["strict", "lenient"] as const) {
      expect(check(name, "country", mode)).toEqual({
        status: "invalid",
        reason: { code: "banned" },
      });
    }
  });
  it("bans Zaire (Z is never a round letter, so checked on the list)", () => {
    expect(wordlists.country.banned).toContain("Zaire");
  });
});
