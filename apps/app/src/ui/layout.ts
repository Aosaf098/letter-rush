/** docs/DESIGN.md: the website uses the wide layout at 900 px and wider. */
export const WIDE_MIN_WIDTH = 900;

export type Layout = "phone" | "wide";

/** Wide only on the website; the phone app always uses the phone layout. */
export function layoutFor(platform: string, width: number): Layout {
  return platform === "web" && width >= WIDE_MIN_WIDTH ? "wide" : "phone";
}

/**
 * The wide round screen: letter, answers and "Scores so far" side by side once they fit
 * (240 + 520 + 260 px plus two 48 px gaps, inside 32 px side padding); below that,
 * Scores so far goes under the answer card.
 */
export function roundWideColumns(width: number): 2 | 3 {
  return width >= 1180 ? 3 : 2;
}
