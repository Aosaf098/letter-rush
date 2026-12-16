import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import type { Store } from "../identity";
import {
  loadPreference,
  resolveScheme,
  savePreference,
  type ThemePreference,
} from "./theme-preference";
import { fonts, palettes, type Palette, type Scheme } from "./tokens";

export type Theme = { scheme: Scheme; colors: Palette };

type ThemeChoice = {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  /** False until the saved choice has been read, so the first screen isn't drawn in the wrong scheme. */
  ready: boolean;
};

const ThemeContext = createContext<ThemeChoice>({
  preference: "device",
  setPreference: () => {},
  ready: true,
});

/** Holds the player's Light / Dark / Use device setting choice, remembered in `store`. */
export function ThemeProvider({ store, children }: { store: Store; children: ReactNode }) {
  const [preference, setChoice] = useState<ThemePreference>("device");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    void loadPreference(store).then((saved) => {
      if (!live) return;
      setChoice(saved);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [store]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setChoice(next);
      void savePreference(store, next);
    },
    [store],
  );

  return (
    <ThemeContext.Provider value={{ preference, setPreference, ready }}>
      {children}
    </ThemeContext.Provider>
  );
}

/** The theme choice and its setter (Settings screen). */
export function useThemePreference(): ThemeChoice {
  return useContext(ThemeContext);
}

/** The palette for the player's choice, or the device's light or dark setting. */
export function useTheme(): Theme {
  const device = useColorScheme();
  const { preference } = useContext(ThemeContext);
  const scheme = resolveScheme(preference, device);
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
