import {
  CATEGORIES,
  CATEGORIES_PER_GAME,
  ROUND_COUNT_OPTIONS,
  SPELLING_MODES,
  TIMER_SECONDS_OPTIONS,
  type Category,
  type GameSettings,
} from "@letter-rush/game-core";
import {
  ANSWER_MAX,
  NICKNAME_MAX,
  PLAYER_ID_PATTERN,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_CODE_MAX_LENGTH,
  type Answers,
} from "@letter-rush/protocol";

/** Parsers for untrusted client input. Each returns null when the input is not acceptable. */

const isPlainObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

const isOneOf = <T>(options: readonly T[], value: unknown): value is T =>
  options.includes(value as T);

export function parsePlayerId(x: unknown): string | null {
  return typeof x === "string" && PLAYER_ID_PATTERN.test(x) ? x : null;
}

export function parseNickname(x: unknown): string | null {
  if (typeof x !== "string") return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(x)) return null;
  const name = x.normalize("NFC").trim().replace(/\s+/g, " ");
  const length = [...name].length;
  if (length < 1 || length > NICKNAME_MAX) return null;
  // Invisible characters only (zero-width spaces, direction marks, fillers) is not a name.
  const visible = name.replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, "").trim();
  return visible === "" ? null : name;
}

const CODE_PATTERN = new RegExp(
  `^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH},${ROOM_CODE_MAX_LENGTH}}$`,
);

export function parseRoomCode(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const code = x.toUpperCase().replace(/[\s-]/g, "");
  return CODE_PATTERN.test(code) ? code : null;
}

export function parseRound(x: unknown): number | null {
  return typeof x === "number" && Number.isInteger(x) && x > 0 ? x : null;
}

/** Keeps only the game's chosen categories; any non-string or over-long answer rejects the lot. */
export function parseAnswers(x: unknown, categories: readonly Category[]): Answers | null {
  if (!isPlainObject(x)) return null;
  const answers: Answers = {};
  for (const category of categories) {
    if (!Object.hasOwn(x, category)) continue;
    const value = x[category];
    if (typeof value !== "string" || [...value].length > ANSWER_MAX) return null;
    answers[category] = value;
  }
  return answers;
}

/** A lobby settings draft: every field allowed, 0 to 4 distinct known categories. */
export function parseSettingsDraft(x: unknown): GameSettings | null {
  if (!isPlainObject(x)) return null;
  const { rounds, timerSeconds, mode, categories } = x;
  if (!isOneOf(ROUND_COUNT_OPTIONS, rounds)) return null;
  if (!isOneOf(TIMER_SECONDS_OPTIONS, timerSeconds)) return null;
  if (!isOneOf(SPELLING_MODES, mode)) return null;
  if (!Array.isArray(categories) || categories.length > CATEGORIES_PER_GAME) return null;
  if (!categories.every((c) => isOneOf(CATEGORIES, c))) return null;
  if (new Set(categories).size !== categories.length) return null;
  return { rounds, timerSeconds, mode, categories: [...(categories as Category[])] };
}
