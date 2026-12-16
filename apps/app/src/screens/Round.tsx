import { Timer } from "lucide-react-native";
import { StyleSheet, TextInput, View } from "react-native";
import { formatClock } from "../logic/clock";
import type { RoomState } from "../state/room-state";
import { useTheme } from "../theme/theme";
import { fonts } from "../theme/tokens";
import { Button } from "../ui/controls";
import { Banner, Card, Row, Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { canPressDone, submitBehaviorFor } from "./round-model";
import { RoundWide } from "./RoundWide";
import { useRound, type RoundModel } from "./useRound";

export function Round({ state }: { state: RoomState }) {
  const model = useRound(state);
  return useLayout() === "wide" ? <RoundWide {...model} /> : <RoundPhone {...model} />;
}

function RoundPhone({
  current,
  settings,
  rows,
  answers,
  type,
  done,
  enter,
  inputRef,
  left,
  locked,
  sending,
  error,
  banner,
  doneLabel,
  doneHint,
  progress,
}: RoundModel) {
  const { colors, scheme } = useTheme();
  return (
    <Screen
      footer={
        <>
          {error ? (
            <Txt variant="label" color={colors.status.invalid.text} center>
              {error}
            </Txt>
          ) : doneHint ? (
            <Txt variant="label" color="muted" center>
              {doneHint}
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
              width: `${progress * 100}%`,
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
        {rows.map(({ category, label }, i) => (
          <Row key={category} first={i === 0} style={styles.answerRow}>
            <Txt variant="small" color="muted" style={styles.answerLabel}>
              {label}
            </Txt>
            <TextInput
              value={answers[category] ?? ""}
              ref={inputRef(i)}
              onChangeText={(text) => type(category, text)}
              onSubmitEditing={() => enter(i)}
              returnKeyType={i === rows.length - 1 ? "done" : "next"}
              submitBehavior={submitBehaviorFor(i, rows.length)}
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
  // Web: no browser outline in the phone layout (the caret shows the field); the wide
  // layout's keyboard ring (src/ui/focus-ring.ts) overrides this.
  webFocus: { outlineWidth: 0, borderRadius: 8, paddingHorizontal: 6 },
});
