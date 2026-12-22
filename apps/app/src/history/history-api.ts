import { supabase } from "../auth/supabase";
import { isGameId, type GameSummary, type SavedGame } from "./history-model";

const SUMMARY = "id, ended_at, my_seat_id, my_place, my_total, standings";
/** History lists this many games, newest first. */
export const HISTORY_LIMIT = 100;

/** My saved games, newest first. Row-level security returns only my own rows. */
export async function listGames(): Promise<GameSummary[] | "offline"> {
  const client = supabase();
  if (!client) return [];
  try {
    const { data, error } = await client
      .from("game_history")
      .select(SUMMARY)
      .order("ended_at", { ascending: false })
      .limit(HISTORY_LIMIT);
    return error ? "offline" : (data as GameSummary[]);
  } catch {
    return "offline";
  }
}

/** One of my saved games, or null if it isn't in my history. */
export async function loadGame(id: string): Promise<SavedGame | null | "offline"> {
  const client = supabase();
  if (!client || !isGameId(id)) return null;
  try {
    const { data, error } = await client
      .from("game_history")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return error ? "offline" : ((data as SavedGame | null) ?? null);
  } catch {
    return "offline";
  }
}
