import { StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { AccountButton } from "../ui/AccountButton";
import { Button, Field, TextLink } from "../ui/controls";
import { Banner, Screen } from "../ui/surfaces";
import { SettingsButton } from "../ui/SettingsButton";
import { ErrorLine } from "../ui/ErrorLine";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { useConnectScreen } from "../net/useConnectScreen";
import { HomeWide } from "./HomeWide";
import { KICK_TEXT, useHome, type HomeModel } from "./useHome";
import { Waking } from "./Waking";

export function Home() {
  const model = useHome();
  const layout = useLayout();
  const { colors } = useTheme();
  const wake = useConnectScreen();
  if (wake.screen !== "none") return <Waking screen={wake.screen} retry={wake.retry} />;
  if (!model.ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return layout === "wide" ? <HomeWide {...model} /> : <HomePhone {...model} />;
}

function HomePhone({
  nickname,
  setNickname,
  code,
  setCode,
  nickError,
  codeError,
  busy,
  kicked,
  create,
  join,
  openRules,
  openHistory,
  openSignIn,
  accountName,
}: HomeModel) {
  const { colors } = useTheme();
  const footer =
    accountName !== null ? (
      <View style={styles.footerRow}>
        <Button kind="secondary" label="History" onPress={openHistory} flex />
        <Button kind="secondary" label="Rules" onPress={openRules} flex />
      </View>
    ) : (
      <Button kind="secondary" label="Rules" onPress={openRules} />
    );
  return (
    <Screen footer={footer}>
      <View style={styles.brand}>
        <View style={[styles.logo, { backgroundColor: colors.accent }]}>
          <Txt variant="title" weight="bold" color="onAccent">
            L
          </Txt>
        </View>
        <Txt variant="section" weight="semibold" style={styles.flex}>
          Letter Rush
        </Txt>
        {accountName !== null ? (
          <AccountButton name={accountName} />
        ) : (
          <TextLink label="Sign in" onPress={openSignIn} />
        )}
        <SettingsButton />
      </View>

      {kicked ? (
        <Banner style={styles.kicked}>
          <Txt variant="small" color="softText">
            {KICK_TEXT[kicked]}
          </Txt>
        </Banner>
      ) : null}

      <Txt variant="headline" accessibilityRole="header" style={styles.headline}>
        One letter. Four answers. Only unique ones score.
      </Txt>
      <Txt variant="small" color="muted" style={styles.subtitle}>
        Names, countries, flowers, fruits and animals, against the clock with 4 to 8 friends.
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
      />
      {nickError ? <ErrorLine text={nickError} /> : null}

      <View style={styles.gap}>
        <Button label="Create a room" onPress={create} disabled={busy} />
      </View>

      <View style={styles.divider}>
        <View style={[styles.rule, { backgroundColor: colors.line }]} />
        <Txt variant="label" color="muted">
          or join a room
        </Txt>
        <View style={[styles.rule, { backgroundColor: colors.line }]} />
      </View>

      <View style={styles.joinRow}>
        <View style={styles.flex}>
          <Field
            value={code}
            onChangeText={setCode}
            placeholder="Room code, e.g. K7M2Q"
            accessibilityLabel="Room code"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={10}
            invalid={codeError !== null}
            onSubmitEditing={join}
          />
        </View>
        <Button kind="secondary" label="Join" onPress={join} disabled={busy} />
      </View>
      {codeError ? <ErrorLine text={codeError} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  logo: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  kicked: { marginTop: 24 },
  headline: { marginTop: 48 },
  subtitle: { marginTop: 10 },
  label: { marginTop: 36, marginBottom: 6 },
  gap: { marginTop: 16 },
  divider: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 24, marginBottom: 20 },
  rule: { flex: 1, height: 1 },
  joinRow: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  footerRow: { flexDirection: "row", gap: 10 },
});
