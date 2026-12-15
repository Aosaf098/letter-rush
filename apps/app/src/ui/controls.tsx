import type { ReactNode } from "react";
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { useTheme } from "../theme/theme";
import { fonts, sizes } from "../theme/tokens";
import { Txt } from "./Txt";

type ButtonProps = {
  label: string;
  onPress?: () => void;
  kind?: "primary" | "secondary" | "text";
  disabled?: boolean;
  icon?: ReactNode;
  flex?: boolean;
};

/** Primary (one per screen), secondary or text button. 52 px tall, 12 px corners. */
export function Button({ label, onPress, kind = "primary", disabled, icon, flex }: ButtonProps) {
  const { colors } = useTheme();
  const bg =
    kind === "primary" ? colors.accent : kind === "secondary" ? colors.card : "transparent";
  const fg =
    kind === "primary" ? colors.onAccent : kind === "secondary" ? colors.text : colors.muted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        kind === "text" ? styles.textButton : styles.button,
        { backgroundColor: bg },
        kind === "secondary" ? { borderWidth: 1, borderColor: colors.line } : null,
        flex ? { flex: 1 } : null,
        disabled ? { opacity: 0.45 } : pressed ? { opacity: 0.85 } : null,
      ]}
    >
      {icon}
      <Txt variant="bodyMedium" weight={kind === "text" ? "medium" : "semibold"} color={fg}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Text field on card colour with a 1 px line border. */
export function Field(props: TextInputProps & { invalid?: boolean }) {
  const { colors } = useTheme();
  const { invalid, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...rest}
      style={[
        styles.field,
        {
          backgroundColor: colors.card,
          borderColor: invalid ? colors.status.invalid.text : colors.line,
          color: colors.text,
        },
        style,
      ]}
    />
  );
}

/** Segmented control: segment track, selected option on card colour. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.track, { backgroundColor: colors.segment }]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled: !!disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              selected ? [styles.selectedSegment, { backgroundColor: colors.card }] : null,
            ]}
          >
            <Txt
              variant="small"
              weight={selected ? "semibold" : "regular"}
              color={selected ? "text" : "muted"}
            >
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Category chip: soft background and softText border when selected. */
export function Chip({
  label,
  selected,
  onPress,
  disabled,
}: {
  label: string;
  selected: boolean;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: colors.soft, borderColor: colors.softText, borderWidth: 1.5 }
          : { backgroundColor: colors.card, borderColor: colors.line, borderWidth: 1 },
      ]}
    >
      <Txt
        variant="label"
        weight={selected ? "semibold" : "regular"}
        color={selected ? "softText" : "muted"}
      >
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: sizes.buttonHeight,
    borderRadius: sizes.buttonRadius,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
  },
  textButton: {
    minHeight: sizes.minTouch,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  field: {
    height: sizes.buttonHeight,
    borderRadius: sizes.buttonRadius,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  track: { flexDirection: "row", borderRadius: 12, padding: 3, minHeight: 46 },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    minHeight: 40,
  },
  selectedSegment: {
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  chip: {
    flex: 1,
    minHeight: sizes.minTouch,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
});
