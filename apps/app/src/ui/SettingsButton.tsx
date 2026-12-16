import { useRouter } from "expo-router";
import { Settings } from "lucide-react-native";
import { Pressable, StyleSheet } from "react-native";
import { useTheme } from "../theme/theme";

/** The gear icon that opens Settings (Home and the lobby). 44 × 44 touch area. */
export function SettingsButton() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Settings"
      onPress={() => router.push("/settings")}
      style={styles.button}
    >
      <Settings size={20} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
