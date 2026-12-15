import { describe, expect, it } from "vitest";
import { rankPlayers } from "./standings";
import type { Standing } from "./standings";

const order = (s: Standing[]) => s.map((p) => p.playerId);

describe("rankPlayers", () => {
  it("sorted by total", () => {
    const s = rankPlayers({ a: [10, 20], b: [40, 30], c: [0, 0] });
    expect(order(s)).toEqual(["b", "a", "c"]);
    expect(s.map((p) => p.total)).toEqual([70, 30, 0]);
    expect(s.map((p) => p.winner)).toEqual([true, false, false]);
  });
  it("tie-break 1: most 40-point rounds", () => {
    const s = rankPlayers({ b: [20, 20, 0], a: [40, 0, 0] });
    expect(order(s)).toEqual(["a", "b"]);
    expect(s.map((p) => p.place)).toEqual([1, 2]);
  });
  it("tie-break 2: most 30-point rounds", () => {
    const s = rankPlayers({ b: [20, 20], a: [30, 10] });
    expect(order(s)).toEqual(["a", "b"]);
  });
  it("tie-break 3: most 20-point rounds", () => {
    const s = rankPlayers({ b: [10, 10, 10, 10], a: [20, 10, 10, 0] });
    expect(order(s)).toEqual(["a", "b"]);
  });
  it("counts 40, 30 and 20-point rounds", () => {
    expect(rankPlayers({ a: [40, 30, 20, 20, 10, 0] })[0]).toMatchObject({
      total: 120,
      rounds40: 1,
      rounds30: 1,
      rounds20: 2,
    });
  });
  it("joint winners share place 1", () => {
    const s = rankPlayers({ a: [40, 20], b: [20, 40], c: [10, 10] });
    expect(order(s)).toEqual(["a", "b", "c"]);
    expect(s.map((p) => p.place)).toEqual([1, 1, 3]);
    expect(s.map((p) => p.winner)).toEqual([true, true, false]);
  });
  it("shares lower places too", () => {
    expect(rankPlayers({ a: [40], b: [10], c: [10] }).map((p) => p.place)).toEqual([1, 2, 2]);
  });
  it("missed rounds recorded as 0 count as 0", () => {
    expect(rankPlayers({ a: [0, 40, 0] })[0]).toMatchObject({ total: 40, rounds40: 1 });
  });
  it("no players gives no standings", () => expect(rankPlayers({})).toEqual([]));
});
