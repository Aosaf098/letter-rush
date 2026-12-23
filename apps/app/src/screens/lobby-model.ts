import {
  CATEGORIES,
  CATEGORIES_PER_GAME,
  ROUND_COUNT_OPTIONS,
  type Category,
  type GameSettings,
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

/**
 * Host taps that arrive before the server answers build on each other: each change
 * applies to the settings still on their way (pending), not the server's last copy.
 */
export function mergePendingSettings(
  server: GameSettings,
  pending: GameSettings | null,
  change: Partial<GameSettings>,
): GameSettings {
  return { ...(pending ?? server), ...change };
}

/** What the lobby shows: the pending settings while they're on their way. */
export function shownSettings(server: GameSettings, pending: GameSettings | null): GameSettings {
  return pending ?? server;
}

/** Pending settings are done once the server's settings match them. */
export function settleSettings(
  server: GameSettings,
  pending: GameSettings | null,
): GameSettings | null {
  if (!pending) return null;
  const same =
    server.rounds === pending.rounds &&
    server.timerSeconds === pending.timerSeconds &&
    server.mode === pending.mode &&
    server.categories.length === pending.categories.length &&
    server.categories.every((c, i) => pending.categories[i] === c);
  return same ? null : pending;
}

/** Under "Game settings": guests are told by name who can change them. */
export function settingsNote(isHost: boolean, hostName: string): string {
  return isHost ? "Only the host can change these." : `Only ${hostName} can change these.`;
}

/**
 * A settings change the server rejected: snap back to the server's settings if it was
 * the latest change; a late failure of an older change keeps the newer pending one.
 */
export function pendingAfterFailure(
  pendingNow: GameSettings | null,
  sent: GameSettings,
): GameSettings | null {
  return pendingNow === sent ? null : pendingNow;
}

/** The lobby note for a signed-in player whose sign-in couldn't be checked (snapshot.unsaved). */
export function unsavedNote(unsaved: boolean | undefined): string | null {
  return unsaved ? "Can't check your sign-in right now, so this game won't be saved." : null;
}

/** Share text for a room (docs/DESIGN.md Wording), with a link that fills in the code. */
export function shareMessage(code: string, siteUrl: string | null): string {
  const text = `Join my Letter Rush game. Room code: ${code}`;
  return siteUrl === null ? text : `${text}\n${siteUrl.replace(/\/+$/, "")}/?code=${code}`;
}
