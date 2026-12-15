import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../theme/theme";
import { sizes } from "../theme/tokens";

/** A phone screen: background, side padding, scrolling body and an optional fixed footer. */
export function Screen({
  children,
  footer,
  center,
}: {
  children: ReactNode;
  footer?: ReactNode;
  center?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]} edges={["top", "bottom"]}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.body, center ? styles.center : null]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={styles.footer}>
          <View style={styles.column}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/** Card: 16 px corners, 1 px line border, no shadow. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }, style]}>
      {children}
    </View>
  );
}

/** A row inside a card, with a divider above every row but the first. */
export function Row({
  children,
  first,
  style,
}: {
  children: ReactNode;
  first?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.row,
        first
          ? null
          : { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: colors.line },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Soft info banner (countdown, notes). */
export function Banner({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[styles.banner, { backgroundColor: colors.soft }, style]}>{children}</View>;
}

export const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { flexGrow: 1, paddingHorizontal: sizes.screenPadding, paddingTop: 16, paddingBottom: 24 },
  center: { justifyContent: "center" },
  column: { width: "100%", maxWidth: 480, alignSelf: "center" },
  footer: { paddingHorizontal: sizes.screenPadding, paddingBottom: 12, paddingTop: 8, gap: 8 },
  card: { borderRadius: sizes.cardRadius, borderWidth: 1, overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    minHeight: 52,
    gap: 12,
  },
  banner: { borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 },
});
