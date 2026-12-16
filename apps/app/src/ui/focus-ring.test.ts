import { describe, expect, it } from "vitest";
import { focusRingCss } from "./focus-ring";

describe("focusRingCss (docs/DESIGN.md: visible focus ring in the accent colour)", () => {
  it("draws a 2 px accent ring on keyboard focus, over React Native Web's outline: none", () => {
    const css = focusRingCss("#2F55D4");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid #2F55D4 !important");
    expect(css).toContain("outline-offset: 2px !important");
  });
});
