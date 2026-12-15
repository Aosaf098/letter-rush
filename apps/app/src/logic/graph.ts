import type { RoundResults } from "@letter-rush/protocol";

export type RoundPoint = { round: number; letter: string; points: number; missed: boolean };

export type GameGraph = {
  points: RoundPoint[];
  /** Total after each round. */
  running: number[];
  total: number;
  /** The first round with the most points. */
  best: { round: number; letter: string; points: number } | null;
  perfect: number;
  missedNotes: string[];
};

/** One player's game, built from the round results the server already sent. */
export function gameGraph(rounds: readonly RoundResults[], seatId: string): GameGraph {
  const points: RoundPoint[] = rounds.map((r) => {
    const score = r.scores.find((s) => s.seatId === seatId);
    return {
      round: r.round,
      letter: r.letter,
      points: score?.total ?? 0,
      missed: score?.missed ?? true,
    };
  });
  const running: number[] = [];
  let sum = 0;
  for (const p of points) running.push((sum += p.points));
  let best: GameGraph["best"] = null;
  for (const p of points) {
    if (!best || p.points > best.points)
      best = { round: p.round, letter: p.letter, points: p.points };
  }
  return {
    points,
    running,
    total: sum,
    best,
    perfect: points.filter((p) => p.points === 40).length,
    missedNotes: points
      .filter((p) => p.missed)
      .map((p) => `Round ${p.round} (${p.letter}): you were disconnected, so it scored 0.`),
  };
}
