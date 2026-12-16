import { describe, expect, it } from "vitest";
import {
  bannerText,
  canPressDone,
  displayEnd,
  enterAction,
  focusOnStart,
  progress,
  rowsFor,
} from "./round-model";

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

describe("keyboard in the round", () => {
  const cats = ["name", "country", "flower", "animal"] as const;
  const full = { name: "Maya", country: "Mexico", flower: "Magnolia", animal: "Moose" };

  it("Enter moves to the next answer box", () => {
    expect(enterAction(0, {}, cats)).toEqual({ focus: 1 });
    expect(enterAction(2, full, cats)).toEqual({ focus: 3 });
  });
  it("Enter in the last box presses Done when every answer is filled in", () => {
    expect(enterAction(3, full, cats)).toEqual({ done: true });
  });
  it("Enter in the last box with an empty answer goes to the first empty box", () => {
    expect(enterAction(3, { ...full, country: "" }, cats)).toEqual({ focus: 1 });
    expect(enterAction(3, { ...full, name: "   " }, cats)).toEqual({ focus: 0 });
  });
  it("the first box is focused when a round starts, unless your answers are locked", () => {
    expect(focusOnStart({ youAreDone: false }, false)).toBe(0);
    expect(focusOnStart({ youAreDone: true }, false)).toBeNull();
    expect(focusOnStart({ youAreDone: false }, true)).toBeNull();
  });
});
