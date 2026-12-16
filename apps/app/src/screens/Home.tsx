import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { errorText } from "../logic/errors";
import { useGame } from "../state/game-context";
import { useTheme } from "../theme/theme";
import { Button, Field } from "../ui/controls";
import { Banner, Screen } from "../ui/surfaces";
import { SettingsButton } from "../ui/SettingsButton";
import { Txt } from "../ui/Txt";
import {
  cleanCode,
  cleanNickname,
  codeFromSearch,
  codeProblem,
  nicknameProblem,
} from "./home-model";

const KICK_TEXT = {
  closed: "This room has closed.",
  replaced: "You're playing this game on another screen.",
  gone: "That game has ended.",
} as const;

export function Home() {
  const { colors } = useTheme();
  const router = useRouter();
  const { connection, identity, state, kicked, clearKicked } = useGame();
  const [nickname, setNickname] = useState("");
  const [code, setCode] = useState(() =>
    Platform.OS === "web" && typeof window !== "undefined"
      ? codeFromSearch(window.location.search)
      : "",
  );
  const [nickError, setNickError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void identity.nickname().then((saved) => {
      if (saved) setNickname((current) => current || saved);
    });
  }, [identity]);

  // Back in a room (created, joined or rejoined): go to it.
  useEffect(() => {
    if (state) router.replace(`/room/${state.snapshot.code}`);
  }, [state, router]);

  const checkNickname = () => {
    const problem = nicknameProblem(nickname);
    setNickError(problem);
    return problem === null;
  };

  const create = async () => {
    clearKicked();
    setCodeError(null);
    if (!checkNickname()) return;
    setBusy(true);
    const ack = await connection.create(cleanNickname(nickname));
    setBusy(false);
    if (!ack.ok) setNickError(ack.error === "offline" ? offlineText : errorText(ack.error));
  };

  const join = async () => {
    clearKicked();
    const nickOk = checkNickname();
    const problem = codeProblem(code);
    setCodeError(problem);
    if (!nickOk || problem) return;
    setBusy(true);
    const ack = await connection.join(cleanCode(code), cleanNickname(nickname));
    setBusy(false);
    if (ack.ok) return;
    if (ack.error === "nickname-taken") setNickError(errorText(ack.error));
    else setCodeError(ack.error === "offline" ? offlineText : errorText(ack.error));
  };

  return (
    <Screen
      footer={
        <Button kind="text" label="How to play" onPress={() => router.push("/how-to-play")} />
      }
    >
      <View style={styles.brand}>
        <View style={[styles.logo, { backgroundColor: colors.accent }]}>
          <Txt variant="title" weight="bold" color="onAccent">
            L
          </Txt>
        </View>
        <Txt variant="section" weight="semibold" style={styles.flex}>
          Letter Rush
        </Txt>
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
        onChangeText={(text) => {
          setNickname(text);
          setNickError(null);
        }}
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
            onChangeText={(text) => {
              setCode(text);
              setCodeError(null);
            }}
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

const offlineText = "Can't reach the game server. Check your connection and try again.";

function ErrorLine({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <Txt
      variant="label"
      color={colors.status.invalid.text}
      style={styles.error}
      accessibilityLiveRegion="polite"
    >
      {text}
    </Txt>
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
  error: { marginTop: 6 },
});
