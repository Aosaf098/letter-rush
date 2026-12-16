import { describe, expect, it } from "vitest";
import { palettes } from "../theme/tokens";
import { chipLook, segmentLook } from "./selection";

describe("lobby highlights (docs/DESIGN.md Components)", () => {
  it("a selected chip is solid accent with onAccent text: white in light, dark text in dark", () => {
    expect(chipLook(palettes.light, true)).toEqual({
      backgroundColor: "#2F55D4",
      borderColor: "#2F55D4",
      borderWidth: 1.5,
      text: "#FFFFFF",
    });
    expect(chipLook(palettes.dark, true)).toEqual({
      backgroundColor: "#8EA6FF",
      borderColor: "#8EA6FF",
      borderWidth: 1.5,
      text: "#0C1330",
    });
  });
  it("an unselected chip is card with a 1 px line border and muted text", () => {
    expect(chipLook(palettes.light, false)).toEqual({
      backgroundColor: "#FFFFFF",
      borderColor: "#DEDED8",
      borderWidth: 1,
      text: "#5C636B",
    });
  });
  it("a selected segment is solid accent with onAccent text; others sit on the track", () => {
    expect(segmentLook(palettes.light, true)).toEqual({
      backgroundColor: "#2F55D4",
      text: "#FFFFFF",
    });
    expect(segmentLook(palettes.dark, true)).toEqual({
      backgroundColor: "#8EA6FF",
      text: "#0C1330",
    });
    expect(segmentLook(palettes.light, false)).toEqual({
      backgroundColor: "transparent",
      text: "#5C636B",
    });
  });
});
