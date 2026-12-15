import { useRouter } from "expo-router";
import { RotateCw } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { useTheme } from "../theme/theme";
import { Button } from "../ui/controls";
import { Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";

/** Shown while the connection is down; the app rejoins on its own when it comes back. */
export function Reconnecting({ state }: { state: RoomState | null }) {
  const { colors } = useTheme();
  const router = useRouter();
  const { connection } = useGame();
  const snapshot = state?.snapshot;
  const phase = snapshot?.phase;
  const playing =
    phase === "lobby"
      ? "Lobby"
      : phase === "finished"
        ? "Final scores"
        : snapshot
          ? `Round ${snapshot.current?.round ?? snapshot.rounds.length} of ${snapshot.settings.rounds}`
          : null;
  const total = snapshot
    ? (snapshot.rounds[snapshot.rounds.length - 1]?.totals[snapshot.you] ?? 0)
    : 0;

  const leave = async () => {
    await connection.leave();
    router.replace("/");
  };

  return (
    <Screen
      center
      footer={
        <>
          <Button label="Try again" onPress={() => connection.retry()} />
          <Button kind="text" label="Leave game" onPress={leave} />
        </>
      }
    >
      <View style={[styles.icon, { backgroundColor: colors.soft }]}>
        <RotateCw size={28} color={colors.softText} />
      </View>
      <Txt variant="headline" center accessibilityRole="header" style={styles.title}>
        Reconnecting…
      </Txt>
      <Txt
        variant="small"
        color="muted"
        center
        style={styles.body}
        accessibilityLiveRegion="polite"
      >
        {snapshot
          ? `You dropped out of room ${snapshot.code}. Your seat is saved, so you'll be back in the game as soon as you're online.`
          : "Your seat is saved, so you'll be back in the game as soon as you're online."}
      </Txt>
      {playing ? (
        <Card style={styles.card}>
          <Row first>
            <Txt variant="small" color="muted" style={styles.flex}>
              Now playing
            </Txt>
            <Txt variant="small" weight="semibold">
              {playing}
            </Txt>
          </Row>
          {phase !== "lobby" ? (
            <Row>
              <Txt variant="small" color="muted" style={styles.flex}>
                Your total
              </Txt>
              <Txt variant="small" weight="semibold" numbers>
                {total} points
              </Txt>
            </Row>
          ) : null}
        </Card>
      ) : null}
      {phase !== "lobby" ? (
        <Txt variant="label" color="muted" center style={styles.caption}>
          Rounds you miss score 0.
        </Txt>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    alignSelf: "center",
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { marginTop: 20 },
  body: { marginTop: 8 },
  card: { marginTop: 24 },
  flex: { flex: 1 },
  caption: { marginTop: 12 },
});
