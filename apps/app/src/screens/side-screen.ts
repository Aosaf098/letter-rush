import type { RoomPhase } from "@letter-rush/protocol";

/**
 * Rules and Settings opened from the lobby close when the game starts, so the player isn't
 * left reading while a round runs.
 */
export function backToGame(openedIn: RoomPhase | null, now: RoomPhase | null): boolean {
  return openedIn === "lobby" && now === "playing";
}
