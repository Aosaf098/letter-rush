/** docs/DESIGN.md: the website uses the wide layout at 900 px and wider. */
export const WIDE_MIN_WIDTH = 900;

export type Layout = "phone" | "wide";

/** Wide only on the website; the phone app always uses the phone layout. */
export function layoutFor(platform: string, width: number): Layout {
  return platform === "web" && width >= WIDE_MIN_WIDTH ? "wide" : "phone";
}
