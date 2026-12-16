import { WIDE_MIN_WIDTH } from "./layout";

/**
 * docs/DESIGN.md "Keyboard": every button, link and field shows a visible focus ring in
 * the accent colour. On the web one stylesheet covers every control (React Native Web
 * sets `outline: none` inline, hence !important). :focus-visible keeps mouse clicks
 * and taps ring-free.
 */
export function focusRingCss(accent: string): string {
  const ring = `outline: 2px solid ${accent} !important; outline-offset: 2px !important;`;
  return [
    `:focus-visible:not(input):not(textarea) { ${ring} }`,
    // Text boxes match :focus-visible on every tap, so their ring is for the wide
    // (keyboard) layout only; the phone layout stays as designed.
    `@media (min-width: ${WIDE_MIN_WIDTH}px) { input:focus-visible, textarea:focus-visible { ${ring} } }`,
  ].join(" ");
}

/** Web: puts the focus-ring stylesheet in the page (or updates its colour). */
export function applyFocusRing(accent: string): void {
  if (typeof document === "undefined") return;
  let style = document.getElementById("focus-ring");
  if (!style) {
    style = document.createElement("style");
    style.id = "focus-ring";
    document.head.appendChild(style);
  }
  style.textContent = focusRingCss(accent);
}
