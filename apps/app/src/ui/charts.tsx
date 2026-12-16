import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Line, Path, Polyline, Text as SvgText } from "react-native-svg";
import type { RoundPoint } from "../logic/graph";
import { useTheme } from "../theme/theme";
import { fonts } from "../theme/tokens";
import { barLayout, lineLayout, MAX_ROUND_POINTS } from "./chart-scale";

const useWidth = () => {
  const [width, setWidth] = useState(0);
  return [width, (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)] as const;
};

/** Top-rounded bar (4 px data end) anchored on the baseline. */
function barPath(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

/** Points each round (0–40), letter under each bar; perfect rounds in full accent. */
export function RoundBars({
  points,
  plotHeight = 110,
}: {
  points: readonly RoundPoint[];
  /** Height of the bars' area (taller in the wide layout). */
  plotHeight?: number;
}) {
  const { colors } = useTheme();
  const [width, onLayout] = useWidth();
  const plotH = plotHeight;
  const top = 18;
  const bottom = 22;
  const { bars, gridlines } = barLayout(
    points.map((p) => p.points),
    { width: Math.max(width, 1), height: plotH, gap: points.length > 12 ? 4 : 8 },
  );
  const summary = points
    .map((p) => `Round ${p.round}, ${p.letter}: ${p.missed ? "missed, " : ""}${p.points} points`)
    .join(". ");
  return (
    <View
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Points each round. ${summary}.`}
    >
      {width > 0 ? (
        <Svg width={width} height={top + plotH + bottom}>
          {gridlines.map((g) => (
            <Line
              key={g.value}
              x1={0}
              x2={width}
              y1={top + g.y}
              y2={top + g.y}
              stroke={colors.line}
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          ))}
          <Line
            x1={0}
            x2={width}
            y1={top + plotH}
            y2={top + plotH}
            stroke={colors.line}
            strokeWidth={1}
          />
          {bars.map((b, i) => {
            const perfect = b.value === MAX_ROUND_POINTS;
            const h = Math.max(b.height, 2); // a 0 shows as a thin stub on the baseline
            return (
              <Path
                key={`bar-${i}`}
                d={barPath(b.x, top + plotH - h, b.width, h, 4)}
                fill={perfect ? colors.accent : colors.chartBar}
                fillOpacity={b.value === 0 ? 0.5 : 1}
              />
            );
          })}
          {bars.map((b, i) => (
            <SvgText
              key={`value-${i}`}
              x={b.x + b.width / 2}
              y={top + b.y - 5}
              fontSize={11}
              fontFamily={fonts.semibold}
              fill={b.value === MAX_ROUND_POINTS ? colors.status.scored.text : colors.muted}
              textAnchor="middle"
            >
              {String(b.value)}
            </SvgText>
          ))}
          {bars.map((b, i) => (
            <SvgText
              key={`letter-${i}`}
              x={b.x + b.width / 2}
              y={top + plotH + 16}
              fontSize={12}
              fontFamily={fonts.medium}
              fill={colors.muted}
              textAnchor="middle"
            >
              {points[i]!.letter}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

/** Running total after each round: a 2 px line with ringed markers; first and last values labelled. */
export function RunningTotal({
  running,
  height = 130,
}: {
  running: readonly number[];
  /** Chart height (taller in the wide layout). */
  height?: number;
}) {
  const { colors } = useTheme();
  const [width, onLayout] = useWidth();
  const pts = lineLayout(running, { width: Math.max(width, 1), height, inset: 18 });
  const first = pts[0];
  const last = pts[pts.length - 1];
  return (
    <View
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Running total after each round: ${running.join(", ")}.`}
    >
      {width > 0 && pts.length > 0 ? (
        <Svg width={width} height={height}>
          <Polyline
            points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={colors.accent}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {pts.map((p, i) => (
            <Circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={4}
              fill={colors.bg}
              stroke={colors.accent}
              strokeWidth={2}
            />
          ))}
          {first && pts.length > 1 ? (
            <SvgText
              x={first.x}
              y={first.y - 10}
              fontSize={11}
              fontFamily={fonts.semibold}
              fill={colors.muted}
              textAnchor="middle"
            >
              {String(first.value)}
            </SvgText>
          ) : null}
          {last ? (
            <SvgText
              x={Math.min(last.x, width - 4)}
              y={last.y + 18}
              fontSize={13}
              fontFamily={fonts.bold}
              fill={colors.text}
              textAnchor="end"
            >
              {String(last.value)}
            </SvgText>
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}
