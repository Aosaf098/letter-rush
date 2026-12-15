import { normaliseAnswer } from "@letter-rush/game-core";
import { NAME_PATTERN } from "../src/check";

/** Only Latin letters (any accents) and the joiners NAME_PATTERN allows. */
const LATIN_ONLY = /^[\p{Script=Latin}\p{M}'’. -]+$/u;
/** Starts with a capital; no two capitals in a row ("FARIS", "JR"). */
const NAME_CASE = /^(?!.*\p{Lu}\p{Lu})\p{Lu}/u;
const MIN_LENGTH = 2;
const MAX_LENGTH = 20;

/**
 * Cleans raw first names into the names list: Latin script only, 2–20
 * characters, capitalised (no all-caps words), no excluded names, one spelling per comparison key (the one
 * with the highest weight; the first seen on a tie). Sorted A–Z by key.
 */
export function cleanNames(
  raw: readonly { name: string; weight: number }[],
  exclude: readonly string[],
): string[] {
  const excluded = new Set(exclude.map(normaliseAnswer));
  const best = new Map<string, { name: string; weight: number }>();
  for (const item of raw) {
    const name = item.name.normalize("NFC").trim().replace(/\s+/g, " ");
    if (name.length < MIN_LENGTH || name.length > MAX_LENGTH) continue;
    if (!LATIN_ONLY.test(name) || !NAME_PATTERN.test(name) || !NAME_CASE.test(name)) continue;
    const key = normaliseAnswer(name);
    if (key.length < MIN_LENGTH || excluded.has(key)) continue;
    const current = best.get(key);
    if (!current || item.weight > current.weight) best.set(key, { name, weight: item.weight });
  }
  return [...best.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, v]) => v.name);
}
