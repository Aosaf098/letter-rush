import { CATEGORIES, type GameSettings } from "@letter-rush/game-core";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { Copy, Share2 } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Share, StyleSheet, View } from "react-native";
import { errorText } from "../logic/errors";
import { CATEGORY_LABEL } from "../logic/wording";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { useTheme } from "../theme/theme";
import { Avatar } from "../ui/badges";
import { BackHeader } from "../ui/BackHeader";
import { SettingsButton } from "../ui/SettingsButton";
import { Button, Chip, Segmented } from "../ui/controls";
import { Card, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useFlash } from "../ui/useFlash";
import {
  headerLine,
  mergePendingSettings,
  ROUND_OPTIONS,
  seatSlots,
  settleSettings,
  shownSettings,
  SPELLING_OPTIONS,
  startState,
  TIMER_OPTIONS,
  toggleCategory,
} from "./lobby-model";

export function Lobby({ state }: { state: RoomState }) {
  const { colors } = useTheme();
  const router = useRouter();
  const { connection } = useGame();
  const { snapshot } = state;
  const { players, you, code } = snapshot;
  const isHost = players.find((p) => p.isHost)?.seatId === you;
  // Taps that arrive before the server answers build on each other (pending settings).
  // The state drives the screen; the ref lets a second quick tap see the first.
  const [pending, setPending] = useState<GameSettings | null>(null);
  const pendingRef = useRef<GameSettings | null>(null);
  const settings = shownSettings(snapshot.settings, settleSettings(snapshot.settings, pending));
  // Once the server's settings match, the pending copy is done (so it can't hide a later change).
  useEffect(() => {
    if (settleSettings(snapshot.settings, pendingRef.current) !== null) return;
    pendingRef.current = null;
    setPending(null);
  }, [snapshot.settings]);
  const start = startState({ you, players, categories: settings.categories });
  const [error, setError] = useState<string | null>(null);
  const [copied, flashCopied] = useFlash(2000);
  // 8 seats in one row at any phone width.
  const [seatsWidth, setSeatsWidth] = useState(0);
  const seatSize = seatsWidth > 0 ? Math.min(42, (seatsWidth - 7 * 4) / 8) : 42;

  const change = async (next: Partial<GameSettings>) => {
    setError(null);
    const sent = mergePendingSettings(snapshot.settings, pendingRef.current, next);
    pendingRef.current = sent;
    setPending(sent);
    const ack = await connection.updateSettings(sent);
    if (!ack.ok) {
      // Snap back to the server's settings.
      if (pendingRef.current === sent) {
        pendingRef.current = null;
        setPending(null);
      }
      setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
    }
  };

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    flashCopied();
  };

  const share = async () => {
    const message = `Join my Letter Rush game. Room code: ${code}`;
    if (Platform.OS !== "web") {
      await Share.share({ message });
      return;
    }
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    if (nav?.share) {
      await nav.share({ text: message }).catch(() => {});
    } else {
      await Clipboard.setStringAsync(message);
      flashCopied();
    }
  };

  const startGame = async () => {
    setError(null);
    const ack = await connection.start();
    if (!ack.ok) setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
  };

  const leave = async () => {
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
          ) : !start.enabled ? (
            <Txt variant="label" color="muted" center>
              {start.reason}
            </Txt>
          ) : null}
          {isHost ? (
            <Button label="Start game" onPress={startGame} disabled={!start.enabled} />
          ) : null}
        </>
      }
    >
      <BackHeader title="Lobby" centered onBack={leave} right={<SettingsButton />} />

      <Card style={styles.codeCard}>
        <View style={styles.codeText}>
          <Txt variant="label" color="muted">
            Room code
          </Txt>
          <Txt
            variant="bigNumber"
            style={styles.code}
            accessibilityLabel={`Room code ${code.split("").join(" ")}`}
          >
            {code}
          </Txt>
          {copied ? (
            <Txt variant="caption" color="muted">
              Copied
            </Txt>
          ) : null}
        </View>
        <IconButton label="Copy room code" onPress={copy}>
          <Copy size={20} color={colors.text} />
        </IconButton>
        <IconButton label="Share room code" onPress={share}>
          <Share2 size={20} color={colors.text} />
        </IconButton>
      </Card>

      <View style={styles.sectionHead}>
        <Txt variant="section">Players</Txt>
        <Txt variant="label" color="muted" numberOfLines={1} style={styles.headerLine}>
          {headerLine(players)}
        </Txt>
      </View>
      <View style={styles.seats} onLayout={(e) => setSeatsWidth(e.nativeEvent.layout.width)}>
        {seatSlots(players).map((p, i) => (
          <View
            key={p?.seatId ?? `open-${i}`}
            style={[styles.seat, { width: seatSize }, p && !p.connected ? styles.away : null]}
          >
            <Avatar name={p?.nickname} host={p?.isHost} size={Math.min(40, seatSize)} />
            <Txt
              variant="caption"
              color={p ? "text" : "muted"}
              numberOfLines={1}
              style={[styles.seatName, { width: seatSize }]}
            >
              {p ? p.nickname : "Open"}
            </Txt>
          </View>
        ))}
      </View>

      <Txt variant="section" style={styles.settingsTitle}>
        Game settings
      </Txt>
      <Txt variant="label" color="muted">
        Only the host can change these.
      </Txt>

      <View style={styles.sectionHead}>
        <Txt variant="label" color="muted">
          Categories · pick 4
        </Txt>
        <Txt variant="label" color="accent" weight="semibold">
          {settings.categories.length} of 4
        </Txt>
      </View>
      <View style={styles.chips}>
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={CATEGORY_LABEL[c]}
            selected={settings.categories.includes(c)}
            disabled={!isHost}
            onPress={() => change({ categories: toggleCategory(settings.categories, c) })}
          />
        ))}
      </View>

      <Txt variant="label" color="muted" style={styles.label}>
        Rounds
      </Txt>
      <Segmented
        label="Rounds"
        options={ROUND_OPTIONS}
        value={settings.rounds}
        disabled={!isHost}
        onChange={(rounds) => change({ rounds })}
      />
      <Txt variant="label" color="muted" style={styles.label}>
        Round timer
      </Txt>
      <Segmented
        label="Round timer"
        options={TIMER_OPTIONS}
        value={settings.timerSeconds as (typeof TIMER_OPTIONS)[number]["value"]}
        disabled={!isHost}
        onChange={(timerSeconds) => change({ timerSeconds })}
      />
      <Txt variant="label" color="muted" style={styles.label}>
        Spelling
      </Txt>
      <Segmented
        label="Spelling"
        options={SPELLING_OPTIONS}
        value={settings.mode}
        disabled={!isHost}
        onChange={(mode) => change({ mode })}
      />
      <View style={styles.rules}>
        <Button kind="text" label="Rules" onPress={() => router.push("/rules")} />
      </View>
    </Screen>
  );
}

function IconButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.iconButton, { backgroundColor: colors.segment, borderColor: colors.line }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  codeCard: { marginTop: 16, padding: 16, flexDirection: "row", alignItems: "center", gap: 10 },
  codeText: { flex: 1 },
  code: { letterSpacing: 4, marginTop: 2 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 24,
    marginBottom: 10,
  },
  seats: { flexDirection: "row", justifyContent: "space-between" },
  seat: { alignItems: "center", gap: 4 },
  away: { opacity: 0.4 },
  seatName: { textAlign: "center" },
  headerLine: { flexShrink: 1, marginLeft: 12, textAlign: "right" },
  settingsTitle: { marginTop: 28 },
  rules: { marginTop: 12 },
  chips: { flexDirection: "row", gap: 6 },
  label: { marginTop: 18, marginBottom: 8 },
});
