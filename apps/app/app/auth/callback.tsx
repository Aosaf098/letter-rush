import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useAuth } from "../../src/auth/auth-context";
import { Button } from "../../src/ui/controls";
import { Screen } from "../../src/ui/surfaces";
import { Txt } from "../../src/ui/Txt";
import { useLayout } from "../../src/ui/useLayout";
import { WideScreen } from "../../src/ui/wide";

/**
 * Where Google and the email link send the player back. Swaps the code for a
 * session and goes Home, or explains what went wrong.
 */
export default function AuthCallback() {
  const params = useLocalSearchParams<Record<string, string>>();
  const router = useRouter();
  const auth = useAuth();
  const layout = useLayout();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // The web keeps errors in the hash too, so read the whole address there.
    const url =
      Platform.OS === "web" && typeof window !== "undefined"
        ? window.location.href
        : `letterrush://auth/callback?${new URLSearchParams(params).toString()}`;
    void auth.finishSignIn(url).then((problem) => {
      if (problem) setError(problem);
      else router.replace("/");
    });
  }, [auth, params, router]);

  const body = (
    <View style={styles.column}>
      <Txt variant={error ? "body" : "small"} color={error ? "text" : "muted"}>
        {error ?? "Signing you in…"}
      </Txt>
      {error ? (
        <View style={styles.action}>
          <Button label="Back" onPress={() => router.replace("/welcome")} />
        </View>
      ) : null}
    </View>
  );
  return layout === "wide" ? (
    <WideScreen center>{body}</WideScreen>
  ) : (
    <Screen center>{body}</Screen>
  );
}

const styles = StyleSheet.create({
  column: { maxWidth: 460, width: "100%", alignSelf: "center" },
  action: { marginTop: 24 },
});
