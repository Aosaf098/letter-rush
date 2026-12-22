import { Info } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { gameGraph } from "../logic/graph";
import { ordinal, tieBreakNote, winnerLine } from "../logic/standings";
import { answerRows, finalRows } from "../screens/results-model";
import { useTheme } from "../theme/theme";
import { Avatar, StatusPill } from "../ui/badges";
import { RoundBars, RunningTotal } from "../ui/charts";
import { AnswerPicture } from "../ui/pictures";
import { Card, Row } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { Column, Columns } from "../ui/wide";
import { nameOfSeat, roundsAsResults, roundTitle, type SavedGame } from "./history-model";

/** Pieces of one saved game, shared by the phone and wide History layouts. */

export function GameStandings({ game }: { game: SavedGame }) {
  const { colors } = useTheme();
  const nameOf = nameOfSeat(game);
  const players = game.standings.map((s) => ({
    seatId: s.seatId,
    nickname: s.nickname,
    connected: true,
    isHost: false,
  }));
  const rows = finalRows(game.standings, players, game.my_seat_id);
  const note = tieBreakNote(game.standings, nameOf);
  return (
    <View style={styles.stack}>
      <Txt variant="section">{winnerLine(game.standings, nameOf)}</Txt>
      {note ? (
        <Card style={styles.note}>
          <Info size={18} color={colors.muted} />
          <Txt variant="label" style={styles.flex}>
            <Txt variant="label" weight="semibold">
              Tie-break:
            </Txt>{" "}
            {note}
          </Txt>
        </Card>
      ) : null}
      <Card>
        {rows.map((row, i) => (
          <Row
            key={row.seatId}
            first={i === 0}
            style={row.you ? { backgroundColor: colors.soft } : null}
          >
            <Txt variant="small" color="muted" numbers style={styles.place}>
              {row.place}
            </Txt>
            <Avatar name={nameOf(row.seatId)} size={32} />
            <View style={styles.flex}>
              <Txt variant="bodyMedium" weight={row.you ? "semibold" : "regular"} numberOfLines={1}>
                {row.name}
              </Txt>
              <Txt variant="caption" color="muted">
                {row.perfect}
              </Txt>
            </View>
            <Txt variant="section" weight="bold" numbers>
              {row.total}
            </Txt>
          </Row>
        ))}
      </Card>
    </View>
  );
}

/** One card per round with my answers, as on the round results screen. */
export function GameAnswers({ game, wide }: { game: SavedGame; wide?: boolean }) {
  const nameOf = nameOfSeat(game);
  const results = roundsAsResults(game);
  const cards = game.rounds.map((round, i) => {
    const rows = answerRows(results[i]!, game.my_seat_id, game.settings.categories, nameOf);
    return (
      <View key={round.round} style={styles.stack}>
        <Txt variant="bodyMedium" weight="semibold">
          {roundTitle(round)}
        </Txt>
        <Card>
          {rows === null ? (
            <Row first>
              <Txt variant="small" color="muted">
                You were disconnected this round, so it scored 0.
              </Txt>
            </Row>
          ) : (
            rows.map((row, r) => (
              <Row key={row.category} first={r === 0} style={styles.answerRow}>
                <AnswerPicture category={row.category} entry={row.entry} seatId={game.my_seat_id} />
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
      </View>
    );
  });
  if (!wide) return <View style={styles.rounds}>{cards}</View>;
  return (
    <Columns gap={24}>
      {cards.map((card, i) => (
        <Column key={i} basis={320}>
          {card}
        </Column>
      ))}
    </Columns>
  );
}

/** My game graph: total, place, perfect rounds, then the two charts. */
export function GameGraph({ game, wide }: { game: SavedGame; wide?: boolean }) {
  const { colors } = useTheme();
  const graph = gameGraph(roundsAsResults(game), game.my_seat_id);
  const stats = (
    <View style={[styles.stats, { borderColor: colors.line }]}>
      <Stat value={String(graph.total)} label="total points" />
      <Stat value={ordinal(game.my_place)} label={`of ${game.standings.length} players`} divider />
      <Stat value={String(graph.perfect)} label="perfect rounds" divider />
    </View>
  );
  const bars = (
    <>
      <ChartHead title="Points each round" caption="out of 40" />
      <RoundBars points={graph.points} {...(wide && { plotHeight: 150 })} />
    </>
  );
  const line = (
    <>
      <ChartHead title="Running total" caption="after each round" />
      <RunningTotal running={graph.running} {...(wide && { height: 170 })} />
    </>
  );
  if (!wide) {
    return (
      <View>
        {stats}
        {bars}
        {line}
      </View>
    );
  }
  return (
    <View style={styles.stack}>
      {stats}
      <Columns gap={24}>
        <Column basis={320}>
          <Card style={styles.chartCard}>{bars}</Card>
        </Column>
        <Column basis={320}>
          <Card style={styles.chartCard}>{line}</Card>
        </Column>
      </Columns>
    </View>
  );
}

function ChartHead({ title, caption }: { title: string; caption: string }) {
  return (
    <View style={styles.chartHead}>
      <Txt variant="section">{title}</Txt>
      <Txt variant="caption" color="muted">
        {caption}
      </Txt>
    </View>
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
  stack: { gap: 10 },
  rounds: { gap: 20 },
  flex: { flex: 1, minWidth: 0 },
  note: { flexDirection: "row", gap: 10, padding: 14, alignItems: "flex-start" },
  place: { width: 18 },
  answerRow: { alignItems: "center" },
  stats: { flexDirection: "row", borderTopWidth: 1, borderBottomWidth: 1 },
  stat: { flex: 1, paddingVertical: 12, paddingLeft: 12, gap: 2 },
  chartHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 20,
    marginBottom: 8,
  },
  chartCard: { paddingHorizontal: 20, paddingBottom: 16 },
});
