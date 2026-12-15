/** Letters a round can use: A to Z without Q, X and Z. */
export const ROUND_LETTERS: readonly string[] = "ABCDEFGHIJKLMNOPRSTUVWY".split("");

/** Picks a letter not used yet. `random` returns a number in [0, 1). */
export function pickLetter(used: readonly string[], random: () => number): string {
  const taken = new Set(used.map((letter) => letter.toUpperCase()));
  const unused = ROUND_LETTERS.filter((letter) => !taken.has(letter));
  if (unused.length === 0) throw new Error("No letters left to pick");
  const index = Math.min(Math.max(Math.floor(random() * unused.length), 0), unused.length - 1);
  return unused[index] as string;
}
