import {
  CATEGORIES,
  CATEGORIES_PER_GAME,
  ROUND_COUNT_OPTIONS,
  type Category,
  type SpellingMode,
} from "@letter-rush/game-core";
import { MAX_PLAYERS, MIN_PLAYERS, type PublicPlayer } from "@letter-rush/protocol";

/** Seats shown in the lobby: the players, then empty ("Open") seats up to 8. */
export function seatSlots(players: readonly PublicPlayer[]): (PublicPlayer | null)[] {
  const slots: (PublicPlayer | null)[] = [...players];
  while (slots.length < MAX_PLAYERS) slots.push(null);
  return slots;
}

/** "5 of 8 · Sam is host". */
export function headerLine(players: readonly PublicPlayer[]): string {
  const host = players.find((p) => p.isHost);
  const count = `${players.length} of ${MAX_PLAYERS}`;
  return host ? `${count} · ${host.nickname} is host` : count;
}

/** Selects or deselects a category; never more than 4; always in the standard order. */
export function toggleCategory(selected: readonly Category[], category: Category): Category[] {
  const set = new Set(selected);
  if (set.has(category)) set.delete(category);
  else if (set.size < CATEGORIES_PER_GAME) set.add(category);
  return CATEGORIES.filter((c) => set.has(c));
}

export function startState(input: {
  you: string;
  players: readonly PublicPlayer[];
  categories: readonly Category[];
}): { enabled: true } | { enabled: false; reason: string } {
  const host = input.players.find((p) => p.isHost);
  if (host?.seatId !== input.you) {
    return {
      enabled: false,
      reason: `Waiting for ${host?.nickname ?? "the host"} to start the game.`,
    };
  }
  if (input.categories.length !== CATEGORIES_PER_GAME)
    return { enabled: false, reason: "Pick 4 categories." };
  const missing = MIN_PLAYERS - input.players.filter((p) => p.connected).length;
  if (missing > 0) {
    return {
      enabled: false,
      reason: `Waiting for ${missing} more ${missing === 1 ? "player" : "players"}.`,
    };
  }
  return { enabled: true };
}

export const ROUND_OPTIONS = ROUND_COUNT_OPTIONS.map((value) => ({ value, label: String(value) }));

export const TIMER_OPTIONS = [
  { value: 45, label: "45 s" },
  { value: 60, label: "1 min" },
  { value: 90, label: "1 min 30 s" },
] as const;

export const SPELLING_OPTIONS: readonly { value: SpellingMode; label: string }[] = [
  { value: "strict", label: "Strict" },
  { value: "lenient", label: "Lenient" },
];
