import { CATEGORIES, CATEGORIES_PER_GAME, type Category } from "./categories";

export const ROUND_COUNT_OPTIONS = [5, 10, 12, 15, 20] as const;
export const TIMER_SECONDS_OPTIONS = [45, 60, 90] as const;
export const SPELLING_MODES = ["strict", "lenient"] as const;

export type SpellingMode = (typeof SPELLING_MODES)[number];

/** Points for each unique valid answer. */
export const POINTS_PER_ANSWER = 10;

export type GameSettings = {
  rounds: number;
  timerSeconds: number;
  mode: SpellingMode;
  categories: readonly Category[];
};

export type SettingsProblem = {
  code:
    "rounds" | "timer" | "mode" | "categories-count" | "categories-repeated" | "categories-unknown";
};

function isOneOf(options: readonly unknown[], value: unknown): boolean {
  return options.includes(value);
}

/** Returns every problem with the settings, in a fixed order. Empty means valid. */
export function validateSettings(settings: GameSettings): SettingsProblem[] {
  const problems: SettingsProblem[] = [];
  if (!isOneOf(ROUND_COUNT_OPTIONS, settings.rounds)) problems.push({ code: "rounds" });
  if (!isOneOf(TIMER_SECONDS_OPTIONS, settings.timerSeconds)) problems.push({ code: "timer" });
  if (!isOneOf(SPELLING_MODES, settings.mode)) problems.push({ code: "mode" });
  if (settings.categories.length !== CATEGORIES_PER_GAME) {
    problems.push({ code: "categories-count" });
  } else {
    if (new Set(settings.categories).size !== settings.categories.length) {
      problems.push({ code: "categories-repeated" });
    }
    if (settings.categories.some((c) => !isOneOf(CATEGORIES, c))) {
      problems.push({ code: "categories-unknown" });
    }
  }
  return problems;
}
