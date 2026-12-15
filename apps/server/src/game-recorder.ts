import type { GameSettings } from "@letter-rush/game-core";
import type { PublicStanding, RoundScore } from "@letter-rush/protocol";

/** A finished game, as saved to history. */
export type GameRecord = {
  code: string;
  startedAt: number;
  endedAt: number;
  settings: GameSettings;
  /** Player IDs (for history in Milestone 5) with the seat IDs the rounds use. */
  players: { playerId: string; seatId: string; nickname: string }[];
  rounds: { round: number; letter: string; scores: RoundScore[] }[];
  standings: PublicStanding[];
};

/**
 * The only way game code saves a finished game. In-memory now; Milestone 5
 * writes to Postgres for signed-in players; later it can queue and batch.
 */
export interface GameRecorder {
  record(game: GameRecord): Promise<void>;
}

export class InMemoryGameRecorder implements GameRecorder {
  readonly games: GameRecord[] = [];

  async record(game: GameRecord): Promise<void> {
    this.games.push(game);
  }
}
