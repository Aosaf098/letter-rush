import { describe, expect, it } from "vitest";
import { percentile, stepVerdict } from "./stats";

describe("percentile", () => {
  it("picks the nearest-rank value", () => {
    const values = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(percentile(values, 50)).toBe(50);
    expect(percentile(values, 95)).toBe(95);
    expect(percentile([7], 95)).toBe(7);
  });

  it("is 0 with no samples", () => {
    expect(percentile([], 95)).toBe(0);
  });
});

describe("stepVerdict", () => {
  const ok = { p95: 120, errors: 0, disconnects: 0 };
  it("carries on while p95 is at most 500 ms and nothing failed", () => {
    expect(stepVerdict(ok)).toBe("ok");
    expect(stepVerdict({ ...ok, p95: 500 })).toBe("ok");
  });

  it("stops on slow answers, errors or dropped connections", () => {
    expect(stepVerdict({ ...ok, p95: 501 })).toBe("slow");
    expect(stepVerdict({ ...ok, errors: 1 })).toBe("errors");
    expect(stepVerdict({ ...ok, disconnects: 1 })).toBe("errors");
  });
});
