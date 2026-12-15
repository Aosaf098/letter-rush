import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../theme/theme";
import { Txt } from "./Txt";

/** Screen header with a back chevron (Lobby, How to play, Your game). */
export function BackHeader({
  title,
  onBack,
  centered,
  right,
}: {
  title: string;
  onBack: () => void;
  centered?: boolean;
  right?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={onBack}
        style={styles.back}
      >
        <ChevronLeft size={24} color={colors.text} />
      </Pressable>
      <View style={[styles.flex, centered ? styles.center : null]}>
        <Txt variant="title" accessibilityRole="header">
          {title}
        </Txt>
      </View>
      <View style={styles.side}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: 4 },
  back: {
    width: 44,
    height: 44,
    alignItems: "flex-start",
    justifyContent: "center",
    marginLeft: -4,
  },
  flex: { flex: 1 },
  center: { alignItems: "center" },
  side: { width: 44 },
});
