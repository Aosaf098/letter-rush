/** Geometry for the two game-graph charts. Pure, so it can be tested. */

export const MAX_ROUND_POINTS = 40;

export type Bar = { x: number; y: number; width: number; height: number; value: number };

/** Bars on a fixed 0–40 scale (a perfect round fills the height), with gridlines at 20 and 40. */
export function barLayout(
  values: readonly number[],
  box: { width: number; height: number; gap: number },
): { bars: Bar[]; gridlines: { value: number; y: number }[] } {
  const n = Math.max(values.length, 1);
  const width = (box.width - box.gap * (n - 1)) / n;
  const yOf = (v: number) => box.height * (1 - Math.min(v, MAX_ROUND_POINTS) / MAX_ROUND_POINTS);
  return {
    bars: values.map((value, i) => ({
      x: i * (width + box.gap),
      y: yOf(value),
      width,
      height: box.height - yOf(value),
      value,
    })),
    gridlines: [20, 40].map((value) => ({ value, y: yOf(value) })),
  };
}

/** Points for the running-total line: spread across the width, scaled to the highest total. */
export function lineLayout(
  values: readonly number[],
  box: { width: number; height: number; inset: number },
): { x: number; y: number; value: number }[] {
  const max = Math.max(...values, 0) || 1;
  const usableW = box.width - 2 * box.inset;
  const usableH = box.height - 2 * box.inset;
  return values.map((value, i) => ({
    x: values.length === 1 ? box.width / 2 : box.inset + (usableW * i) / (values.length - 1),
    y: box.inset + usableH * (1 - value / max),
    value,
  }));
}
