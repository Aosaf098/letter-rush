import type { HistoryRow } from "@letter-rush/protocol";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameRecord } from "./game-recorder";
import { SupabaseGameRecorder } from "./supabase-recorder";

const game = (userIds: (string | undefined)[]): GameRecord => ({
  code: "K7M2Q",
  startedAt: 1,
  endedAt: 2,
  settings: {
    rounds: 5,
    timerSeconds: 45,
    mode: "strict",
    categories: ["name", "country", "flower", "fruit"],
  },
  players: userIds.map((userId, i) => ({
    playerId: `player-${i + 1}`,
    seatId: `s${i + 1}`,
    nickname: `P${i + 1}`,
    ...(userId && { userId }),
  })),
  rounds: [],
  standings: userIds.map((_, i) => ({
    seatId: `s${i + 1}`,
    total: 0,
    rounds40: 0,
    rounds30: 0,
    rounds20: 0,
    place: 1,
    winner: true,
  })),
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SupabaseGameRecorder", () => {
  it("saves each signed-in player's row", async () => {
    const saved: HistoryRow[] = [];
    const recorder = new SupabaseGameRecorder({
      insert: async (row) => {
        saved.push(row);
        return { error: null };
      },
    });
    await recorder.record(game(["u1", undefined, "u3"]));
    expect(saved.map((r) => r.user_id)).toEqual(["u1", "u3"]);
  });

  it("one failed row doesn't stop the others, and record still resolves", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const saved: string[] = [];
    const recorder = new SupabaseGameRecorder({
      insert: async (row) => {
        if (row.user_id === "u1") return { error: { message: "violates foreign key" } };
        if (row.user_id === "u2") throw new Error("network down");
        saved.push(row.user_id);
        return { error: null };
      },
    });
    await expect(recorder.record(game(["u1", "u2", "u3"]))).resolves.toBeUndefined();
    expect(saved).toEqual(["u3"]);
    expect(log).toHaveBeenCalledTimes(2);
  });

  it("a game with no signed-in players makes no database call", async () => {
    const insert = vi.fn();
    await new SupabaseGameRecorder({ insert }).record(game([undefined, undefined]));
    expect(insert).not.toHaveBeenCalled();
  });
});
