import { Lock } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { Txt } from "../ui/Txt";

/** "Only Sam can change these." under Game settings; guests also see a lock (read-only). */
export function SettingsNote({ text, locked }: { text: string; locked: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {locked ? <Lock size={13} color={colors.muted} aria-hidden /> : null}
      <Txt variant="label" color="muted">
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", alignItems: "center", gap: 6 } });
