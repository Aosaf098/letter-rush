/** Slowest acceptable reply (95th percentile) before a step counts as slow. */
export const MAX_P95_MS = 500;

/** Nearest-rank percentile of `values` (0 with no samples). */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1] as number;
}

/** Whether the load test can add more rooms after a step. */
export function stepVerdict(s: {
  p95: number;
  errors: number;
  disconnects: number;
}): "ok" | "slow" | "errors" {
  if (s.errors > 0 || s.disconnects > 0) return "errors";
  return s.p95 > MAX_P95_MS ? "slow" : "ok";
}
