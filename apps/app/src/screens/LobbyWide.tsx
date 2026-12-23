import { CATEGORIES, CATEGORIES_PER_GAME } from "@letter-rush/game-core";
import type { PublicPlayer } from "@letter-rush/protocol";
import { Check, Copy, Share } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { CATEGORY_LABEL } from "../logic/wording";
import { useTheme } from "../theme/theme";
import { fonts } from "../theme/tokens";
import { Avatar } from "../ui/badges";
import { Button, Chip, Segmented, TextLink } from "../ui/controls";
import { SettingsButton } from "../ui/SettingsButton";
import { Banner, Card } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { Column, Columns, WideScreen, wideType } from "../ui/wide";
import {
  headerLine,
  ROUND_OPTIONS,
  seatSlots,
  SPELLING_OPTIONS,
  TIMER_OPTIONS,
  toggleCategory,
} from "./lobby-model";
import { SettingsNote } from "./SettingsNote";
import type { LobbyModel } from "./useLobby";

/**
 * Lobby, wide layout (docs/design/laptop/03-lobby.png): room code and 8 seats on the
 * left, the game settings card on the right. Chips use the solid accent highlight.
 */
export function LobbyWide({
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
  return (
    <WideScreen
      context="Lobby"
      right={
        <>
          {/* The guest's "whose turn" status lives in the top bar (as on Round results). */}
          {!isHost && !start.enabled ? (
            <Txt variant="small" color="muted" numberOfLines={1} accessibilityLiveRegion="polite">
              {start.reason}
            </Txt>
          ) : null}
          <TextLink label="Rules" onPress={openRules} />
          <SettingsButton />
          <TextLink label="Leave room" onPress={leave} />
        </>
      }
    >
      {unsavedNote ? (
        <Banner style={styles.unsaved}>
          <Txt variant="small" color="softText">
            {unsavedNote}
          </Txt>
        </Banner>
      ) : null}
      <Columns>
        <Column basis={520}>
          <Txt variant="label" color="muted">
            Room code
          </Txt>
          <View style={styles.codeRow}>
            <Txt
              style={styles.code}
              numbers
              accessibilityLabel={`Room code ${code.split("").join(" ")}`}
            >
              {code}
            </Txt>
            <View style={styles.codeButtons}>
              <Button
                kind="secondary"
                label={copied ? "Copied" : "Copy code"}
                onPress={copy}
                icon={
                  copied ? (
                    <Check size={16} color={colors.text} />
                  ) : (
                    <Copy size={16} color={colors.text} />
                  )
                }
              />
              <Button
                kind="secondary"
                label="Share invite"
                onPress={share}
                icon={<Share size={16} color={colors.text} />}
              />
            </View>
          </View>

          <View style={styles.playersHead}>
            <Txt accessibilityRole="header" variant="section">
              Players
            </Txt>
            <Txt variant="label" color="muted" numberOfLines={1} style={styles.headerLine}>
              {headerLine(players)}
            </Txt>
          </View>
          <View style={styles.seats}>
            {seatSlots(players).map((p, i) => (
              <Seat key={p?.seatId ?? `open-${i}`} player={p} />
            ))}
          </View>
        </Column>

        <Column basis={480}>
          <Card style={styles.settings}>
            <Txt accessibilityRole="header" style={wideType.cardTitle}>
              Game settings
            </Txt>
            <View style={styles.note}>
              <SettingsNote text={settingsNote} locked={!isHost} />
            </View>

            <View style={styles.labelRow}>
              <Txt variant="label" color="muted">
                Categories · pick {CATEGORIES_PER_GAME}
              </Txt>
              <Txt variant="label" color="accent" weight="semibold">
                {settings.categories.length} of {CATEGORIES_PER_GAME}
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

            <View style={styles.footer}>
              {error ? (
                <Txt variant="label" color={colors.status.invalid.text} center>
                  {error}
                </Txt>
              ) : isHost && !start.enabled ? (
                <Txt variant="label" color="muted" center>
                  {start.reason}
                </Txt>
              ) : null}
              {isHost ? (
                <Button label="Start game" onPress={startGame} disabled={!start.enabled} />
              ) : null}
            </View>
          </Card>
        </Column>
      </Columns>
    </WideScreen>
  );
}

/** A seat tile: avatar, nickname and a HOST tag; open seats are dashed. */
function Seat({ player }: { player: PublicPlayer | null }) {
  const { colors } = useTheme();
  if (!player) {
    return (
      <View style={[styles.seat, styles.openSeat, { borderColor: colors.line }]}>
        <Avatar size={30} />
        <Txt variant="small" color="muted">
          Open seat
        </Txt>
      </View>
    );
  }
  return (
    <View
      style={[
        styles.seat,
        { backgroundColor: colors.card, borderColor: colors.line },
        player.connected ? null : styles.away,
      ]}
      accessibilityLabel={`${player.nickname}${player.isHost ? ", host" : ""}${player.connected ? "" : ", away"}`}
    >
      <Avatar name={player.nickname} host={player.isHost} size={30} />
      <Txt variant="small" numberOfLines={1} style={styles.seatName}>
        {player.nickname}
      </Txt>
      {player.isHost ? (
        <Txt variant="caption" weight="bold" color="softText" style={styles.hostTag}>
          HOST
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  unsaved: { marginBottom: 16, alignSelf: "stretch" },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: 24,
    rowGap: 12,
    marginTop: 4,
  },
  code: { fontFamily: fonts.bold, fontSize: 56, lineHeight: 64, letterSpacing: 6 },
  codeButtons: { flexDirection: "row", gap: 8 },
  playersHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 40,
    marginBottom: 12,
  },
  headerLine: { flexShrink: 1, marginLeft: 12 },
  seats: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  seat: {
    flexBasis: "45%",
    flexGrow: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
  },
  openSeat: { borderStyle: "dashed" },
  away: { opacity: 0.45 },
  seatName: { flex: 1 },
  hostTag: { letterSpacing: 0.8 },
  settings: { padding: 28 },
  note: { marginTop: 4 },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 24,
    marginBottom: 8,
  },
  chips: { flexDirection: "row", gap: 8 },
  label: { marginTop: 20, marginBottom: 8 },
  footer: { marginTop: 28, gap: 10 },
});
