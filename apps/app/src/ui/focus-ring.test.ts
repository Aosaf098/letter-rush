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

describe("text boxes show the ring only for keyboard use on the wide layout", () => {
  it("buttons and links ring on :focus-visible; text boxes only at 900 px and up", () => {
    const css = focusRingCss("#2F55D4");
    expect(css).toContain(":focus-visible:not(input):not(textarea)");
    expect(css).toMatch(
      /@media \(min-width: 900px\) \{\s*input:focus-visible, textarea:focus-visible/,
    );
  });
});
