import type { Category } from "@letter-rush/game-core";

/** One word-list entry: a plain name, or a name with extras. */
export type ListEntry =
  | string
  | {
      name: string;
      /** Other accepted forms of the same answer ("Czech Republic"). */
      alternates?: readonly string[];
      /** Answer picture for flowers, fruits and animals (docs/DESIGN.md). */
      emoji?: string;
      /** Countries: ISO 3166 code ("NL", "GB-WLS"). */
      code?: string;
      /** Countries: flag code when it differs from `code` (Northern Ireland → "GB"). */
      flag?: string;
    };

export type CategoryList = { entries: readonly ListEntry[]; banned?: readonly string[] };

/** All five lists, in the shape game-core's prepareWordLists accepts. */
export type WordLists = Record<Category, CategoryList>;

/** Shown for a flower that has no emoji of its own. */
export const FLOWER_FALLBACK_EMOJI = "🌼";

export type ListHelpers = {
  /** The answer picture for an entry, or undefined when it has none. */
  emojiFor(category: Category, entryName: string): string | undefined;
  /** The flag-image code for a country entry, or undefined. */
  flagCode(entryName: string): string | undefined;
};

/** Builds lookups by exact entry name over the given lists. */
export function makeHelpers(lists: WordLists): ListHelpers {
  const emoji = new Map<string, string>();
  for (const category of ["flower", "fruit", "animal"] as const) {
    for (const entry of lists[category].entries) {
      if (typeof entry !== "string" && entry.emoji)
        emoji.set(`${category}:${entry.name}`, entry.emoji);
    }
  }
  const flags = new Map<string, string>();
  for (const entry of lists.country.entries) {
    if (typeof entry === "string") continue;
    const flag = entry.flag ?? entry.code;
    if (flag) flags.set(entry.name, flag);
  }
  const flowers = new Set(lists.flower.entries.map((e) => (typeof e === "string" ? e : e.name)));

  return {
    emojiFor(category, entryName) {
      const own = emoji.get(`${category}:${entryName}`);
      if (own) return own;
      if (category === "flower" && flowers.has(entryName)) return FLOWER_FALLBACK_EMOJI;
      return undefined;
    },
    flagCode: (entryName) => flags.get(entryName),
  };
}
