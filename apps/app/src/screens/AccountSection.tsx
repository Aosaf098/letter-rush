import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useAuth } from "../auth/auth-context";
import { useGame } from "../state/game-context";
import { useTheme } from "../theme/theme";
import { Avatar } from "../ui/badges";
import { Button } from "../ui/controls";
import { ErrorLine } from "../ui/ErrorLine";
import { Card } from "../ui/surfaces";
import { Txt } from "../ui/Txt";

/**
 * Settings' "Account" section (docs/DESIGN.md Screens 10): who is signed in, Sign out,
 * and Delete account and history; for guests, a way to sign in. Hidden when sign-in
 * isn't set up. Account changes wait until the player has left their room.
 */
export function AccountSection() {
  const auth = useAuth();
  const { state } = useGame();
  const router = useRouter();
  const { colors } = useTheme();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!auth.configured || auth.status === "loading") return null;
  const inRoom = state !== null;
  const danger = colors.status.invalid.text;

  const title = (
    <Txt variant="section" style={styles.section}>
      Account
    </Txt>
  );

  if (auth.status !== "signedIn") {
    return (
      <>
        {title}
        <Txt variant="small" color="muted">
          {"You're playing as a guest. Sign in to keep a history of your games."}
        </Txt>
        <View style={styles.action}>
          <Button
            kind="secondary"
            label="Sign in"
            onPress={() => router.push("/welcome")}
            disabled={inRoom}
          />
        </View>
        {inRoom ? <LeaveFirst /> : null}
      </>
    );
  }

  const signOut = async () => {
    await auth.signOut();
    router.replace("/welcome");
  };
  const remove = async () => {
    setBusy(true);
    setError(null);
    const problem = await auth.deleteAccount();
    setBusy(false);
    if (problem) setError(problem);
    else router.replace("/welcome");
  };

  return (
    <>
      {title}
      <View style={styles.who}>
        <Avatar name={auth.displayName} />
        <View style={styles.flex}>
          <Txt variant="bodyMedium" weight="semibold" numberOfLines={1}>
            {auth.displayName}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={1}>
            {auth.email}
          </Txt>
        </View>
      </View>
      <View style={styles.action}>
        <Button kind="secondary" label="Sign out" onPress={signOut} disabled={inRoom || busy} />
      </View>
      {confirming ? (
        <Card style={styles.confirm}>
          <Txt variant="small">
            {"This deletes your account and all your saved games. It can't be undone."}
          </Txt>
          <View style={styles.confirmRow}>
            <Pressable
              accessibilityRole="button"
              aria-disabled={busy}
              disabled={busy}
              onPress={remove}
              style={({ pressed }) => [
                styles.deleteButton,
                { backgroundColor: danger },
                busy ? { opacity: 0.45 } : pressed ? { opacity: 0.85 } : null,
              ]}
            >
              <Txt variant="bodyMedium" weight="semibold" color={colors.bg}>
                Delete account
              </Txt>
            </Pressable>
            <Button
              kind="secondary"
              label="Cancel"
              flex
              onPress={() => {
                setConfirming(false);
                setError(null);
              }}
            />
          </View>
          {error ? <ErrorLine text={error} /> : null}
        </Card>
      ) : (
        <Pressable
          accessibilityRole="button"
          aria-disabled={inRoom}
          disabled={inRoom}
          onPress={() => setConfirming(true)}
          style={({ pressed }) => [
            styles.textButton,
            inRoom ? { opacity: 0.45 } : pressed ? { opacity: 0.7 } : null,
          ]}
        >
          <Txt variant="bodyMedium" weight="medium" color={danger}>
            Delete account and history
          </Txt>
        </Pressable>
      )}
      {inRoom ? <LeaveFirst /> : null}
    </>
  );
}

function LeaveFirst() {
  return (
    <Txt variant="label" color="muted" style={styles.note}>
      Leave your game first.
    </Txt>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 24, marginBottom: 10 },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
  flex: { flex: 1, minWidth: 0 },
  action: { marginTop: 16 },
  textButton: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", marginTop: 4 },
  confirm: { marginTop: 16, padding: 16, gap: 12 },
  confirmRow: { flexDirection: "row", gap: 10 },
  deleteButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  note: { marginTop: 6 },
});
