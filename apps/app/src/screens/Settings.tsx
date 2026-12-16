import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { THEME_OPTIONS } from "../theme/theme-preference";
import { useThemePreference } from "../theme/theme";
import { BackHeader } from "../ui/BackHeader";
import { useBackToGameOnStart } from "./useBackToGameOnStart";
import { Segmented } from "../ui/controls";
import { Screen } from "../ui/surfaces";
import { Txt } from "../ui/Txt";

/** Settings (docs/DESIGN.md Screens 10): the theme choice, remembered on this device. */
export function SettingsScreen() {
  const router = useRouter();
  const { preference, setPreference } = useThemePreference();
  useBackToGameOnStart();
  return (
    <Screen>
      <BackHeader
        title="Settings"
        onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      />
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 24, marginBottom: 10 },
  note: { marginTop: 10 },
});
