import { describe, expect, it } from "vitest";
import { palettes, seatColor } from "./tokens";

describe("colour tokens match docs/DESIGN.md", () => {
  it("light", () => {
    expect(palettes.light).toMatchObject({
      bg: "#F6F6F3",
      card: "#FFFFFF",
      text: "#16181B",
      muted: "#5C636B",
      line: "#DEDED8",
      accent: "#2F55D4",
      onAccent: "#FFFFFF",
      soft: "#E8EDFB",
      softText: "#2340A8",
      segment: "#EBEBE6",
      chartBar: "#A3B4EB",
    });
    expect(palettes.light.status).toEqual({
      scored: { text: "#17703F", bg: "#E2F2E8" },
      duplicate: { text: "#9A4A00", bg: "#FCEBD9" },
      invalid: { text: "#B42929", bg: "#FBE4E4" },
      blank: { text: "#5C636B", bg: "#EEEEEA" },
    });
  });

  it("dark", () => {
    expect(palettes.dark).toMatchObject({
      bg: "#101214",
      card: "#1A1D20",
      text: "#ECEDEE",
      muted: "#9CA2A9",
      line: "#2E3237",
      accent: "#8EA6FF",
      onAccent: "#0C1330",
      soft: "#1F2740",
      softText: "#B9C8FF",
      segment: "#1C1F22",
      chartBar: "#4C63B8",
    });
    expect(palettes.dark.status).toEqual({
      scored: { text: "#6AD39B", bg: "#16291E" },
      duplicate: { text: "#F2A957", bg: "#2E2215" },
      invalid: { text: "#F48888", bg: "#321A1A" },
      blank: { text: "#9CA2A9", bg: "#24272B" },
    });
  });

  it("player colours by seat number, wrapping after 8", () => {
    expect(seatColor("light", "s1")).toBe("#2F55D4");
    expect(seatColor("dark", "s4")).toBe("#F9A8D4");
    expect(seatColor("light", "s8")).toBe("#475569");
    expect(seatColor("light", "s9")).toBe("#2F55D4");
    expect(seatColor("dark", "s10")).toBe("#5EEAD4");
  });
});
