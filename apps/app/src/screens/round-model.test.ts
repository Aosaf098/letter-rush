import { describe, expect, it } from "vitest";
import { bannerText, canPressDone, displayEnd, progress, rowsFor } from "./round-model";

const names = (seatId: string) => ({ s1: "Sam", s2: "Lina" })[seatId] ?? "?";

describe("round model", () => {
  it("rows follow the game's chosen categories, Animal included", () => {
    expect(rowsFor(["name", "country", "fruit", "animal"]).map((r) => r.label)).toEqual([
      "Name",
      "Country",
      "Fruit",
      "Animal",
    ]);
  });

  it("the round ends at the countdown or the round timer, whichever comes first", () => {
    expect(displayEnd({ endsAt: 60_000, countdown: null })).toBe(60_000);
    expect(displayEnd({ endsAt: 60_000, countdown: { bySeatId: "s2", endsAt: 15_000 } })).toBe(
      15_000,
    );
    expect(displayEnd({ endsAt: 60_000, countdown: { bySeatId: "s2", endsAt: 60_000 } })).toBe(
      60_000,
    );
  });

  it("countdown banner", () => {
    expect(bannerText({ bySeatId: "s2", endsAt: 0 }, names, "s1", 7_000)).toEqual({
      who: "Lina is done.",
      rest: "The round ends in 7 seconds.",
    });
    expect(bannerText({ bySeatId: "s1", endsAt: 0 }, names, "s1", 900)).toEqual({
      who: "You're done.",
      rest: "The round ends in 1 second.",
    });
  });

  it("progress shows the share of the round left", () => {
    expect(progress(42_000, 60)).toBeCloseTo(0.7);
    expect(progress(0, 45)).toBe(0);
    expect(progress(99_000, 45)).toBe(1);
  });

  it("Done needs every chosen category filled in", () => {
    const cats = ["name", "country", "fruit", "animal"] as const;
    expect(canPressDone({ name: "Maya", country: "Mexico", fruit: "Mango" }, cats)).toBe(false);
    expect(
      canPressDone({ name: "Maya", country: "Mexico", fruit: "Mango", animal: "  " }, cats),
    ).toBe(false);
    expect(
      canPressDone({ name: "Maya", country: "Mexico", fruit: "Mango", animal: "Moose" }, cats),
    ).toBe(true);
  });
});
