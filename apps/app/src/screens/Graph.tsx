import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { gameGraph } from "../logic/graph";
import { ordinal } from "../logic/standings";
import { useGame } from "../state/game-context";
import { useTheme } from "../theme/theme";
import { BackHeader } from "../ui/BackHeader";
import { RoundBars, RunningTotal } from "../ui/charts";
import { Button } from "../ui/controls";
import { Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { GraphWide } from "./GraphWide";

/** Your game graph: built from the round results the server already sent (works for guests). */
export function Graph() {
  const { colors } = useTheme();
  const layout = useLayout();
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { state, status } = useGame();
  if (!state) {
    if (status === "connecting") return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
    return <Redirect href="/" />;
  }
  // The graph is for a finished game (Play again empties the rounds).
  if (state.snapshot.phase !== "finished") return <Redirect href={`/room/${code}`} />;
  const { snapshot } = state;
  const graph = gameGraph(snapshot.rounds, snapshot.you);
  const mine = snapshot.standings?.find((s) => s.seatId === snapshot.you);
  const back = () => (router.canGoBack() ? router.back() : router.replace(`/room/${code}`));
  const model = {
    graph,
    place: mine ? ordinal(mine.place) : "–",
    of: `of ${snapshot.standings?.length ?? snapshot.players.length} players`,
    back,
  };
  return layout === "wide" ? <GraphWide {...model} /> : <GraphPhone {...model} />;
}

export type GraphModel = {
  graph: ReturnType<typeof gameGraph>;
  /** "2nd", or "–" without standings. */
  place: string;
  /** "of 5 players". */
  of: string;
  back: () => void;
};

function GraphPhone({ graph, place, of, back }: GraphModel) {
  const { colors } = useTheme();
  return (
    <Screen footer={<Button kind="secondary" label="Back to scoreboard" onPress={back} />}>
      <BackHeader title="Your game" onBack={back} />

      <View style={[styles.stats, { borderColor: colors.line }]}>
        <Stat value={String(graph.total)} label="total points" />
        <Stat value={place} label={of} divider />
        <Stat value={String(graph.perfect)} label="perfect rounds" divider />
      </View>

      <View style={styles.chartHead}>
        <Txt variant="section">Points each round</Txt>
        <Txt variant="caption" color="muted">
          out of 40
        </Txt>
      </View>
      <RoundBars points={graph.points} />

      <View style={styles.chartHead}>
        <Txt variant="section">Running total</Txt>
        <Txt variant="caption" color="muted">
          after each round
        </Txt>
      </View>
      <RunningTotal running={graph.running} />

      {graph.missedNotes.length > 0 ? (
        <View style={[styles.notes, { borderTopColor: colors.line }]}>
          {graph.missedNotes.map((note) => (
            <Txt key={note} variant="label" color="muted">
              {note}
            </Txt>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function Stat({ value, label, divider }: { value: string; label: string; divider?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.stat, divider ? { borderLeftWidth: 1, borderLeftColor: colors.line } : null]}
    >
      <Txt variant="title" weight="bold" numbers>
        {value}
      </Txt>
      <Txt variant="caption" color="muted">
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", borderTopWidth: 1, borderBottomWidth: 1, marginTop: 16 },
  stat: { flex: 1, paddingVertical: 12, paddingLeft: 12, gap: 2 },
  chartHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 24,
    marginBottom: 6,
  },
  notes: { borderTopWidth: 1, marginTop: 12, paddingTop: 12, gap: 4 },
});
