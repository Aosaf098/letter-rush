const DASHES = /[-‐‑‒–—−]/g;
const DROPPED = /['’‘`.]/g;

/**
 * The comparison key for an answer: accents stripped, lower-cased, dashes turned
 * into spaces, apostrophes and full stops removed, whitespace collapsed, and a
 * leading "the" dropped when something follows it.
 */
export function normaliseAnswer(text: string): string {
  const key = text
    .replace(/\p{Cf}/gu, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(DASHES, " ")
    .replace(DROPPED, "")
    .trim()
    .replace(/\s+/g, " ");
  return key.startsWith("the ") ? key.slice(4) : key;
}
