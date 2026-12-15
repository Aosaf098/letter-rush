import { useRouter } from "expo-router";
import { ChartLine, Info, Trophy } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { errorText } from "../logic/errors";
import { tieBreakNote, winnerLine } from "../logic/standings";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { useTheme } from "../theme/theme";
import { Avatar } from "../ui/badges";
import { Button } from "../ui/controls";
import { Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { finalRows } from "./results-model";

export function Final({ state }: { state: RoomState }) {
  const { colors } = useTheme();
  const router = useRouter();
  const { connection } = useGame();
  const { snapshot } = state;
  const { players, you, code } = snapshot;
  const standings = snapshot.standings ?? [];
  const nameOf = (seatId: string) => players.find((p) => p.seatId === seatId)?.nickname ?? "Player";
  const winner = standings[0];
  const note = tieBreakNote(standings, nameOf);
  const [error, setError] = useState<string | null>(null);

  const playAgain = async () => {
    setError(null);
    const ack = await connection.playAgain();
    if (!ack.ok) setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
  };

  const home = async () => {
    await connection.leave();
    router.replace("/");
  };

  return (
    <Screen
      footer={
        <>
          {error ? (
            <Txt variant="label" color={colors.status.invalid.text} center>
              {error}
            </Txt>
          ) : null}
          <Button
            kind="secondary"
            label="See your game graph"
            icon={<ChartLine size={18} color={colors.accent} />}
            onPress={() => router.push(`/room/${code}/graph`)}
          />
          <Button label="Play again" onPress={playAgain} />
          <Button kind="text" label="Back to home" onPress={home} />
        </>
      }
    >
      <View style={[styles.trophy, { backgroundColor: colors.soft }]}>
        <Trophy size={30} color={colors.softText} />
      </View>
      <Txt variant="label" color="muted" center style={styles.over}>
        Game over
      </Txt>
      <Txt variant="headline" center accessibilityRole="header">
        {winnerLine(standings, nameOf)}
      </Txt>
      {winner ? (
        <Txt variant="small" color="muted" center style={styles.sub}>
          {winner.total} points after {snapshot.rounds.length} rounds
        </Txt>
      ) : null}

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

      <Txt variant="section" style={styles.section}>
        Final standings
      </Txt>
      <Card>
        {finalRows(standings, players, you).map((row, i) => (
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  trophy: {
    alignSelf: "center",
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  over: { marginTop: 14 },
  sub: { marginTop: 4 },
  note: { marginTop: 20, padding: 14, flexDirection: "row", gap: 10, alignItems: "flex-start" },
  flex: { flex: 1 },
  section: { marginTop: 24, marginBottom: 10 },
  place: { width: 18 },
});
