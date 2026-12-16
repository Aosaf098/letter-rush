/**
 * docs/DESIGN.md "Keyboard": every button, link and field shows a visible focus ring in
 * the accent colour. On the web one stylesheet covers every control (React Native Web
 * sets `outline: none` inline, hence !important). :focus-visible keeps mouse clicks
 * ring-free; text fields show it whenever they're focused.
 */
export function focusRingCss(accent: string): string {
  return `:focus-visible { outline: 2px solid ${accent} !important; outline-offset: 2px !important; }`;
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
