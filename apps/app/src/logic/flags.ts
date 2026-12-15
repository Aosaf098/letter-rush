import * as flags from "country-flag-icons/string/3x2";

const SVGS = flags as unknown as Record<string, string | undefined>;

/** The flag as an SVG string, by code ("NL", "GB-WLS"), or undefined if there is none. */
export function flagSvg(code: string): string | undefined {
  const svg = SVGS[code.replace("-", "_")];
  return typeof svg === "string" ? svg : undefined;
}
