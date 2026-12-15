import {
  CATEGORIES,
  CATEGORIES_PER_GAME,
  isWithinOneEdit,
  normaliseAnswer,
  prepareWordLists,
  ROUND_LETTERS,
  usableLetters,
  type Category,
} from "@letter-rush/game-core";
import type { ListEntry, WordLists } from "./helpers";

export type CheckOptions = {
  /** How many country entries there must be (docs/SPEC.md: 198). */
  countryCount?: number;
  /** Fewest usable letters any 4-category set may have (docs/SPEC.md: 20). */
  minUsableLetters?: number;
};

export type CheckReport = {
  /** Problems that must be fixed. Empty means the lists are good. */
  errors: string[];
  /** Per category, round letters with no answers. Allowed, but worth knowing. */
  gaps: Record<Category, string[]>;
  /** Per category, how many forms start with each round letter. */
  coverage: Record<Category, Record<string, number>>;
  /** Per category (never names), same-letter entries one typo apart, for human review. */
  nearPairs: Record<Category, [string, string][]>;
};

/** Letters (any script), joined by single spaces, hyphens, apostrophes or full stops. */
export const NAME_PATTERN = /^\p{L}(?:[\p{L}'’.]|[ -](?=\p{L}))*$/u;
const CODE_PATTERN = /^[A-Z]{2}(?:-[A-Z]{3})?$/;
const EMOJI_CATEGORIES: readonly Category[] = ["flower", "fruit", "animal"];

const nameOf = (entry: ListEntry) => (typeof entry === "string" ? entry : entry.name);
const formsOf = (entry: ListEntry) =>
  typeof entry === "string" ? [entry] : [entry.name, ...(entry.alternates ?? [])];

function isSingleEmoji(text: string): boolean {
  if (text.includes("‍")) return false; // zero-width joiner: a joined (ZWJ) emoji
  const graphemes = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text)];
  return graphemes.length === 1 && /\p{Extended_Pictographic}/u.test(text);
}

function combinations<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]];
  return items.flatMap((item, i) =>
    combinations(items.slice(i + 1), size - 1).map((rest) => [item, ...rest]),
  );
}

function checkEntries(category: Category, entries: readonly ListEntry[], errors: string[]) {
  for (const entry of entries) {
    for (const form of formsOf(entry)) {
      if (!NAME_PATTERN.test(form)) errors.push(`${category}: bad entry ${JSON.stringify(form)}`);
    }
    if (typeof entry === "string" || entry.emoji === undefined) continue;
    if (!EMOJI_CATEGORIES.includes(category)) {
      errors.push(`${category}: "${entry.name}" has an emoji, but ${category} entries can't`);
    } else if (!isSingleEmoji(entry.emoji)) {
      errors.push(`${category}: "${entry.name}" has a bad emoji ${JSON.stringify(entry.emoji)}`);
    }
  }
}

function checkCountries(entries: readonly ListEntry[], count: number, errors: string[]) {
  if (entries.length !== count) {
    errors.push(`country: ${entries.length} countries, expected ${count}`);
  }
  const seen = new Map<string, string>();
  for (const entry of entries) {
    const name = nameOf(entry);
    const code = typeof entry === "string" ? undefined : entry.code;
    if (code === undefined || !CODE_PATTERN.test(code)) {
      errors.push(`country: "${name}" has a missing or bad code ${JSON.stringify(code)}`);
    } else if (seen.has(code)) {
      errors.push(`country: "${name}" repeats the code ${code} of "${seen.get(code)}"`);
    } else {
      seen.set(code, name);
    }
    const flag = typeof entry === "string" ? undefined : entry.flag;
    if (flag !== undefined && !CODE_PATTERN.test(flag)) {
      errors.push(`country: "${name}" has a bad flag code ${JSON.stringify(flag)}`);
    }
  }
}

function nearPairsIn(entries: readonly ListEntry[]): [string, string][] {
  const keyed = entries.map((e) => ({ name: nameOf(e), key: normaliseAnswer(nameOf(e)) }));
  const pairs: [string, string][] = [];
  for (let i = 0; i < keyed.length; i++) {
    for (let j = i + 1; j < keyed.length; j++) {
      const a = keyed[i]!;
      const b = keyed[j]!;
      // Only same-letter pairs matter: an answer must start with the round's letter.
      if (a.key[0] !== b.key[0] || a.key === b.key) continue;
      if (isWithinOneEdit(a.key, b.key)) pairs.push([a.name, b.name]);
    }
  }
  return pairs;
}

/** Checks the word lists for problems and reports coverage. Pure; never throws. */
export function checkWordLists(lists: WordLists, options: CheckOptions = {}): CheckReport {
  const { countryCount = 198, minUsableLetters = 20 } = options;
  const errors: string[] = [];
  const gaps = {} as CheckReport["gaps"];
  const coverage = {} as CheckReport["coverage"];
  const nearPairs = {} as CheckReport["nearPairs"];

  for (const category of CATEGORIES) {
    const { entries } = lists[category];
    checkEntries(category, entries, errors);
    const counts: Record<string, number> = Object.fromEntries(ROUND_LETTERS.map((l) => [l, 0]));
    for (const form of entries.flatMap(formsOf)) {
      const letter = normaliseAnswer(form).charAt(0).toUpperCase();
      if (letter in counts) counts[letter]! += 1;
    }
    coverage[category] = counts;
    gaps[category] = ROUND_LETTERS.filter((l) => counts[l] === 0);
    nearPairs[category] = category === "name" ? [] : nearPairsIn(entries);
  }
  checkCountries(lists.country.entries, countryCount, errors);

  try {
    const prepared = prepareWordLists(lists);
    for (const set of combinations(CATEGORIES, CATEGORIES_PER_GAME)) {
      const usable = usableLetters(prepared, set).length;
      if (usable < minUsableLetters) {
        errors.push(`${set.join(", ")}: ${usable} usable letters, need ${minUsableLetters}`);
      }
    }
  } catch (error) {
    errors.push((error as Error).message);
  }
  return { errors, gaps, coverage, nearPairs };
}
