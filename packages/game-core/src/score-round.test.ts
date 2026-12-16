import { describe, expect, it } from "vitest";
import type { Category } from "./categories";
import { scoreRound, type PlayerRoundScore } from "./score-round";
import type { SpellingMode } from "./settings";
import { FIXTURE_LISTS } from "./testing/fixture-lists";

const score = (
  letter: string,
  mode: SpellingMode,
  answers: Record<string, Partial<Record<Category, string>>>,
  categories: Category[] = ["name", "country", "fruit", "animal"],
  players = Object.keys(answers),
) => scoreRound({ letter, mode, categories, players, answers }, FIXTURE_LISTS);

const pts = (r: PlayerRoundScore[], id: string, c: Category) =>
  r.find((p) => p.playerId === id)?.answers[c]?.points;

describe("scoreRound", () => {
  it("a unique valid answer scores 10", () => {
    expect(pts(score("P", "strict", { a: { fruit: "Pear" } }), "a", "fruit")).toBe(10);
  });
  it("four unique valid answers score 40", () => {
    const r = score("P", "strict", {
      a: { name: "Pearl", country: "Peru", fruit: "Pear", animal: "Panda" },
    });
    expect(r[0]?.total).toBe(40);
  });
  it.each([
    ["two", ["a", "b"]],
    ["three", ["a", "b", "c"]],
  ])("%s players with the same answer all score 0", (_n, ids) => {
    const answers = Object.fromEntries(ids.map((id) => [id, { fruit: "Pear" }]));
    const r = score("P", "strict", { ...answers, z: { fruit: "Peach" } });
    for (const id of ids) {
      expect(pts(r, id, "fruit")).toBe(0);
      expect(r.find((p) => p.playerId === id)?.answers.fruit?.duplicate).toBe(true);
    }
    expect(pts(r, "z", "fruit")).toBe(10);
  });
  it("ROSE and rose cancel", () => {
    const r = score("R", "strict", { a: { name: "ROSE" }, b: { name: "  rose " } });
    expect([pts(r, "a", "name"), pts(r, "b", "name")]).toEqual([0, 0]);
  });
  it("lenient: Pineapple and Pinapple cancel", () => {
    const r = score("P", "lenient", { a: { fruit: "Pineapple" }, b: { fruit: "Pinapple" } });
    expect([pts(r, "a", "fruit"), pts(r, "b", "fruit")]).toEqual([0, 0]);
  });
  it("strict: Pineapple still scores next to Pinapple", () => {
    const r = score("P", "strict", { a: { fruit: "Pineapple" }, b: { fruit: "Pinapple" } });
    expect([pts(r, "a", "fruit"), pts(r, "b", "fruit")]).toEqual([10, 0]);
    expect(r.find((p) => p.playerId === "b")?.answers.fruit?.duplicate).toBe(false);
  });
  it("Czechia and Czech Republic cancel", () => {
    const r = score("C", "strict", { a: { country: "Czechia" }, b: { country: "Czech Republic" } });
    expect([pts(r, "a", "country"), pts(r, "b", "country")]).toEqual([0, 0]);
  });
  it("Jon and John both score", () => {
    const r = score("J", "strict", { a: { name: "Jon" }, b: { name: "John" } });
    expect([pts(r, "a", "name"), pts(r, "b", "name")]).toEqual([10, 10]);
  });
  it("Rose as Name and as Flower both score", () => {
    const cats: Category[] = ["name", "flower", "fruit", "animal"];
    const r = score("R", "strict", { a: { name: "Rose" }, b: { flower: "Rose" } }, cats);
    expect([pts(r, "a", "name"), pts(r, "b", "flower")]).toEqual([10, 10]);
  });
  it("one player's Rose scores in Name and Flower", () => {
    const r = score("R", "strict", { a: { name: "Rose", flower: "Rose" } }, [
      "name",
      "flower",
      "fruit",
      "animal",
    ]);
    expect(r[0]?.total).toBe(20);
  });
  it("invalid and blank answers never cancel a valid one", () => {
    const r = score("P", "strict", {
      a: { fruit: "Pear" },
      b: { fruit: "Pearr" },
      c: { fruit: "" },
    });
    expect([pts(r, "a", "fruit"), pts(r, "b", "fruit"), pts(r, "c", "fruit")]).toEqual([10, 0, 0]);
  });
  it("blank and missing answers score 0, and a player with no answers scores 0", () => {
    const r = score("P", "strict", { a: { fruit: "Pear" } }, undefined, ["a", "absent"]);
    const absent = r.find((p) => p.playerId === "absent");
    expect(absent?.total).toBe(0);
    expect(Object.keys(absent?.answers ?? {}).sort()).toEqual([
      "animal",
      "country",
      "fruit",
      "name",
    ]);
    expect(absent?.answers.fruit).toEqual({
      text: "",
      check: { status: "blank" },
      points: 0,
      duplicate: false,
      sharedWith: [],
    });
  });
  it("gives the app everything it needs per answer: status, matched entry, reason and who else wrote it", () => {
    const r = score("P", "lenient", {
      omar: { fruit: "Pineapple", animal: "Lon" }, // wrong letter for P
      sara: { fruit: "pinapple", animal: "Panda" },
      li: { fruit: "Pimaple", animal: "" }, // two typos
      kai: { fruit: "Pineapple" },
    });
    const ans = (id: string, c: Category) => r.find((p) => p.playerId === id)?.answers[c];
    expect(ans("sara", "fruit")).toEqual({
      text: "pinapple",
      check: { status: "valid", entry: "Pineapple", key: "pineapple", corrected: true },
      points: 0,
      duplicate: true,
      sharedWith: ["omar", "kai"],
    });
    expect(ans("omar", "fruit")?.sharedWith).toEqual(["sara", "kai"]);
    expect(ans("li", "fruit")).toEqual({
      text: "Pimaple",
      check: { status: "invalid", reason: { code: "not-in-list" } },
      points: 0,
      duplicate: false,
      sharedWith: [],
    });
    expect(ans("omar", "animal")?.check).toEqual({
      status: "invalid",
      reason: { code: "wrong-letter" },
    });
    expect(ans("sara", "animal")).toMatchObject({ points: 10, duplicate: false, sharedWith: [] });
  });
  it("reports ambiguous typos with their candidates", () => {
    const r = score("L", "lenient", { a: { animal: "Lioon" } });
    expect(r[0]?.answers.animal?.check).toEqual({
      status: "invalid",
      reason: { code: "ambiguous", candidates: ["Lion", "Loon"] },
    });
    expect(r[0]?.total).toBe(0);
  });
  it("follows the host's categories", () => {
    const withoutFlower = score("R", "strict", { a: { name: "Rose", flower: "Rose" } }, [
      "name",
      "country",
      "fruit",
      "animal",
    ]);
    expect(withoutFlower[0]?.total).toBe(10);
    expect(withoutFlower[0]?.answers.flower).toBeUndefined();
  });
  it("ignores answers from players not in the game", () => {
    const r = score("P", "strict", { a: { fruit: "Pear" }, ghost: { fruit: "Pear" } }, undefined, [
      "a",
    ]);
    expect(r.map((p) => p.playerId)).toEqual(["a"]);
    expect(pts(r, "a", "fruit")).toBe(10);
  });
  it("returns JSON-safe data", () => {
    const r = score("P", "lenient", { a: { fruit: "Pinapple" }, b: { animal: "Lioon" } });
    expect(JSON.parse(JSON.stringify(r))).toEqual(r);
  });
});

describe("scoreRound hostile input", () => {
  it("treats non-string answers as blank without throwing", () => {
    const answers = {
      a: { fruit: 5, animal: {}, country: null, name: true },
      b: { fruit: "Pear" },
    } as unknown as Record<string, Partial<Record<Category, string>>>;
    const r = score("P", "strict", answers);
    const a = r.find((p) => p.playerId === "a");
    expect(a?.total).toBe(0);
    for (const c of ["name", "country", "fruit", "animal"] as const) {
      expect(a?.answers[c]?.text).toBe("");
      expect(a?.answers[c]?.check).toEqual({ status: "blank" });
    }
    expect(r.find((p) => p.playerId === "b")?.total).toBe(10);
  });
  it("does not read inherited properties for odd player IDs", () => {
    const r = scoreRound(
      {
        letter: "P",
        mode: "strict",
        categories: ["name", "country", "fruit", "animal"],
        players: ["constructor", "toString"],
        answers: {},
      },
      FIXTURE_LISTS,
    );
    for (const p of r) {
      expect(p.total).toBe(0);
      for (const a of Object.values(p.answers)) expect(a.check).toEqual({ status: "blank" });
    }
  });
  it("lenient: Nicaraguaaaa and Nicaragua are the same answer", () => {
    const r = score(
      "N",
      "lenient",
      { a: { country: "Nicaraguaaaa" }, b: { country: "Nicaragua" } },
      ["name", "country", "fruit", "animal"],
    );
    expect([pts(r, "a", "country"), pts(r, "b", "country")]).toEqual([0, 0]);
  });
});
