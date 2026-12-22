import type { HistoryRound, HistoryRow, RoundResults } from "@letter-rush/protocol";
import { ordinal } from "../logic/standings";

/** A saved game as History reads it: the row plus its database ID. */
export type SavedGame = HistoryRow & { id: string };
/** The columns the History list needs. */
export type GameSummary = Pick<
  SavedGame,
  "id" | "ended_at" | "my_seat_id" | "my_place" | "my_total" | "standings"
>;

const parts = (iso: string, timeZone: string | undefined, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, ...options }).format(new Date(iso)).replace(",", "");

/** "Sat 19 Dec", in the device's time zone (or `timeZone`). */
export function dateTitle(iso: string, timeZone?: string): string {
  return parts(iso, timeZone, { weekday: "short", day: "numeric", month: "short" });
}

/** "Sat 19 Dec · 21:40". */
export function dateLabel(iso: string, timeZone?: string): string {
  const time = parts(iso, timeZone, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${dateTitle(iso, timeZone)} · ${time}`;
}

/** "1st of 5 · Won", "1st of 2 · Joint win", "3rd of 4". */
export function placeLine(game: Pick<SavedGame, "my_place" | "standings">): string {
  const base = `${ordinal(game.my_place)} of ${game.standings.length}`;
  if (game.my_place !== 1) return base;
  const winners = game.standings.filter((s) => s.place === 1).length;
  return `${base} · ${winners > 1 ? "Joint win" : "Won"}`;
}

/** "1st of 5 · 260 points". */
export function resultLine(game: Pick<SavedGame, "my_place" | "my_total" | "standings">): string {
  return `${ordinal(game.my_place)} of ${game.standings.length} · ${game.my_total} points`;
}

/** "with Lina, Omar, Priya, Tom": the other players, A to Z. */
export function othersLine(game: Pick<SavedGame, "my_seat_id" | "standings">): string {
  const others = game.standings
    .filter((s) => s.seatId !== game.my_seat_id)
    .map((s) => s.nickname)
    .sort((a, b) => a.localeCompare(b));
  return `with ${others.join(", ")}`;
}

/** "Round 3 · M · 30 points", or "Round 2 · B · Missed: 0 points". */
export function roundTitle(round: HistoryRound): string {
  const points = round.missed ? "Missed: 0 points" : `${round.total} points`;
  return `Round ${round.round} · ${round.letter} · ${points}`;
}

/** Seat ID → nickname, from the saved standings. */
export function nameOfSeat(game: Pick<SavedGame, "standings">): (seatId: string) => string {
  return (seatId) => game.standings.find((s) => s.seatId === seatId)?.nickname ?? "Player";
}

/** My saved rounds in the shape the live results use, for the graph and answer rows. */
export function roundsAsResults(game: Pick<SavedGame, "my_seat_id" | "rounds">): RoundResults[] {
  let running = 0;
  return game.rounds.map(({ round, letter, ...score }, i) => {
    running += score.total;
    return {
      round,
      letter,
      scores: [{ seatId: game.my_seat_id, ...score }],
      totals: { [game.my_seat_id]: running },
      last: i === game.rounds.length - 1,
      openToAllAt: 0,
    };
  });
}

/** A saved game's ID (a UUID). Anything else can't be one of your games. */
export function isGameId(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
