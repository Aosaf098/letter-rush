import type { ErrorCode } from "@letter-rush/protocol";

const TEXT: Record<ErrorCode, string> = {
  "bad-input": "Something in that request wasn't right. Please try again.",
  "room-not-found": "No room has that code.",
  "room-full": "That room is full.",
  "game-running": "That game has already started.",
  "game-finished": "That game has ended.",
  "nickname-taken": "Someone in this room already has that name.",
  "not-host": "Only the host can do that.",
  "wrong-phase": "That can't be done right now.",
  "not-enough-players": "You need at least 4 players to start.",
  "bad-settings": "These settings don't work. Check the categories and rounds.",
  "wrong-round": "That round isn't running.",
  "round-closed": "This round has ended.",
  "not-all-filled": "Fill in every answer to finish.",
  "already-in-room": "You're already in a room.",
  "not-in-room": "You're not in this room any more.",
  "account-in-room": "You're already in this room on another device.",
  "signed-out": "Your sign-in has expired. Sign in again, or play as a guest.",
  "rate-limited": "Too many requests. Wait a moment and try again.",
};

export const ERROR_CODES = Object.keys(TEXT) as ErrorCode[];

/** A plain sentence for a server error code. */
export function errorText(code: ErrorCode): string {
  return TEXT[code] ?? "Something went wrong. Please try again.";
}
