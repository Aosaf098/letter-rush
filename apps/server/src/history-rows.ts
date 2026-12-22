import type { HistoryRow } from "@letter-rush/protocol";
import type { GameRecord } from "./game-recorder";

/**
 * The `game_history` rows for a finished game: one per signed-in player, holding
 * the shared parts (date, settings, standings with nicknames) and that player's
 * own rounds. No player IDs and no other player's answers.
 */
export function historyRows(game: GameRecord): HistoryRow[] {
  const nicknames = new Map(game.players.map((p) => [p.seatId, p.nickname]));
  const standings = game.standings.map((s) => ({ ...s, nickname: nicknames.get(s.seatId) ?? "" }));
  return game.players.flatMap((player) => {
    if (player.userId === undefined) return [];
    const mine = game.standings.find((s) => s.seatId === player.seatId);
    return [
      {
        user_id: player.userId,
        room_code: game.code,
        started_at: new Date(game.startedAt).toISOString(),
        ended_at: new Date(game.endedAt).toISOString(),
        settings: game.settings,
        standings,
        my_seat_id: player.seatId,
        my_place: mine?.place ?? 0,
        my_total: mine?.total ?? 0,
        rounds: game.rounds.map((r) => {
          const score = r.scores.find((s) => s.seatId === player.seatId);
          return {
            round: r.round,
            letter: r.letter,
            total: score?.total ?? 0,
            missed: score?.missed ?? true,
            answers: score?.answers ?? {},
          };
        }),
      },
    ];
  });
}
