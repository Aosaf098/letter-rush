import { ChartLine, Info, Trophy } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { Avatar } from "../ui/badges";
import { Button, TextLink } from "../ui/controls";
import { Card, Row } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { Column, Columns, WideScreen, wideType } from "../ui/wide";
import type { FinalModel } from "./useFinal";

/**
 * Final scoreboard, wide layout (docs/design/laptop/06-final-scoreboard.png): winner,
 * tie-break note and buttons on the left, final standings on the right.
 */
export function FinalWide({
  code,
  title,
  winner,
  roundsPlayed,
  note,
  rows,
  nameOf,
  error,
  playAgain,
  home,
  openGraph,
}: FinalModel) {
  const { colors } = useTheme();
  return (
    <WideScreen
      context={`Room ${code} · Game over`}
      right={<TextLink label="Back to home" onPress={home} />}
    >
      <Columns>
        <Column basis={360} grow={0} minWidth={320}>
          <View style={[styles.trophy, { backgroundColor: colors.soft }]}>
            <Trophy size={30} color={colors.softText} />
          </View>
          <Txt accessibilityRole="header" style={[wideType.display, styles.title]}>
            {title}
          </Txt>
          {winner ? (
            <Txt color="muted" style={[wideType.lead, styles.sub]}>
              {winner.total} points after {roundsPlayed} rounds
            </Txt>
          ) : null}
          {note ? (
            <Card style={styles.note}>
              <Info size={18} color={colors.muted} />
              <Txt variant="small" style={styles.flex}>
                <Txt variant="small" weight="semibold">
                  Tie-break:
                </Txt>{" "}
                {note}
              </Txt>
            </Card>
          ) : null}
          <View style={styles.buttons}>
            <Button label="Play again" onPress={playAgain} />
            <Button
              kind="secondary"
              label="See your game graph"
              icon={<ChartLine size={18} color={colors.accent} />}
              onPress={openGraph}
            />
          </View>
          {error ? (
            <Txt variant="label" color={colors.status.invalid.text} style={styles.error}>
              {error}
            </Txt>
          ) : null}
        </Column>

        <Column basis={420} minWidth={400}>
          <Txt variant="section" accessibilityRole="header" style={styles.section}>
            Final standings
          </Txt>
          <Card>
            {rows.map((row, i) => (
              <Row
                key={row.seatId}
                first={i === 0}
                style={[styles.row, row.you ? { backgroundColor: colors.soft } : null]}
              >
                <Txt variant="small" color="muted" numbers style={styles.place}>
                  {row.place}
                </Txt>
                <Avatar name={nameOf(row.seatId)} size={36} onSoft={row.you} />
                <View style={styles.flex}>
                  <Txt
                    variant="bodyMedium"
                    weight={row.you ? "semibold" : "regular"}
                    numberOfLines={1}
                  >
                    {row.name}
                  </Txt>
                  {row.perfect ? (
                    <Txt variant="label" color="muted">
                      {row.perfect}
                    </Txt>
                  ) : null}
                </View>
                <Txt style={wideType.cardTitle} weight="bold" numbers>
                  {row.total}
                </Txt>
              </Row>
            ))}
          </Card>
        </Column>
      </Columns>
    </WideScreen>
  );
}

const styles = StyleSheet.create({
  trophy: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  title: { marginTop: 24 },
  sub: { marginTop: 6 },
  note: { marginTop: 24, padding: 16, flexDirection: "row", gap: 10, alignItems: "flex-start" },
  flex: { flex: 1 },
  buttons: { marginTop: 28, gap: 12, alignItems: "flex-start" },
  error: { marginTop: 10 },
  section: { marginTop: 16, marginBottom: 10 },
  row: { minHeight: 64, paddingHorizontal: 20 },
  place: { width: 18 },
});
