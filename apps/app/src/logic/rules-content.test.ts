import { ROUND_COUNT_OPTIONS, TIMER_SECONDS_OPTIONS } from "@letter-rush/game-core";
import { describe, expect, it } from "vitest";
import { RULES, timerLabel } from "./rules-content";

const all = RULES.flatMap((s) => [s.title, ...s.lines]).join("\n");

describe("Rules page content (every rule a player needs, from docs/SPEC.md)", () => {
  it("has the sections in order", () => {
    expect(RULES.map((s) => s.title)).toEqual([
      "The game",
      "Categories",
      "Valid answers",
      "How answers are compared",
      "Spelling",
      "Scoring",
      "Finishing a round",
      "Between rounds",
      "Leaving and rejoining",
      "Winning",
    ]);
  });

  it("uses the live settings, so it can't drift from the game", () => {
    expect(all).toContain("4 to 8 players");
    expect(all).toContain(`${ROUND_COUNT_OPTIONS.slice(0, -1).join(", ")} or 20 rounds`);
    expect(all).toContain(
      TIMER_SECONDS_OPTIONS.map(timerLabel)
        .join(", ")
        .replace(/, ([^,]*)$/, " or $1"),
    );
    expect(timerLabel(45)).toBe("45 seconds");
    expect(timerLabel(60)).toBe("1 minute");
    expect(timerLabel(90)).toBe("1 minute 30 seconds");
  });

  it("covers letters, categories and answers", () => {
    expect(all).toContain("Q, X and Z");
    expect(all).toContain("Name, Country, Flower, Fruit and Animal");
    expect(all).toContain("Holland");
    expect(all).toMatch(/"Mango" is not a name/);
    expect(all).toContain("Aosaf");
  });

  it("covers spelling, scoring, Done, the host and rejoining", () => {
    expect(all).toContain("Nicaraguaaaa");
    expect(all).toContain("10 points");
    expect(all).toContain("40 points");
    expect(all).toContain("none of them scores it");
    expect(all).toContain("10 more seconds");
    expect(all).toContain("The host starts the next round");
    expect(all).toContain("If the host hasn't pressed it after 60 seconds, any player can.");
    expect(all).toContain("Answers shorter than 4 letters must be spelled exactly right");
    expect(all).toContain(
      "If the host is gone for 15 seconds, the earliest-joined player who is still connected takes over as host. If nobody is connected then, the next player to reconnect does.",
    );
    expect(all).toContain(
      "If the host leaves during the game, the earliest-joined player who is still connected takes over at once.",
    );
    expect(all).toContain("Rounds you miss score 0");
    expect(all).toContain("then 30-point, then 20-point rounds");
  });

  it("follows the wording rules: short sentences, no exclamation marks", () => {
    expect(all).not.toContain("!");
    for (const s of RULES) for (const line of s.lines) expect(line.length).toBeLessThan(220);
  });
});
