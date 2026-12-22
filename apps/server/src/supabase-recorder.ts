import type { HistoryRow } from "@letter-rush/protocol";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { GameRecord, GameRecorder } from "./game-recorder";
import { historyRows } from "./history-rows";

/** Saves one `game_history` row. */
export type HistoryStore = { insert(row: HistoryRow): Promise<{ error: unknown }> };

/** The Supabase table, written with the server's secret key. Saving a row twice is a no-op. */
export function supabaseHistoryStore(client: SupabaseClient): HistoryStore {
  return {
    insert: async (row) =>
      client
        .from("game_history")
        .upsert(row, { onConflict: "user_id,room_code,started_at", ignoreDuplicates: true }),
  };
}

/**
 * Saves a finished game for its signed-in players. Each row is saved on its own,
 * so one failure (say, an account deleted mid-game) doesn't lose the others.
 */
export class SupabaseGameRecorder implements GameRecorder {
  constructor(private readonly store: HistoryStore) {}

  async record(game: GameRecord): Promise<void> {
    await Promise.all(
      historyRows(game).map(async (row) => {
        try {
          const { error } = await this.store.insert(row);
          if (error) throw error;
        } catch (error) {
          console.error(`Could not save game ${game.code} for one player:`, error);
        }
      }),
    );
  }
}
