import type { Category } from "./categories";
import { normaliseAnswer } from "./normalise";
import type { SpellingMode } from "./settings";
import { findForm, isBanned, type PreparedWordLists } from "./wordlists";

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
  const key = normaliseAnswer(input.text);
  if (key === "") return { status: "blank" };

  if (!key.startsWith(normaliseAnswer(input.letter))) return invalid({ code: "wrong-letter" });

  const form = findForm(lists, category, key);
  if (form) return { status: "valid", entry: form.entry, key: form.entryKey, corrected: false };

  if (isBanned(lists, category, key)) return invalid({ code: "banned" });

  // Strict mode stops here. Lenient steps 6 and 7 (different word, typo match) follow in Task 5.
  return invalid({ code: "not-in-list" });
}
