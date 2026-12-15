import {
  checkAnswer,
  normaliseAnswer,
  prepareWordLists,
  type AnswerCheck,
  type Category,
  type SpellingMode,
} from "@letter-rush/game-core";
import { wordlists } from "./index";

/** The real lists, prepared once for tests. */
export const prepared = prepareWordLists(wordlists);

/** Checks an answer against the real lists, in the round of its own first letter. */
export function check(
  text: string,
  category: Category,
  mode: SpellingMode = "strict",
): AnswerCheck {
  const letter = normaliseAnswer(text).charAt(0).toUpperCase();
  return checkAnswer({ text, category, letter, mode }, prepared);
}

/** The entry an answer maps to, or undefined when it is not valid. */
export function entryOf(text: string, category: Category, mode: SpellingMode = "strict") {
  const result = check(text, category, mode);
  return result.status === "valid" ? result.entry : undefined;
}

/** Entry names of a category. */
export function namesIn(category: Category): string[] {
  return wordlists[category].entries.map((e) => (typeof e === "string" ? e : e.name));
}
