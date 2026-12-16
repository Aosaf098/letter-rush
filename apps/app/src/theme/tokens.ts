/** Exact values from docs/DESIGN.md. Change them there first. */

export type Scheme = "light" | "dark";
export type StatusKind = "scored" | "duplicate" | "invalid" | "blank";

export type Palette = {
  bg: string;
  card: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
  onAccent: string;
  soft: string;
  softText: string;
  segment: string;
  /** Ordinary (not perfect) bars on the game graph. */
  chartBar: string;
  status: Record<StatusKind, { text: string; bg: string }>;
};

export const palettes: Record<Scheme, Palette> = {
  light: {
    bg: "#F6F6F3",
    card: "#FFFFFF",
    text: "#16181B",
    muted: "#5C636B",
    line: "#DEDED8",
    accent: "#2F55D4",
    onAccent: "#FFFFFF",
    soft: "#E8EDFB",
    softText: "#2340A8",
    segment: "#EBEBE6",
    chartBar: "#A3B4EB",
    status: {
      scored: { text: "#17703F", bg: "#E2F2E8" },
      duplicate: { text: "#9A4A00", bg: "#FCEBD9" },
      invalid: { text: "#B42929", bg: "#FBE4E4" },
      blank: { text: "#5C636B", bg: "#EEEEEA" },
    },
  },
  dark: {
    bg: "#101214",
    card: "#1A1D20",
    text: "#ECEDEE",
    muted: "#9CA2A9",
    line: "#2E3237",
    accent: "#8EA6FF",
    onAccent: "#0C1330",
    soft: "#1F2740",
    softText: "#B9C8FF",
    segment: "#1C1F22",
    chartBar: "#4C63B8",
    status: {
      scored: { text: "#6AD39B", bg: "#16291E" },
      duplicate: { text: "#F2A957", bg: "#2E2215" },
      invalid: { text: "#F48888", bg: "#321A1A" },
      blank: { text: "#9CA2A9", bg: "#24272B" },
    },
  },
};

/** docs/DESIGN.md "Player colours": by seat number, wrapping after 8. */
const SEAT_COLORS: Record<Scheme, readonly string[]> = {
  light: ["#2F55D4", "#0F766E", "#7C3AED", "#BE185D", "#9A3412", "#0E7490", "#4D7C0F", "#475569"],
  dark: ["#8EA6FF", "#5EEAD4", "#C4B5FD", "#F9A8D4", "#FDBA74", "#67E8F9", "#BEF264", "#CBD5E1"],
};

export function seatColor(scheme: Scheme, seatId: string): string {
  const n = Number.parseInt(seatId.replace(/^s/, ""), 10);
  const colors = SEAT_COLORS[scheme];
  const index = Number.isFinite(n) && n > 0 ? (n - 1) % colors.length : 0;
  return colors[index]!;
}

/** Sizes from docs/DESIGN.md "Shapes and spacing". */
export const sizes = {
  screenPadding: 24,
  buttonHeight: 52,
  buttonRadius: 12,
  cardRadius: 16,
  pillHeight: 28,
  minTouch: 44,
} as const;

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;
