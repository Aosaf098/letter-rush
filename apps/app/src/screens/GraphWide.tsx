import { ChevronLeft } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { RoundBars, RunningTotal } from "../ui/charts";
import { TextLink } from "../ui/controls";
import { Card } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { Column, Columns, WideScreen, wideType } from "../ui/wide";
import type { GraphModel } from "./Graph";

/** Your game graph, wide layout (docs/design/laptop/07-game-graph.png): two chart cards. */
export function GraphWide({ graph, place, of, back }: GraphModel) {
  const { colors } = useTheme();
  return (
    <WideScreen
      right={
        <TextLink
          label="Back to scoreboard"
          onPress={back}
          icon={<ChevronLeft size={16} color={colors.muted} />}
        />
      }
    >
      <View style={styles.head}>
        <Txt accessibilityRole="header" style={wideType.pageTitle}>
          Your game
        </Txt>
        <View style={styles.stats}>
          <Stat value={String(graph.total)} label="total points" />
          <Stat value={place} label={of} />
          <Stat value={String(graph.perfect)} label="perfect rounds" />
        </View>
      </View>

      <Columns gap={24} style={styles.charts}>
        <Column basis={480}>
          <Card style={styles.card}>
            <View style={styles.chartHead}>
              <Txt variant="section">Points each round</Txt>
              <Txt variant="caption" color="muted">
                out of 40
              </Txt>
            </View>
            <RoundBars points={graph.points} plotHeight={200} />
          </Card>
        </Column>
        <Column basis={480}>
          <Card style={styles.card}>
            <View style={styles.chartHead}>
              <Txt variant="section">Running total</Txt>
              <Txt variant="caption" color="muted">
                after each round
              </Txt>
            </View>
            <RunningTotal running={graph.running} height={240} />
          </Card>
        </Column>
      </Columns>

      {graph.missedNotes.length > 0 ? (
        <View style={styles.notes}>
          {graph.missedNotes.map((note) => (
            <Txt key={note} variant="small" color="muted">
              {note}
            </Txt>
          ))}
        </View>
      ) : null}
    </WideScreen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View>
      <Txt style={wideType.title} weight="bold" numbers>
        {value}
      </Txt>
      <Txt variant="label" color="muted">
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 24,
    marginTop: 8,
  },
  stats: { flexDirection: "row", gap: 40 },
  charts: { marginTop: 32 },
  card: { padding: 24 },
  chartHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 12,
  },
  notes: { marginTop: 16, gap: 4 },
});
