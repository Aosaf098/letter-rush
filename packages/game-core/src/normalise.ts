/** Hyphen, en dash, em dash and their look-alikes: all count as a hyphen (SPEC "How answers are compared"). */
export const DASH_CHARACTERS = "-‐‑‒–—−";
const DASHES = new RegExp(`[${DASH_CHARACTERS}]`, "g");
const DROPPED = /['’‘`.]/g;

// Letters that NFD does not split into a base letter plus an accent, but that
// players read as accented forms of plain letters (SPEC: "How answers are compared").
const FOLDED: Readonly<Record<string, string>> = {
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  þ: "th",
  ı: "i",
  ħ: "h",
};
const FOLDABLE = /[øłđðßæœþıħ]/g;

/**
 * The comparison key for an answer: invisible characters and accents stripped,
 * lower-cased, letters like ø, ß and æ folded to plain letters (o, ss, ae), dashes
 * turned into spaces, apostrophes and full stops removed, whitespace collapsed,
 * and a leading "the" dropped when something follows it.
 */
export function normaliseAnswer(text: string): string {
  const key = text
    .replace(/\p{Cf}/gu, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(FOLDABLE, (letter) => FOLDED[letter] ?? letter)
    .replace(DASHES, " ")
    .replace(DROPPED, "")
    .trim()
    .replace(/\s+/g, " ");
  return key.startsWith("the ") ? key.slice(4) : key;
}

/** Lenient mode: runs of the same letter collapse to one ("nicaraguaaaa" → "nicaragua"). */
export function collapseRepeats(key: string): string {
  return key.replace(/(.)\1+/gu, "$1");
}
