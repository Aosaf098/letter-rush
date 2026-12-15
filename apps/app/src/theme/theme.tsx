import { useColorScheme } from "react-native";
import { fonts, palettes, type Palette, type Scheme } from "./tokens";

export type Theme = { scheme: Scheme; colors: Palette };

/** The palette for the device's light or dark setting. */
export function useTheme(): Theme {
  const scheme: Scheme = useColorScheme() === "dark" ? "dark" : "light";
  return { scheme, colors: palettes[scheme] };
}

/** Type scale from docs/DESIGN.md "Font" (650 maps to Inter SemiBold). */
export const type = {
  headline: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34 },
  bigNumber: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36 },
  title: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26 },
  section: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  label: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
} as const;

export type TypeName = keyof typeof type;
