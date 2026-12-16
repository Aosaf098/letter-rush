import { Timer } from "lucide-react-native";
import { StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { formatClock } from "../logic/clock";
import { useTheme } from "../theme/theme";
import { fonts } from "../theme/tokens";
import { Avatar } from "../ui/badges";
import { Button } from "../ui/controls";
import { roundWideColumns } from "../ui/layout";
import { Banner, Card, Row } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { Column, Columns, WideScreen } from "../ui/wide";
import { canPressDone, submitBehaviorFor } from "./round-model";
import type { RoundModel } from "./useRound";

/**
 * Round, wide layout (docs/design/laptop/04-round.png): letter tile and countdown banner,
 * the chosen categories' answer boxes (72 px rows, 20 px text), and "Scores so far"
 * (beside the answers when there's room, under them from 900 to 1179 px).
 */
export function RoundWide({
  current,
  settings,
  rows,
  answers,
  type,
  done,
  enter,
  inputRef,
  onFocus,
  onBlur,
  enterHint,
  doneHint,
  left,
  locked,
  sending,
  error,
  banner,
  doneLabel,
  progress,
  scores,
  code,
}: RoundModel) {
  const { colors, scheme } = useTheme();
  const { width } = useWindowDimensions();
  const three = roundWideColumns(width) === 3;

  const scoresSoFar = (
    <>
      <Txt variant="label" color="muted" style={styles.scoresTitle}>
        Scores so far
      </Txt>
      <View style={[styles.scores, { borderTopColor: colors.line }]}>
        {scores.map((row) => (
          <View
            key={row.seatId}
            style={[
              styles.scoreRow,
              { borderBottomColor: colors.line },
              row.isYou ? { backgroundColor: colors.soft } : null,
            ]}
          >
            <Avatar name={row.nickname} size={28} />
            <Txt
              variant="small"
              weight={row.isYou ? "semibold" : "regular"}
              numberOfLines={1}
              style={styles.flex}
            >
              {row.isYou ? "You" : row.nickname}
            </Txt>
            <Txt variant="small" weight="semibold" numbers>
              {row.total}
            </Txt>
          </View>
        ))}
      </View>
    </>
  );

  return (
    <WideScreen
      context={`Room ${code}`}
      progress={progress}
      right={
        <>
          <Txt variant="bodyMedium" weight="semibold" accessibilityRole="header">
            Round {current.round}
            <Txt variant="bodyMedium" color="muted">{` of ${settings.rounds}`}</Txt>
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
        </>
      }
    >
      <Columns>
        <Column basis={240} grow={0} minWidth={240}>
          <Txt variant="label" color="muted">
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
              <Txt variant="small" color="softText" accessibilityLiveRegion="polite">
                <Txt variant="small" weight="semibold" color="softText">
                  {banner.who}
                </Txt>{" "}
                {banner.rest}
              </Txt>
            </Banner>
          ) : null}
        </Column>

        <Column basis={520} minWidth={420}>
          <Card>
            {rows.map(({ category, label }, i) => (
              <Row key={category} first={i === 0} style={styles.answerRow}>
                <Txt variant="small" color="muted" style={styles.answerLabel}>
                  {label}
                </Txt>
                <TextInput
                  ref={inputRef(i)}
                  value={answers[category] ?? ""}
                  onChangeText={(text) => type(category, text)}
                  onSubmitEditing={() => enter(i)}
                  onFocus={onFocus(i)}
                  onBlur={onBlur}
                  returnKeyType={i === rows.length - 1 ? "done" : "next"}
                  submitBehavior={submitBehaviorFor(i, rows.length)}
                  keyboardAppearance={scheme}
                  editable={!locked}
                  accessibilityLabel={label}
                  placeholder={locked ? "" : `${label} starting with ${current.letter}`}
                  placeholderTextColor={colors.muted}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={40}
                  style={[styles.input, { color: locked ? colors.muted : colors.text }]}
                />
              </Row>
            ))}
          </Card>
          <View style={styles.under}>
            <View style={styles.hints}>
              {!locked ? (
                <View style={styles.hint}>
                  <Txt variant="label" color="muted">
                    Press
                  </Txt>
                  <View
                    style={[styles.key, { backgroundColor: colors.card, borderColor: colors.line }]}
                  >
                    <Txt variant="caption" weight="semibold">
                      Enter
                    </Txt>
                  </View>
                  <Txt variant="label" color="muted">
                    {enterHint}
                  </Txt>
                </View>
              ) : null}
              {error ? (
                <Txt variant="label" color={colors.status.invalid.text}>
                  {error}
                </Txt>
              ) : doneHint ? (
                <Txt variant="label" color="muted">
                  {doneHint}
                </Txt>
              ) : null}
            </View>
            <View style={styles.done}>
              <Button
                label={doneLabel}
                onPress={done}
                disabled={locked || sending || !canPressDone(answers, settings.categories)}
              />
            </View>
          </View>
          {three ? null : <View style={styles.scoresUnder}>{scoresSoFar}</View>}
        </Column>

        {three ? (
          <Column basis={260} grow={0} minWidth={240}>
            {scoresSoFar}
          </Column>
        ) : null}
      </Columns>
    </WideScreen>
  );
}

const styles = StyleSheet.create({
  timer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    height: 38,
  },
  tile: {
    width: 240,
    height: 240,
    borderRadius: 40,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  letter: { fontFamily: fonts.bold, fontSize: 150, lineHeight: 170 },
  banner: { marginTop: 16 },
  answerRow: { minHeight: 72, paddingHorizontal: 20 },
  answerLabel: { width: 88 },
  input: {
    flex: 1,
    height: 48,
    fontFamily: fonts.medium,
    fontSize: 20,
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  under: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    gap: 16,
  },
  hints: { flex: 1, gap: 6 },
  hint: { flexDirection: "row", alignItems: "center", gap: 6 },
  key: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  done: { minWidth: 140 },
  scoresUnder: { marginTop: 40 },
  scoresTitle: { marginBottom: 10 },
  scores: { borderTopWidth: 1 },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 49,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  flex: { flex: 1 },
});
