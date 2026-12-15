import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  POINTS_PER_ANSWER,
  ROUND_COUNT_OPTIONS,
  ROUND_LETTERS,
  SPELLING_MODES,
  TIMER_SECONDS_OPTIONS,
  normaliseAnswer,
  pickLetter,
  prepareWordLists,
  rankPlayers,
  scoreRound,
  usableLetters,
  validateSettings,
  type Category,
  type GameSettings,
} from "./index";
import { FIXTURE_INPUT } from "./testing/fixture-lists";
import { withEveryLetter } from "./testing/full-lists";

describe("public API", () => {
  it("exports the shared constants and helpers", () => {
    expect(normaliseAnswer("  Pear   Tree ")).toBe("pear tree");
    expect(ROUND_LETTERS).not.toContain("Q");
    expect(CATEGORIES).toContain("name");
    expect(ROUND_COUNT_OPTIONS).toEqual([5, 10, 12, 15, 20]);
    expect(TIMER_SECONDS_OPTIONS).toEqual([45, 60, 90]);
    expect(SPELLING_MODES).toEqual(["strict", "lenient"]);
    expect(POINTS_PER_ANSWER).toBe(10);
  });

  it("plays a 2-round lenient game end to end", () => {
    const lists = prepareWordLists(withEveryLetter(FIXTURE_INPUT));
    const categories: Category[] = ["name", "country", "fruit", "animal"];
    const settings: GameSettings = { rounds: 5, timerSeconds: 45, mode: "lenient", categories };
    expect(validateSettings(settings, lists)).toEqual([]);

    const random = () => 15.5 / 23;
    const letters = usableLetters(lists, categories);
    const letter1 = pickLetter([], random, letters);
    const letter2 = pickLetter([letter1], random, letters);
    expect(letter1).toBe("P");
    expect(letter2).toBe("O");

    const players = ["a", "b"];
    const round1 = scoreRound(
      {
        letter: letter1,
        mode: settings.mode,
        categories,
        players,
        answers: {
          a: { name: "Pearl", country: "Peru", fruit: "Pineapple", animal: "Panda" },
          b: { name: "", country: "Poland", fruit: "Pinapple", animal: "" },
        },
      },
      lists,
    );
    const round2 = scoreRound(
      { letter: letter2, mode: settings.mode, categories, players, answers: { a: {}, b: {} } },
      lists,
    );

    const totals = (r: typeof round1) => Object.fromEntries(r.map((p) => [p.playerId, p.total]));
    expect(totals(round1)).toEqual({ a: 30, b: 10 });
    expect(totals(round2)).toEqual({ a: 0, b: 0 });

    const standings = rankPlayers({
      a: [totals(round1).a!, totals(round2).a!],
      b: [totals(round1).b!, totals(round2).b!],
    });
    expect(standings.find((s) => s.playerId === "a")).toMatchObject({ place: 1, winner: true });
    expect(standings.find((s) => s.playerId === "b")).toMatchObject({ place: 2, winner: false });
  });
});
