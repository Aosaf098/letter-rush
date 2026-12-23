import { CATEGORIES } from "@letter-rush/game-core";
import { Copy, Share2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CATEGORY_LABEL } from "../logic/wording";
import type { RoomState } from "../state/room-state";
import { useTheme } from "../theme/theme";
import { Avatar } from "../ui/badges";
import { BackHeader } from "../ui/BackHeader";
import { SettingsButton } from "../ui/SettingsButton";
import { Button, Chip, Segmented } from "../ui/controls";
import { Banner, Card, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import {
  headerLine,
  ROUND_OPTIONS,
  seatSlots,
  SPELLING_OPTIONS,
  TIMER_OPTIONS,
  toggleCategory,
} from "./lobby-model";
import { LobbyWide } from "./LobbyWide";
import { SettingsNote } from "./SettingsNote";
import { useLobby, type LobbyModel } from "./useLobby";

export function Lobby({ state }: { state: RoomState }) {
  const model = useLobby(state);
  return useLayout() === "wide" ? <LobbyWide {...model} /> : <LobbyPhone {...model} />;
}

function LobbyPhone({
  code,
  players,
  settings,
  isHost,
  start,
  error,
  copied,
  change,
  copy,
  share,
  startGame,
  leave,
  openRules,
  settingsNote,
  unsavedNote,
}: LobbyModel) {
  const { colors } = useTheme();
  // 8 seats in one row at any phone width.
  const [seatsWidth, setSeatsWidth] = useState(0);
  const seatSize = seatsWidth > 0 ? Math.min(42, (seatsWidth - 7 * 4) / 8) : 42;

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
      {unsavedNote ? (
        <Banner style={styles.unsaved}>
          <Txt variant="small" color="softText">
            {unsavedNote}
          </Txt>
        </Banner>
      ) : null}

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
      <SettingsNote text={settingsNote} locked={!isHost} />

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
        <Button kind="text" label="Rules" onPress={openRules} />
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
  unsaved: { marginBottom: 16, alignSelf: "stretch" },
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
