import { CATEGORIES } from "../categories";
import { ROUND_LETTERS } from "../letters";
import type { WordEntryInput, WordListInput } from "../wordlists";

/** A filler word for a letter, far from any real word ("Avvfill"). Not real game data. */
export function filler(letter: string): string {
  return `${letter}vvfill`;
}

/** Adds one filler entry per round letter to every category, so every letter is usable. */
export function withEveryLetter(input: WordListInput): WordListInput {
  const result = {} as WordListInput;
  for (const category of CATEGORIES) {
    const fill: WordEntryInput[] = ROUND_LETTERS.map(filler);
    result[category] = { ...input[category], entries: [...input[category].entries, ...fill] };
  }
  return result;
}
