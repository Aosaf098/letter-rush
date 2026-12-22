import { StyleSheet, View } from "react-native";
import { Check, Equal, X } from "lucide-react-native";
import { useTheme } from "../theme/theme";
import { sizes, type StatusKind } from "../theme/tokens";
import { Txt } from "./Txt";

/** Player avatar: initial on soft colour; the host has a 2 px accent ring. Empty seat: dashed. */
export function Avatar({
  name,
  host,
  size = 40,
  onSoft,
}: {
  name?: string;
  host?: boolean;
  size?: number;
  /** On a `soft` row (your own): card colour, so the circle doesn't vanish. */
  onSoft?: boolean;
}) {
  const { colors } = useTheme();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (name === undefined) {
    return (
      <View
        style={[shape, { borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.line }]}
      />
    );
  }
  return (
    <View
      style={[
        shape,
        styles.center,
        { backgroundColor: onSoft ? colors.card : colors.soft },
        host ? { borderWidth: 2, borderColor: colors.accent } : null,
      ]}
    >
      <Txt variant={size >= 40 ? "section" : "label"} weight="semibold" color="softText">
        {[...name][0]?.toUpperCase() ?? ""}
      </Txt>
    </View>
  );
}

const ICONS = { scored: Check, duplicate: Equal, invalid: X } as const;

/** Status pill: colour, symbol and label together (never colour alone). */
export function StatusPill({ kind, label }: { kind: StatusKind; label: string }) {
  const { colors } = useTheme();
  const { text, bg } = colors.status[kind];
  const Icon = kind === "blank" ? null : ICONS[kind];
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {Icon ? <Icon size={14} color={text} strokeWidth={2.5} /> : null}
      <Txt variant="label" weight="semibold" color={text} numbers>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  pill: {
    height: sizes.pillHeight,
    borderRadius: sizes.pillHeight / 2,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
