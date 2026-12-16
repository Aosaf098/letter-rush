import type { Palette } from "../theme/tokens";

/** Category chip colours (docs/DESIGN.md "Category chips"): solid accent when selected. */
export function chipLook(colors: Palette, selected: boolean) {
  return selected
    ? {
        backgroundColor: colors.accent,
        borderColor: colors.accent,
        borderWidth: 1.5,
        text: colors.onAccent,
      }
    : {
        backgroundColor: colors.card,
        borderColor: colors.line,
        borderWidth: 1,
        text: colors.muted,
      };
}

/** Segmented option colours (docs/DESIGN.md "Segmented control"): solid accent when selected. */
export function segmentLook(colors: Palette, selected: boolean) {
  return selected
    ? { backgroundColor: colors.accent, text: colors.onAccent }
    : { backgroundColor: "transparent", text: colors.muted };
}
