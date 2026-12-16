import type { Store } from "../identity";
import type { Scheme } from "./tokens";

/** The player's theme choice on the Settings screen. "device" follows the device's setting. */
export type ThemePreference = "light" | "dark" | "device";

export const THEME_KEY = "letter-rush:theme";

export const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "device", label: "Use device setting" },
];

/** The scheme to draw with: the player's choice, or the device's (light when unknown). */
export function resolveScheme(
  preference: ThemePreference,
  device: string | null | undefined,
): Scheme {
  if (preference !== "device") return preference;
  return device === "dark" ? "dark" : "light";
}

/** The saved choice; "device" when nothing (or something unreadable) is saved. */
export async function loadPreference(store: Store): Promise<ThemePreference> {
  try {
    const saved = await store.get(THEME_KEY);
    return THEME_OPTIONS.some((o) => o.value === saved) ? (saved as ThemePreference) : "device";
  } catch {
    return "device";
  }
}

/** Remembers the choice on this device. A storage failure is ignored. */
export async function savePreference(store: Store, preference: ThemePreference): Promise<void> {
  try {
    await store.set(THEME_KEY, preference);
  } catch {
    // The choice still applies for this visit.
  }
}
