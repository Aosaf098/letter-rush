import { describe, expect, it } from "vitest";
import {
  bannerText,
  canPressDone,
  displayEnd,
  doneHint,
  enterAction,
  enterHint,
  focusOnStart,
  progress,
  rowsFor,
  scoresSoFar,
  submitBehaviorFor,
} from "./round-model";
import type { PublicPlayer, RoundResults } from "@letter-rush/protocol";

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

describe("scores so far (wide round screen)", () => {
  const players: PublicPlayer[] = ["Sam", "Lina", "Omar"].map((nickname, i) => ({
    seatId: `s${i + 1}`,
    nickname,
    connected: true,
    isHost: i === 0,
  }));
  const after = (totals: Record<string, number>): RoundResults => ({
    round: 1,
    letter: "M",
    scores: [],
    totals,
    last: false,
    openToAllAt: 0,
  });

  it("round 1: everyone on 0, in seat order", () => {
    expect(scoresSoFar(players, [], "s2")).toEqual([
      { seatId: "s1", nickname: "Sam", total: 0, isYou: false },
      { seatId: "s2", nickname: "Lina", total: 0, isYou: true },
      { seatId: "s3", nickname: "Omar", total: 0, isYou: false },
    ]);
  });
  it("later rounds: the totals after the last round, highest first, ties in seat order", () => {
    const rounds = [after({ s1: 10, s2: 20, s3: 0 }), after({ s1: 30, s2: 50, s3: 30 })];
    expect(scoresSoFar(players, rounds, "s1").map((r) => [r.nickname, r.total])).toEqual([
      ["Lina", 50],
      ["Sam", 30],
      ["Omar", 30],
    ]);
  });
});

describe("round hints", () => {
  const cats = ["name", "country", "flower", "animal"] as const;
  const full = { name: "Maya", country: "Mexico", flower: "Magnolia", animal: "Moose" };
  it("a greyed-out Done explains itself, counting the game's categories", () => {
    expect(doneHint({ name: "Maya" }, cats, false)).toBe("Fill in all 4 answers to finish.");
    expect(doneHint(full, cats, false)).toBeNull();
    expect(doneHint({}, cats, true)).toBeNull();
  });
  it("the Enter hint changes in the last box", () => {
    expect(enterHint(0, 4)).toBe("for the next box");
    expect(enterHint(null, 4)).toBe("for the next box");
    expect(enterHint(3, 4)).toBe("to finish");
  });
});

describe("phone keyboard on Enter", () => {
  it("keeps the keyboard up between boxes and closes it after the last one", () => {
    expect(submitBehaviorFor(0, 4)).toBe("submit");
    expect(submitBehaviorFor(2, 4)).toBe("submit");
    expect(submitBehaviorFor(3, 4)).toBe("blurAndSubmit");
  });
});
