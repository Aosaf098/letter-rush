/**
 * True when the Damerau-Levenshtein (optimal string alignment) distance
 * between `a` and `b` is 0 or 1. Single linear pass, no distance matrix.
 */
export function isWithinOneEdit(a: string, b: string): boolean {
  const diff = a.length - b.length;
  if (diff > 1 || diff < -1) return false;

  // Make `a` the longer (or equal) string.
  if (diff < 0) return isWithinOneEdit(b, a);

  let i = 0;
  while (i < b.length && a[i] === b[i]) i++;
  if (i === b.length) return true; // identical, or `a` has one extra at the end

  if (diff === 1) {
    // One insertion in `a`: the rest must match after skipping a[i].
    return a.slice(i + 1) === b.slice(i);
  }

  // Equal length: one substitution or one adjacent swap.
  if (a.slice(i + 1) === b.slice(i + 1)) return true;
  return (
    i + 1 < a.length && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
  );
}
