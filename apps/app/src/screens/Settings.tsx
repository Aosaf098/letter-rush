import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { THEME_OPTIONS } from "../theme/theme-preference";
import { useThemePreference } from "../theme/theme";
import { BackHeader } from "../ui/BackHeader";
import { useGame } from "../state/game-context";
import { AccountSection } from "./AccountSection";
import { useBackToGameOnStart } from "./useBackToGameOnStart";
import { Segmented, TextLink } from "../ui/controls";
import { Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";
import { useLayout } from "../ui/useLayout";
import { BackLink, WideScreen, wideType } from "../ui/wide";

/** Settings (docs/DESIGN.md Screens 10): the theme choice, remembered on this device. */
export function SettingsScreen() {
  const router = useRouter();
  const { preference, setPreference } = useThemePreference();
  const layout = useLayout();
  useBackToGameOnStart();
  const { state } = useGame();
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const appearance = (
    <>
      <AccountSection />
      <Txt variant="section" style={styles.section}>
        Appearance
      </Txt>
      <Segmented
        label="Appearance"
        options={THEME_OPTIONS}
        value={preference}
        onChange={setPreference}
      />
      <Txt variant="label" color="muted" style={styles.note}>
        Your choice is saved on this device.
      </Txt>
      <Txt variant="section" style={styles.section}>
        About
      </Txt>
      <View style={styles.links}>
        <TextLink label="Privacy policy" onPress={() => router.push("/privacy")} />
      </View>
    </>
  );
  if (layout === "wide") {
    return (
      <WideScreen
        right={<BackLink onPress={back} />}
        // The logo goes Home from here, but never out of a game (or its lobby).
        onLogoPress={state ? undefined : () => router.replace("/")}
      >
        <View style={styles.wideColumn}>
          <Txt accessibilityRole="header" style={wideType.pageTitle}>
            Settings
          </Txt>
          {appearance}
        </View>
      </WideScreen>
    );
  }
  return (
    <Screen>
      <BackHeader title="Settings" onBack={back} />
      {appearance}
    </Screen>
  );
}

const styles = StyleSheet.create({
  links: { alignItems: "flex-start" },
  section: { marginTop: 24, marginBottom: 10 },
  note: { marginTop: 10 },
  wideColumn: { maxWidth: 560 },
});
