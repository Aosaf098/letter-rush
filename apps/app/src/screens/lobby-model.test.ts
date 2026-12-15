import type { PublicPlayer } from "@letter-rush/protocol";
import { describe, expect, it } from "vitest";
import { headerLine, seatSlots, startState, TIMER_OPTIONS, toggleCategory } from "./lobby-model";

const player = (n: number, extra: Partial<PublicPlayer> = {}): PublicPlayer => ({
  seatId: `s${n}`,
  nickname: ["Sam", "Lina", "Omar", "Priya", "Jonas"][n - 1] ?? `P${n}`,
  connected: true,
  isHost: n === 1,
  ...extra,
});

describe("lobby model", () => {
  it("shows 8 seats: players first, then open seats", () => {
    const slots = seatSlots([player(1), player(2)]);
    expect(slots).toHaveLength(8);
    expect(slots.slice(0, 2).map((s) => s?.nickname)).toEqual(["Sam", "Lina"]);
    expect(slots.slice(2).every((s) => s === null)).toBe(true);
  });

  it("header: count and host", () => {
    expect(headerLine([1, 2, 3, 4, 5].map((n) => player(n)))).toBe("5 of 8 · Sam is host");
  });

  it("categories: toggle, never more than 4, kept in the standard order", () => {
    expect(toggleCategory(["name", "country", "flower", "fruit"], "fruit")).toEqual([
      "name",
      "country",
      "flower",
    ]);
    expect(toggleCategory(["name", "country", "flower", "fruit"], "animal")).toEqual([
      "name",
      "country",
      "flower",
      "fruit",
    ]);
    expect(toggleCategory(["animal", "name", "fruit"], "country")).toEqual([
      "name",
      "country",
      "fruit",
      "animal",
    ]);
  });

  it("start: host only, 4 categories, 4 connected players", () => {
    const four = [1, 2, 3, 4].map((n) => player(n));
    const cats = ["name", "country", "fruit", "animal"] as const;
    expect(startState({ you: "s2", players: four, categories: cats })).toEqual({
      enabled: false,
      reason: "Waiting for Sam to start the game.",
    });
    expect(startState({ you: "s1", players: four, categories: ["name", "fruit"] })).toEqual({
      enabled: false,
      reason: "Pick 4 categories.",
    });
    expect(startState({ you: "s1", players: four.slice(0, 2), categories: cats })).toEqual({
      enabled: false,
      reason: "Waiting for 2 more players.",
    });
    expect(
      startState({
        you: "s1",
        players: [...four.slice(0, 3), player(4, { connected: false })],
        categories: cats,
      }),
    ).toEqual({
      enabled: false,
      reason: "Waiting for 1 more player.",
    });
    expect(startState({ you: "s1", players: four, categories: cats })).toEqual({ enabled: true });
  });

  it("timer labels", () => {
    expect(TIMER_OPTIONS.map((o) => o.label)).toEqual(["45 s", "1 min", "1 min 30 s"]);
  });
});
