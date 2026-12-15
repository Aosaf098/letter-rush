import type { Category } from "./categories";
import { formsStartingWith, type PreparedWordLists } from "./wordlists";

/** Letters a round can use: A to Z without Q, X and Z. */
export const ROUND_LETTERS: readonly string[] = "ABCDEFGHIJKLMNOPRSTUVWY".split("");

/**
 * Round letters every chosen category can answer: at least one list form
 * (name or alternate) of each category starts with the letter.
 */
export function usableLetters(lists: PreparedWordLists, categories: readonly Category[]): string[] {
  return ROUND_LETTERS.filter((letter) =>
    categories.every((c) => formsStartingWith(lists, c, letter.toLowerCase()).length > 0),
  );
}

/**
 * Picks a letter from `letters` not used yet. `random` returns a number in
 * [0, 1). Pass `usableLetters(...)` so every chosen category can answer it.
 */
export function pickLetter(
  used: readonly string[],
  random: () => number,
  letters: readonly string[] = ROUND_LETTERS,
): string {
  const taken = new Set(used.map((letter) => letter.toUpperCase()));
  const unused = letters.filter((letter) => !taken.has(letter.toUpperCase()));
  if (unused.length === 0) throw new Error("No letters left to pick");
  const index = Math.min(Math.max(Math.floor(random() * unused.length), 0), unused.length - 1);
  return unused[index] as string;
}
