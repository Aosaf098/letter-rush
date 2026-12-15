export type Standing = {
  playerId: string;
  total: number;
  rounds40: number;
  rounds30: number;
  rounds20: number;
  place: number;
  winner: boolean;
};

type Tally = Omit<Standing, "place" | "winner">;

const count = (totals: readonly number[], points: number): number =>
  totals.filter((t) => t === points).length;

const compare = (a: Tally, b: Tally): number =>
  b.total - a.total ||
  b.rounds40 - a.rounds40 ||
  b.rounds30 - a.rounds30 ||
  b.rounds20 - a.rounds20;

/**
 * Ranks players best first. Ties on total, then on the number of 40, 30 and 20
 * point rounds, share a place (1, 1, 3) and keep their input order.
 * `roundTotals` holds each player's round totals in round order (0 if missed).
 */
export function rankPlayers(roundTotals: Readonly<Record<string, readonly number[]>>): Standing[] {
  const tallies: Tally[] = Object.entries(roundTotals).map(([playerId, totals]) => ({
    playerId,
    total: totals.reduce((sum, t) => sum + t, 0),
    rounds40: count(totals, 40),
    rounds30: count(totals, 30),
    rounds20: count(totals, 20),
  }));
  const sorted = [...tallies].sort(compare);
  return sorted.map((tally) => {
    const place = 1 + sorted.filter((other) => compare(other, tally) < 0).length;
    return { ...tally, place, winner: place === 1 };
  });
}
