import { describe, expect, it } from "vitest";
import { layoutFor, roundWideColumns, WIDE_MIN_WIDTH } from "./layout";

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

describe("roundWideColumns (wide round: Scores so far beside or under the answers)", () => {
  it("three columns once letter, answers and scores fit side by side", () => {
    expect(roundWideColumns(1180)).toBe(3);
    expect(roundWideColumns(1440)).toBe(3);
  });
  it("two columns (scores under the answer card) from 900 to 1179 px", () => {
    expect(roundWideColumns(900)).toBe(2);
    expect(roundWideColumns(1179)).toBe(2);
  });
});
