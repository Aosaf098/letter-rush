import { useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { useTheme } from "../theme/theme";
import { fonts, sizes } from "../theme/tokens";
import { chipLook, segmentLook } from "./selection";
import { Txt } from "./Txt";

type ButtonProps = {
  label: string;
  onPress?: () => void;
  kind?: "primary" | "secondary" | "soft" | "danger" | "text";
  disabled?: boolean;
  icon?: ReactNode;
  flex?: boolean;
  /** Takes keyboard focus when it appears (e.g. Cancel in a confirmation). */
  autoFocus?: boolean;
};

/**
 * Primary (one per screen), secondary, soft (Play as guest), danger (Delete account) or
 * text button. 52 px tall, 12 px corners.
 */
export function Button({
  label,
  onPress,
  kind = "primary",
  disabled,
  icon,
  flex,
  autoFocus,
}: ButtonProps) {
  const { colors } = useTheme();
  const ref = useRef<ComponentRef<typeof Pressable>>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus?.();
  }, [autoFocus]);
  const danger = colors.status.invalid.text;
  const bg = {
    primary: colors.accent,
    secondary: colors.card,
    soft: colors.soft,
    danger,
    text: "transparent",
  }[kind];
  // Danger text uses the background colour: white on dark mode's pink would fail contrast.
  const fg = {
    primary: colors.onAccent,
    secondary: colors.text,
    soft: colors.softText,
    danger: colors.bg,
    text: colors.muted,
  }[kind];
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      aria-disabled={!!disabled}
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

/** Top-bar and inline link: muted text, 44 px tall touch area, optional leading icon. */
export function TextLink({
  label,
  onPress,
  icon,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.textLink, pressed ? { opacity: 0.7 } : null]}
    >
      {icon}
      <Txt variant="small" weight="medium" color="muted">
        {label}
      </Txt>
    </Pressable>
  );
}

/** Text field on card colour with a 1 px line border. */
export function Field(props: TextInputProps & { invalid?: boolean }) {
  const { colors, scheme } = useTheme();
  const { invalid, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      keyboardAppearance={scheme}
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
        const look = segmentLook(colors, selected);
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            aria-checked={selected}
            aria-disabled={!!disabled}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              { backgroundColor: look.backgroundColor },
              // Read-only (guests): the options you can't pick fade back.
              disabled && !selected ? styles.readOnly : null,
            ]}
          >
            <Txt
              variant="small"
              weight={selected ? "semibold" : "regular"}
              color={look.text}
              center
            >
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Category chip: solid accent with onAccent text when selected. */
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
  const look = chipLook(colors, selected);
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={selected}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: look.backgroundColor,
          borderColor: look.borderColor,
          borderWidth: look.borderWidth,
        },
        disabled && !selected ? styles.readOnly : null,
      ]}
    >
      <Txt variant="label" weight={selected ? "semibold" : "regular"} color={look.text}>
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
  textLink: {
    minHeight: sizes.minTouch,
    minWidth: sizes.minTouch,
    justifyContent: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 2,
    borderRadius: 6,
  },
  field: {
    height: sizes.buttonHeight,
    borderRadius: sizes.buttonRadius,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  track: { flexDirection: "row", borderRadius: 12, padding: 3, minHeight: 50 },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    minHeight: sizes.minTouch,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  readOnly: { opacity: 0.5 },
  chip: {
    flex: 1,
    minHeight: sizes.minTouch,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
});
