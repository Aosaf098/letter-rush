import { describe, expect, it } from "vitest";
import { layoutFor, WIDE_MIN_WIDTH } from "./layout";

describe("layoutFor (docs/DESIGN.md: wide layout on the website at 900 px and up)", () => {
  it("the website switches to wide at 900 px", () => {
    expect(WIDE_MIN_WIDTH).toBe(900);
    expect(layoutFor("web", 899)).toBe("phone");
    expect(layoutFor("web", 900)).toBe("wide");
    expect(layoutFor("web", 1440)).toBe("wide");
  });
  it("the phone app always uses the phone layout, even on a wide tablet", () => {
    expect(layoutFor("ios", 1400)).toBe("phone");
    expect(layoutFor("android", 1400)).toBe("phone");
  });
});
