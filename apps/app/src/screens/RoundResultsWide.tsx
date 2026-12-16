import { ChevronRight } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { fonts } from "../theme/tokens";
import { StatusPill } from "../ui/badges";
import { Button } from "../ui/controls";
import { AnswerPicture } from "../ui/pictures";
import { Card, Row } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { Column, Columns, WideScreen, wideType } from "../ui/wide";
import type { RoundResultsModel } from "./useRoundResults";

/**
 * Round results, wide layout (docs/design/laptop/05-round-results.png): letter, your score
 * and clickable standings on the left; the selected player's answers on the right. The
 * host's "Start next round" / "Show final scores" (or everyone else's wait line) sits on
 * the right of the top bar, so it stays in view with 8 players.
 */
export function RoundResultsWide({
  code,
  rounds,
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
    <WideScreen
      context={`Room ${code} · Round ${results.round} of ${rounds}`}
      right={
        action.kind === "button" ? (
          <>
            {error ? (
              <Txt variant="label" color={colors.status.invalid.text}>
                {error}
              </Txt>
            ) : null}
            <Button label={action.label} onPress={next} disabled={sending} />
          </>
        ) : (
          <Txt variant="small" color="muted" accessibilityLiveRegion="polite">
            {action.text}
          </Txt>
        )
      }
    >
      <Columns>
        <Column basis={360} grow={0} minWidth={340}>
          <View style={styles.hero}>
            <Txt
              style={[styles.letter, { color: colors.accent }]}
              accessibilityLabel={`Letter ${results.letter}`}
            >
              {results.letter}
            </Txt>
            <View style={styles.flex}>
              <Txt accessibilityRole="header" style={wideType.title}>
                Round {results.round} results
              </Txt>
              <Txt variant="small" color="muted" numbers>
                {mine?.missed ? (
                  "You missed this round"
                ) : (
                  <>
                    You scored{" "}
                    <Txt variant="small" weight="bold" numbers>
                      {mine?.total ?? 0}
                    </Txt>
                  </>
                )}
                {" · "}
                <Txt variant="small" weight="bold" numbers>
                  {results.totals[you] ?? 0}
                </Txt>{" "}
                in total
              </Txt>
            </View>
          </View>

          <View style={styles.standingsHead}>
            <Txt variant="section" accessibilityRole="header">
              Standings
            </Txt>
            <Txt variant="caption" color="muted">
              Click a player to see their answers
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
                  <Row first={i === 0} style={styles.standingRow}>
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
        </Column>

        <Column basis={560} minWidth={420}>
          <Txt variant="section" accessibilityRole="header" style={styles.whose}>
            {whose}
          </Txt>
          <Card>
            {rows === null ? (
              <Row first>
                <Txt variant="small" color="muted" style={styles.missed}>
                  {selected === you ? "You were" : `${nameOf(selected)} was`} disconnected this
                  round, so it scored 0.
                </Txt>
              </Row>
            ) : (
              rows.map((row, i) => (
                <Row key={row.category} first={i === 0} style={styles.answerRow}>
                  <View style={styles.picture}>
                    <AnswerPicture category={row.category} entry={row.entry} seatId={selected} />
                  </View>
                  <Txt variant="small" color="muted" style={styles.category}>
                    {row.label}
                  </Txt>
                  <Txt style={[wideType.answer, styles.flex]} numberOfLines={2}>
                    {row.text || "No answer"}
                    {row.note ? (
                      <Txt variant="label" color="muted">
                        {"  "}
                        {row.note}
                      </Txt>
                    ) : null}
                  </Txt>
                  <StatusPill kind={row.status} label={row.pill} />
                </Row>
              ))
            )}
          </Card>
        </Column>
      </Columns>
    </WideScreen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: 18 },
  letter: { fontFamily: fonts.bold, fontSize: 88, lineHeight: 96 },
  flex: { flex: 1 },
  standingsHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 12,
    marginTop: 32,
    marginBottom: 10,
  },
  standingRow: { minHeight: 52, paddingHorizontal: 18 },
  place: { width: 18 },
  total: { width: 44, textAlign: "right" },
  whose: { marginTop: 6, marginBottom: 10 },
  answerRow: { minHeight: 72, paddingHorizontal: 20 },
  picture: { width: 28, alignItems: "center" },
  category: { width: 84 },
  missed: { paddingVertical: 18 },
});
