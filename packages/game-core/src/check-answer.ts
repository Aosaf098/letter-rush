import type { Category } from "./categories";
import { ROUND_LETTERS } from "./letters";
import { normaliseAnswer } from "./normalise";
import type { SpellingMode } from "./settings";
import { isWithinOneEdit } from "./distance";
import {
  findForm,
  formsStartingWith,
  isBanned,
  isKnownInAnyCategory,
  type PreparedWordLists,
} from "./wordlists";

export type InvalidReason =
  | { code: "wrong-letter" }
  | { code: "banned" }
  | { code: "not-in-list" }
  | { code: "different-word" }
  | { code: "ambiguous"; candidates: string[] };

export type AnswerCheck =
  | { status: "valid"; entry: string; key: string; corrected: boolean }
  | { status: "blank" }
  | { status: "invalid"; reason: InvalidReason };

export type AnswerInput = {
  text: string;
  category: Category;
  letter: string;
  mode: SpellingMode;
};

function invalid(reason: InvalidReason): AnswerCheck {
  return { status: "invalid", reason };
}

/** Decides whether one typed answer is valid for the round. */
export function checkAnswer(input: AnswerInput, lists: PreparedWordLists): AnswerCheck {
  const { category } = input;
  const letterKey = normaliseAnswer(input.letter);
  if (!ROUND_LETTERS.includes(letterKey.toUpperCase())) {
    throw new Error(`Invalid round letter "${input.letter}"`);
  }
  const key = normaliseAnswer(input.text);
  if (key === "") return { status: "blank" };

  if (!key.startsWith(letterKey)) return invalid({ code: "wrong-letter" });

  const form = findForm(lists, category, key);
  if (form) return { status: "valid", entry: form.entry, key: form.entryKey, corrected: false };

  if (isBanned(lists, category, key)) return invalid({ code: "banned" });

  if (input.mode === "strict") return invalid({ code: "not-in-list" });

  // Lenient: a real word from another category is a different word, not a typo.
  if (isKnownInAnyCategory(lists, key)) return invalid({ code: "different-word" });

  // Lenient: one typo away from an entry that starts with the round's letter.
  const entries = new Map<string, string>();
  for (const candidate of formsStartingWith(lists, category, letterKey)) {
    if (isWithinOneEdit(key, candidate.formKey)) entries.set(candidate.entryKey, candidate.entry);
  }
  if (entries.size === 0) return invalid({ code: "not-in-list" });
  if (entries.size > 1) {
    const candidates = [...entries.values()].sort((a, b) => a.localeCompare(b));
    return invalid({ code: "ambiguous", candidates });
  }
  const [[entryKey, entry]] = [...entries] as [[string, string]];
  return { status: "valid", entry, key: entryKey, corrected: true };
}
