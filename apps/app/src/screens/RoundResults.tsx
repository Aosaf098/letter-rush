import { ChevronRight } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import type { RoomState } from "../state/room-state";
import { useTheme } from "../theme/theme";
import { StatusPill } from "../ui/badges";
import { AnswerPicture } from "../ui/pictures";
import { Button } from "../ui/controls";
import { Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { RoundResultsWide } from "./RoundResultsWide";
import { useRoundResults, type RoundResultsModel } from "./useRoundResults";

export function RoundResults({ state }: { state: RoomState }) {
  const model = useRoundResults(state);
  return useLayout() === "wide" ? (
    <RoundResultsWide {...model} />
  ) : (
    <RoundResultsPhone {...model} />
  );
}

function RoundResultsPhone({
  you,
  results,
  mine,
  rows,
  standings,
  whose,
  selected,
  setSelected,
  nameOf,
  action,
  next,
  sending,
  error,
}: RoundResultsModel) {
  const { colors } = useTheme();
  return (
    <Screen
      footer={
        action.kind === "button" ? (
          <>
            {error ? (
              <Txt variant="label" color={colors.status.invalid.text} center>
                {error}
              </Txt>
            ) : null}
            <Button label={action.label} onPress={next} disabled={sending} />
          </>
        ) : (
          <Txt variant="small" color="muted" center accessibilityLiveRegion="polite">
            {action.text}
          </Txt>
        )
      }
    >
      <View style={styles.header}>
        <Txt variant="title" accessibilityRole="header">
          Round {results.round} results
        </Txt>
        <View style={[styles.letterPill, { backgroundColor: colors.soft }]}>
          <Txt variant="label" weight="semibold" color="softText">
            Letter {results.letter}
          </Txt>
        </View>
      </View>

      <Card style={styles.scoreCard}>
        <View style={styles.flex}>
          <Txt variant="label" color="muted">
            You scored this round
          </Txt>
          <Txt variant="headline" numbers>
            {mine?.missed ? "Missed" : `${mine?.total ?? 0} points`}
          </Txt>
        </View>
        <View style={styles.right}>
          <Txt variant="label" color="muted">
            Total
          </Txt>
          <Txt variant="headline" numbers>
            {results.totals[you] ?? 0}
          </Txt>
        </View>
      </Card>

      <Txt variant="section" style={styles.section}>
        {whose}
      </Txt>
      <Card>
        {rows === null ? (
          <Row first>
            <Txt variant="small" color="muted" style={styles.missed}>
              {selected === you ? "You were" : `${nameOf(selected)} was`} disconnected this round,
              so it scored 0.
            </Txt>
          </Row>
        ) : (
          rows.map((row, i) => (
            <Row key={row.category} first={i === 0} style={styles.answerRow}>
              <AnswerPicture category={row.category} entry={row.entry} seatId={selected} />
              <View style={styles.flex}>
                <Txt variant="caption" color="muted">
                  {row.label}
                </Txt>
                <Txt variant="bodyMedium" weight="semibold" numberOfLines={2}>
                  {row.text || "No answer"}
                  {row.note ? (
                    <Txt variant="label" color="muted" weight="regular">
                      {"  "}
                      {row.note}
                    </Txt>
                  ) : null}
                </Txt>
              </View>
              <StatusPill kind={row.status} label={row.pill} />
            </Row>
          ))
        )}
      </Card>

      <View style={styles.standingsHead}>
        <Txt variant="section">Standings</Txt>
        <Txt variant="caption" color="muted">
          Tap a player to see their answers
        </Txt>
      </View>
      <Card>
        {standings.map((row, i) => {
          const isSelected = row.seatId === selected;
          return (
            <Pressable
              key={row.seatId}
              accessibilityRole="button"
              aria-selected={isSelected}
              accessibilityLabel={`${row.name}, ${row.round} this round, ${row.total} total`}
              onPress={() => setSelected(row.seatId)}
              style={isSelected ? { backgroundColor: colors.soft } : null}
            >
              <Row first={i === 0}>
                <Txt variant="small" color="muted" numbers style={styles.place}>
                  {row.place}
                </Txt>
                <Txt
                  variant="bodyMedium"
                  weight={row.you ? "semibold" : "regular"}
                  style={styles.flex}
                  numberOfLines={1}
                >
                  {row.name}
                </Txt>
                <Txt variant="small" color="muted" numbers>
                  {row.round}
                </Txt>
                <Txt variant="bodyMedium" weight="bold" numbers style={styles.total}>
                  {row.total}
                </Txt>
                <ChevronRight size={16} color={isSelected ? colors.accent : colors.muted} />
              </Row>
            </Pressable>
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  letterPill: { height: 30, borderRadius: 15, paddingHorizontal: 12, justifyContent: "center" },
  scoreCard: { marginTop: 20, padding: 16, flexDirection: "row", alignItems: "flex-end" },
  right: { alignItems: "flex-end" },
  flex: { flex: 1 },
  section: { marginTop: 24, marginBottom: 10 },
  answerRow: { paddingVertical: 10 },
  missed: { paddingVertical: 14 },
  standingsHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 24,
    marginBottom: 10,
  },
  place: { width: 18 },
  total: { width: 40, textAlign: "right" },
});
