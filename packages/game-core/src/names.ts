import { DASH_CHARACTERS } from "./normalise";

/** Letters, accents, spaces, hyphens (any dash) and apostrophes: the only characters a name answer may have. */
// The dashes go first so the leading "-" is a literal, not a range.
const NAME_CHARACTERS = new RegExp(String.raw`^[${DASH_CHARACTERS}\p{L}\p{M}\s'’‘]+$`, "u");
const VOWEL = /[aeiouy]/;
const SAME_LETTER_THREE_TIMES = /(\p{L})\1\1/u;
const FIVE_CONSONANTS = /[^aeiouy]{5}/;
const SHORT_UNIT_REPEATED = /^(\p{L}{1,2})\1{2,}$/u;

/** True when the raw answer uses only name characters (invisible characters ignored). */
export function hasNameCharacters(text: string): boolean {
  return NAME_CHARACTERS.test(text.replace(/\p{Cf}/gu, "").trim());
}

/**
 * The junk filter for Name answers that aren't on the names list (docs/SPEC.md "Name"),
 * run on the tidied key: at least 2 letters, a vowel (a, e, i, o, u, y), no letter 3 times
 * in a row, no more than 4 consonants in a row within a word, and not one or two letters
 * repeated 3 or more times.
 */
export function looksLikeName(key: string): boolean {
  const words = key.split(" ").filter((w) => w !== "");
  const letters = words.join("");
  if ([...letters].length < 2) return false;
  if (!VOWEL.test(letters)) return false;
  if (words.some((w) => SAME_LETTER_THREE_TIMES.test(w) || FIVE_CONSONANTS.test(w))) return false;
  return !SHORT_UNIT_REPEATED.test(letters);
}
