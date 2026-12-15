import type { PublicStanding } from "@letter-rush/protocol";
import { joinAnd } from "./wording";

type NameOf = (seatId: string) => string;

const winnersOf = (standings: readonly PublicStanding[]) => standings.filter((s) => s.place === 1);

/** "Lina wins", "Lina and Sam win", "Lina, Sam and Omar win". */
export function winnerLine(standings: readonly PublicStanding[], nameOf: NameOf): string {
  const winners = winnersOf(standings).map((s) => nameOf(s.seatId));
  return winners.length === 1 ? `${winners[0]} wins` : `${joinAnd(winners)} win`;
}

const LEVELS = [
  ["rounds40", 40],
  ["rounds30", 30],
  ["rounds20", 20],
] as const;

/**
 * How the winner was decided when others had the same total (docs/DESIGN.md
 * "Wording"). Null when nobody tied with the winner on total.
 */
export function tieBreakNote(standings: readonly PublicStanding[], nameOf: NameOf): string | null {
  const winners = winnersOf(standings);
  if (winners.length > 1) {
    return `${joinAnd(winners.map((w) => nameOf(w.seatId)))} tied on every tie-break, so they share the win.`;
  }
  const winner = winners[0];
  if (!winner) return null;
  const tied = standings.filter((s) => s.total === winner.total);
  const runnerUp = tied.find((s) => s.seatId !== winner.seatId);
  if (!runnerUp) return null;
  const level = LEVELS.find(([key]) => winner[key] !== runnerUp[key]);
  if (!level) return null;
  const [key, points] = level;
  const all = joinAnd(tied.map((s) => nameOf(s.seatId)));
  const scored = tied.length === 2 ? "both scored" : "all scored";
  return (
    `${all} ${scored} ${winner.total}. ` +
    `${nameOf(winner.seatId)} had more ${points}-point rounds (${winner[key]} vs ${runnerUp[key]}).`
  );
}

export function perfectRoundsText(count: number): string {
  if (count === 0) return "No perfect rounds";
  return count === 1 ? "1 perfect round" : `${count} perfect rounds`;
}

/** 1st, 2nd, 3rd, 4th, 11th, 21st. */
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen
    ? "th"
    : (({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th");
  return `${n}${suffix}`;
}
