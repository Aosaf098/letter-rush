import type { Category } from "./categories";
import { ROUND_LETTERS } from "./letters";
import { collapseRepeats, normaliseAnswer } from "./normalise";
import type { SpellingMode } from "./settings";
import { isWithinOneEdit } from "./distance";
import { hasNameCharacters, looksLikeName } from "./names";
import {
  findForm,
  formsCollapsedTo,
  formsStartingWith,
  isBannedCollapsed,
  isBanned,
  isOtherListEntry,
  blocksTypoHelp,
  type PreparedWordLists,
} from "./wordlists";

export type InvalidReason =
  | { code: "wrong-letter" }
  | { code: "banned" }
  | { code: "not-in-list" }
  | { code: "different-word" }
  | { code: "ambiguous"; candidates: string[] }
  /** Name only: a word from the Country, Flower, Fruit or Animal list that isn't a listed name. */
  | { code: "not-a-name" }
  /** Name only: fails the name checks (characters, vowels, repeated letters, consonants). */
  | { code: "not-name-like" };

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

/** Lenient typo help (typos, repeated and double letters) needs this many letters. */
export const MIN_LETTERS_FOR_TYPO_HELP = 4;

function letterCount(key: string): number {
  return key.replace(/[^\p{L}]/gu, "").length;
}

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

  if (category === "name") return checkUnlistedName(input.text, key, lists);

  if (isBanned(lists, category, key)) return invalid({ code: "banned" });

  if (input.mode === "strict") return invalid({ code: "not-in-list" });

  // Lenient: a real word from another category is a different word, not a typo.
  if (blocksTypoHelp(lists, key)) return invalid({ code: "different-word" });

  // Lenient: answers under 4 letters (after tidying) get no typo help ("Bx" isn't Bee).
  if (letterCount(key) < MIN_LETTERS_FOR_TYPO_HELP) return invalid({ code: "not-in-list" });

  // Lenient, first: one typo away from an entry that starts with the round's letter, as
  // typed. "Catt" is Cat; "Lon" is too close to Lion and Loon.
  const candidates = formsStartingWith(lists, category, letterKey);
  const entries = new Map<string, string>();
  for (const candidate of candidates) {
    if (isWithinOneEdit(key, candidate.formKey)) entries.set(candidate.entryKey, candidate.entry);
  }

  // Lenient, only when that finds nothing: runs of one letter collapse, in the answer and
  // the lists ("Nicaraguaaaa"), then one more typo is allowed.
  if (entries.size === 0) {
    const collapsed = collapseRepeats(key);
    if (isBannedCollapsed(lists, category, collapsed)) return invalid({ code: "banned" });
    for (const form of formsCollapsedTo(lists, category, collapsed)) {
      entries.set(form.entryKey, form.entry);
    }
    for (const candidate of candidates) {
      if (isWithinOneEdit(collapsed, candidate.collapsedKey)) {
        entries.set(candidate.entryKey, candidate.entry);
      }
    }
  }
  if (entries.size === 0) return invalid({ code: "not-in-list" });
  if (entries.size > 1) {
    const candidates = [...entries.values()].sort((a, b) => a.localeCompare(b));
    return invalid({ code: "ambiguous", candidates });
  }
  const [[entryKey, entry]] = [...entries] as [[string, string]];
  return { status: "valid", entry, key: entryKey, corrected: true };
}

/** A Name answer that isn't on the names list: any name-like answer, never corrected. */
function checkUnlistedName(text: string, key: string, lists: PreparedWordLists): AnswerCheck {
  if (isOtherListEntry(lists, key)) return invalid({ code: "not-a-name" });
  if (!hasNameCharacters(text) || !looksLikeName(key)) return invalid({ code: "not-name-like" });
  const entry = text
    .replace(/\p{Cf}/gu, "")
    .trim()
    .replace(/\s+/g, " ");
  return { status: "valid", entry, key, corrected: false };
}
