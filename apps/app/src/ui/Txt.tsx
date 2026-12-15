import { Text, type TextProps } from "react-native";
import { fonts } from "../theme/tokens";
import { type, useTheme, type TypeName } from "../theme/theme";

type Props = TextProps & {
  variant?: TypeName;
  color?: "text" | "muted" | "accent" | "softText" | "onAccent" | (string & {});
  weight?: keyof typeof fonts;
  /** Tabular figures so scores line up. */
  numbers?: boolean;
  center?: boolean;
};

export function Txt({
  variant = "body",
  color = "text",
  weight,
  numbers,
  center,
  style,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const named = (colors as unknown as Record<string, string>)[color];
  return (
    <Text
      {...rest}
      style={[
        type[variant],
        { color: typeof named === "string" ? named : color },
        weight ? { fontFamily: fonts[weight] } : null,
        numbers ? { fontVariant: ["tabular-nums"] } : null,
        center ? { textAlign: "center" } : null,
        style,
      ]}
    />
  );
}
