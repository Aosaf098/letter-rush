import { describe, expect, it } from "vitest";
import { barLayout, lineLayout } from "./chart-scale";

describe("chart geometry", () => {
  it("bars: 0 to 40 scale, gaps between bars, gridlines at 20 and 40", () => {
    const layout = barLayout([40, 20, 0], { width: 300, height: 100, gap: 6 });
    expect(layout.gridlines.map((g) => [g.value, g.y])).toEqual([
      [20, 50],
      [40, 0],
    ]);
    expect(layout.bars.map((b) => Math.round(b.height))).toEqual([100, 50, 0]);
    expect(layout.bars[0]!.y).toBe(0);
    expect(layout.bars[1]!.y).toBe(50);
    expect(layout.bars[0]!.width).toBeCloseTo((300 - 2 * 6) / 3);
    expect(layout.bars[1]!.x).toBeCloseTo(layout.bars[0]!.width + 6);
  });

  it("line: x spread over the width, y scaled to the highest total", () => {
    const pts = lineLayout([40, 60, 100], { width: 200, height: 80, inset: 10 });
    expect(pts.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual([
      [10, 46],
      [100, 34],
      [190, 10],
    ]);
  });

  it("line with one round or all zeros stays on the chart", () => {
    expect(lineLayout([0, 0], { width: 100, height: 50, inset: 5 }).every((p) => p.y === 45)).toBe(
      true,
    );
    expect(lineLayout([30], { width: 100, height: 50, inset: 5 })[0]!.x).toBe(50);
  });
});
