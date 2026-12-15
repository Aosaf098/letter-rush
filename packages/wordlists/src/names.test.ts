import { describe, expect, it } from "vitest";
import { NAME_PATTERN } from "./check";
import { check, namesIn } from "./testing";

describe("names", () => {
  it("has 8,000 to 12,000 names", () => {
    const count = namesIn("name").length;
    expect(count).toBeGreaterThanOrEqual(8000);
    expect(count).toBeLessThanOrEqual(12000);
  });
  it.each([
    "Israel",
    "Pearl",
    "Rose",
    "Jon",
    "John",
    "Mohammed",
    "Aisha",
    "Priya",
    "Wei",
    "Oluwaseun",
    "Sofia",
    "Björn",
    "Hiroshi",
    "Fatima",
    "Kwame",
    "Ana",
    "Dmitri",
    "Ngozi",
    "Lakshmi",
    "Linh",
    "Seo-yeon",
    "Aroha",
    "Wanjiru",
    "Mateo",
    "Yusuf",
    "Thabo",
    "Putri",
    "Emre",
    "Ursula",
  ])("%s is a name", (name) => {
    expect(check(name, "name").status).toBe("valid");
  });
  it("every name is well formed", () => {
    for (const name of namesIn("name")) expect(name).toMatch(NAME_PATTERN);
  });
  it.each([
    "Christ",
    "Md",
    "Abd",
    "Abu",
    "Thi",
    "Sheikh",
    "Sardar",
    "Semen",
    "Wang",
    "Park",
    "Davies",
    "Hughes",
    "Fuller",
    "Morrison",
    "Richardson",
  ])("%s (a title, particle, surname or junk) is not a name", (name) =>
    expect(check(name, "name").status).toBe("invalid"),
  );
  it("Dung is stored with its accent as Dũng", () => {
    expect(namesIn("name")).toContain("Dũng");
    expect(check("Dung", "name").status).toBe("valid");
  });
});
