import { StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { AccountButton } from "../ui/AccountButton";
import { Button, Field, TextLink } from "../ui/controls";
import { ErrorLine } from "../ui/ErrorLine";
import { SettingsButton } from "../ui/SettingsButton";
import { Banner, Card } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { Column, Columns, WideScreen, wideType } from "../ui/wide";
import { KICK_TEXT, type HomeModel } from "./useHome";

/** Home, wide layout (docs/design/laptop/02-home.png): Create and Join cards side by side. */
export function HomeWide({
  nickname,
  setNickname,
  code,
  setCode,
  nickError,
  codeError,
  busy,
  kicked,
  headline,
  accountName,
  create,
  join,
  openRules,
  openHistory,
  openSignIn,
}: HomeModel) {
  const { colors } = useTheme();
  const field = { backgroundColor: colors.bg };
  return (
    <WideScreen
      right={
        <>
          <TextLink label="Rules" onPress={openRules} />
          {accountName !== null ? (
            <>
              <TextLink label="History" onPress={openHistory} />
              <AccountButton name={accountName} showName />
            </>
          ) : (
            <TextLink label="Sign in" onPress={openSignIn} />
          )}
          <SettingsButton />
        </>
      }
    >
      {kicked ? (
        <Banner style={styles.kicked}>
          <Txt variant="small" color="softText">
            {KICK_TEXT[kicked]}
          </Txt>
        </Banner>
      ) : null}
      <Txt accessibilityRole="header" style={[wideType.display, styles.headline]}>
        {headline}
      </Txt>
      <Txt color="muted" style={[wideType.lead, styles.subtitle]}>
        Start a new room and invite friends, or join one with a code.
      </Txt>

      <Columns gap={24} style={styles.cards}>
        <Column basis={380}>
          <Card style={styles.card}>
            <Txt accessibilityRole="header" style={wideType.cardTitle}>
              Create a room
            </Txt>
            <Txt variant="small" color="muted" style={styles.cardText}>
              {"You'll be the host and pick the categories, rounds and timer."}
            </Txt>
            <Txt variant="label" color="muted" style={styles.label}>
              Your nickname
            </Txt>
            <Field
              value={nickname}
              onChangeText={setNickname}
              placeholder="Your nickname"
              accessibilityLabel="Your nickname"
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={32}
              invalid={nickError !== null}
              onSubmitEditing={create}
              style={field}
            />
            {nickError ? <ErrorLine text={nickError} /> : null}
            <View style={styles.action}>
              <Button label="Create a room" onPress={create} disabled={busy} />
            </View>
          </Card>
        </Column>
        <Column basis={380}>
          <Card style={styles.card}>
            <Txt accessibilityRole="header" style={wideType.cardTitle}>
              Join a room
            </Txt>
            <Txt variant="small" color="muted" style={styles.cardText}>
              Got a code from a friend? Enter it here.
            </Txt>
            <Txt variant="label" color="muted" style={styles.label}>
              Room code
            </Txt>
            <Field
              value={code}
              onChangeText={setCode}
              placeholder="e.g. K7M2Q"
              accessibilityLabel="Room code"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={10}
              invalid={codeError !== null}
              onSubmitEditing={join}
              style={field}
            />
            {codeError ? <ErrorLine text={codeError} /> : null}
            <View style={styles.action}>
              <Button kind="secondary" label="Join" onPress={join} disabled={busy} />
            </View>
          </Card>
        </Column>
      </Columns>
    </WideScreen>
  );
}

const styles = StyleSheet.create({
  kicked: { marginBottom: 24, alignSelf: "flex-start" },
  headline: { marginTop: 40 },
  subtitle: { marginTop: 10 },
  cards: { marginTop: 40 },
  card: { padding: 32 },
  cardText: { marginTop: 6 },
  label: { marginTop: 24, marginBottom: 6 },
  action: { marginTop: 16 },
});
