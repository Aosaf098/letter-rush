import type { Category } from "./categories";
import { checkAnswer, type AnswerCheck } from "./check-answer";
import { POINTS_PER_ANSWER, type SpellingMode } from "./settings";
import type { PreparedWordLists } from "./wordlists";

export type ScoredAnswer = {
  text: string;
  check: AnswerCheck;
  points: number;
  duplicate: boolean;
  /** Other player IDs whose valid answer matched the same entry, in `players` order. */
  sharedWith: string[];
};

export type PlayerRoundScore = {
  playerId: string;
  total: number;
  answers: Partial<Record<Category, ScoredAnswer>>;
};

export type RoundInput = {
  letter: string;
  mode: SpellingMode;
  categories: readonly Category[];
  players: readonly string[];
  answers: Readonly<Record<string, Partial<Record<Category, string>>>>;
};

/** Scores one round: 10 points per valid answer that no other player also gave. */
export function scoreRound(input: RoundInput, lists: PreparedWordLists): PlayerRoundScore[] {
  const { letter, mode, categories, players, answers } = input;

  const checked = players.map((playerId) =>
    categories.map((category) => {
      const playerAnswers = Object.hasOwn(answers, playerId) ? answers[playerId] : undefined;
      const raw =
        playerAnswers && Object.hasOwn(playerAnswers, category) ? playerAnswers[category] : "";
      const text = typeof raw === "string" ? raw : "";
      return { text, check: checkAnswer({ text, category, letter, mode }, lists) };
    }),
  );

  return players.map((playerId, p) => {
    const scored: Partial<Record<Category, ScoredAnswer>> = {};
    let total = 0;
    categories.forEach((category, c) => {
      const { text, check } = checked[p]![c]!;
      let sharedWith: string[] = [];
      if (check.status === "valid") {
        sharedWith = players.filter((other, o) => {
          const otherCheck = checked[o]![c]!.check;
          return o !== p && otherCheck.status === "valid" && otherCheck.key === check.key;
        });
      }
      const duplicate = sharedWith.length > 0;
      const points = check.status === "valid" && !duplicate ? POINTS_PER_ANSWER : 0;
      total += points;
      scored[category] = { text, check, points, duplicate, sharedWith };
    });
    return { playerId, total, answers: scored };
  });
}
