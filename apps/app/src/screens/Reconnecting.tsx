import { useRouter } from "expo-router";
import { RotateCw } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { useTheme } from "../theme/theme";
import { Button } from "../ui/controls";
import { Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useFlash } from "../ui/useFlash";
import { useLayout } from "../ui/useLayout";
import { WideScreen, wideType } from "../ui/wide";

/** Shown while the connection is down; the app rejoins on its own when it comes back. */
export function Reconnecting({ state }: { state: RoomState | null }) {
  const { colors } = useTheme();
  const layout = useLayout();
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

  // "Try again" answers at once, even though reconnecting takes a moment.
  const [trying, flashTrying] = useFlash(3000);
  const retry = () => {
    flashTrying();
    connection.retry();
  };
  const tryLabel = trying ? "Trying…" : "Try again";

  const leave = async () => {
    await connection.leave();
    router.replace("/");
  };

  const body = snapshot
    ? `You dropped out of room ${snapshot.code}. Your seat is saved, so you'll be back in the game as soon as you're online.`
    : "Your seat is saved, so you'll be back in the game as soon as you're online.";
  const icon = (
    <View style={[styles.icon, { backgroundColor: colors.soft }]}>
      <RotateCw size={28} color={colors.softText} />
    </View>
  );
  const details = playing ? (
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
  ) : null;
  const missNote =
    phase !== "lobby" ? (
      <Txt variant="label" color="muted" center style={styles.caption}>
        Rounds you miss score 0.
      </Txt>
    ) : null;

  if (layout === "wide") {
    return (
      <WideScreen context={snapshot ? `Room ${snapshot.code}` : undefined} center>
        <View style={styles.wideColumn}>
          {icon}
          <Txt accessibilityRole="header" center style={[wideType.pageTitle, styles.title]}>
            Reconnecting…
          </Txt>
          <Txt
            color="muted"
            center
            style={[wideType.lead, styles.body]}
            accessibilityLiveRegion="polite"
          >
            {body}
          </Txt>
          {details}
          {missNote}
          <View style={styles.wideButtons}>
            <Button label={tryLabel} onPress={retry} disabled={trying} />
            <Button kind="secondary" label="Leave game" onPress={leave} />
          </View>
        </View>
      </WideScreen>
    );
  }

  return (
    <Screen
      center
      footer={
        <>
          <Button label={tryLabel} onPress={retry} disabled={trying} />
          <Button kind="text" label="Leave game" onPress={leave} />
        </>
      }
    >
      {icon}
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
        {body}
      </Txt>
      {details}
      {missNote}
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
  wideColumn: { width: "100%", maxWidth: 460, alignSelf: "center" },
  wideButtons: { flexDirection: "row", justifyContent: "center", gap: 12, marginTop: 28 },
});
