import type { Answers } from "@letter-rush/protocol";
import { Timer } from "lucide-react-native";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { formatClock, timeLeftMs } from "../logic/clock";
import { errorText } from "../logic/errors";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { useTheme } from "../theme/theme";
import { fonts } from "../theme/tokens";
import { Button } from "../ui/controls";
import { Banner, Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useNow } from "../ui/useNow";
import {
  bannerText,
  canPressDone,
  displayEnd,
  enterAction,
  focusOnStart,
  progress,
  rowsFor,
} from "./round-model";

export function Round({ state }: { state: RoomState }) {
  const { colors, scheme } = useTheme();
  const { connection } = useGame();
  const { snapshot, offset } = state;
  const current = snapshot.current!;
  const { settings, players, you } = snapshot;
  const nameOf = (seatId: string) =>
    players.find((p) => p.seatId === seatId)?.nickname ?? "Someone";
  const now = useNow();
  const end = displayEnd(current);
  const left = timeLeftMs(end, offset, now);
  const timeUp = left <= 0;
  const locked = current.youAreDone || timeUp;

  const [answers, setAnswers] = useState<Answers>(current.yourAnswers);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Time's up on the server clock: send what's waiting straight away.
  useEffect(() => {
    if (timeUp) connection.flush();
  }, [timeUp, connection]);

  const type = (category: keyof Answers, text: string) => {
    const next = { ...answers, [category]: text };
    setAnswers(next);
    connection.sendAnswers(current.round, next);
  };

  // Keyboard: the first box is focused when the round starts (this screen mounts once per
  // round); Enter moves to the next box and presses Done from the last one.
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);
  useEffect(() => {
    const first = focusOnStart(current, timeUp);
    if (first !== null) inputs.current[first]?.focus();
    // Only when the round starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const enter = (index: number) => {
    const action = enterAction(index, answers, settings.categories);
    if ("focus" in action) inputs.current[action.focus]?.focus();
    else if (!locked && !sending) void done();
  };

  const done = async () => {
    setSending(true);
    setError(null);
    const ack = await connection.done(current.round, answers);
    setSending(false);
    if (!ack.ok) setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
  };

  const banner = current.countdown ? bannerText(current.countdown, nameOf, you, left) : null;
  const doneLabel = current.youAreDone ? "Waiting for the others" : timeUp ? "Time's up" : "Done";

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
            label={doneLabel}
            onPress={done}
            disabled={locked || sending || !canPressDone(answers, settings.categories)}
          />
        </>
      }
    >
      <View style={styles.header}>
        <Txt variant="section" accessibilityRole="header">
          Round {current.round}
          <Txt variant="section" weight="regular" color="muted">
            {` of ${settings.rounds}`}
          </Txt>
        </Txt>
        <View style={[styles.timer, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Timer size={16} color={colors.text} />
          <Txt
            variant="bodyMedium"
            weight="semibold"
            numbers
            accessibilityLabel={`${formatClock(left)} left`}
          >
            {formatClock(left)}
          </Txt>
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: colors.line }]}>
        <View
          style={[
            styles.bar,
            {
              backgroundColor: colors.accent,
              width: `${progress(left, settings.timerSeconds) * 100}%`,
            },
          ]}
        />
      </View>

      <Txt variant="label" color="muted" center style={styles.yourLetter}>
        Your letter
      </Txt>
      <View style={[styles.tile, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Txt
          style={[styles.letter, { color: colors.accent }]}
          accessibilityLabel={`Letter ${current.letter}`}
        >
          {current.letter}
        </Txt>
      </View>

      {banner ? (
        <Banner style={styles.banner}>
          <View style={[styles.count, { borderColor: colors.softText }]}>
            <Txt variant="label" weight="semibold" color="softText" numbers>
              {Math.ceil(left / 1000)}
            </Txt>
          </View>
          <Txt
            variant="small"
            color="softText"
            style={styles.flex}
            accessibilityLiveRegion="polite"
          >
            <Txt variant="small" weight="semibold" color="softText">
              {banner.who}
            </Txt>{" "}
            {banner.rest}
          </Txt>
        </Banner>
      ) : null}

      <Card style={styles.answers}>
        {rowsFor(settings.categories).map(({ category, label }, i, rows) => (
          <Row key={category} first={i === 0} style={styles.answerRow}>
            <Txt variant="small" color="muted" style={styles.answerLabel}>
              {label}
            </Txt>
            <TextInput
              value={answers[category] ?? ""}
              ref={(el) => {
                inputs.current[i] = el;
              }}
              onChangeText={(text) => type(category, text)}
              onSubmitEditing={() => enter(i)}
              returnKeyType={i === rows.length - 1 ? "done" : "next"}
              submitBehavior="submit"
              keyboardAppearance={scheme}
              editable={!locked}
              accessibilityLabel={label}
              placeholder={locked ? "" : `${label} with ${current.letter}`}
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={40}
              style={[
                styles.input,
                styles.webFocus,
                { color: locked ? colors.muted : colors.text },
              ]}
            />
          </Row>
        ))}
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
  timer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 36,
  },
  track: { height: 6, borderRadius: 3, marginTop: 14, overflow: "hidden" },
  bar: { height: 6, borderRadius: 3 },
  yourLetter: { marginTop: 28 },
  tile: {
    alignSelf: "center",
    width: 104,
    height: 104,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  letter: { fontFamily: fonts.bold, fontSize: 64, lineHeight: 76 },
  banner: { marginTop: 24 },
  count: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: { flex: 1 },
  answers: { marginTop: 20 },
  answerRow: { minHeight: 56 },
  answerLabel: { width: 84 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 17, paddingVertical: 14 },
  // Web: room for the accent focus ring (src/ui/focus-ring.ts) inside the answer card.
  webFocus: { borderRadius: 8, paddingHorizontal: 6 },
});
