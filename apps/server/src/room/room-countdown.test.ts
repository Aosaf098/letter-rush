import type { GameSettings } from "@letter-rush/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answersFor, FOUR, id, makeRoom, seat, sid } from "./test-helpers";

const SETTINGS: GameSettings = { rounds: 5, timerSeconds: 60, mode: "lenient", categories: FOUR };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  vi.useRealTimers();
});

function startGame() {
  const made = makeRoom();
  seat(made.room, 4);
  made.room.updateSettings(id(1), SETTINGS);
  const t0 = Date.now();
  made.room.start(id(1));
  return { ...made, t0 };
}

describe("Done and the 10-second countdown", () => {
  it("the first Done starts a 10-second countdown for everyone", async () => {
    const { room, outbox, t0 } = startGame();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(room.done(id(2), 1, answersFor("A"))).toEqual({ ok: true });
    expect(outbox.of("round:countdown")).toEqual([
      { round: 1, bySeatId: sid(2), endsAt: t0 + 15_000, serverNow: t0 + 5_000 },
    ]);
    await vi.advanceTimersByTimeAsync(10_000 + 999);
    expect(outbox.of("round:results")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(outbox.of("round:results")).toHaveLength(1);
  });

  it("the countdown never runs past the round timer", async () => {
    const { room, outbox, t0 } = startGame();
    await vi.advanceTimersByTimeAsync(55_000);
    room.done(id(1), 1, answersFor("A"));
    expect(outbox.last("round:countdown").endsAt).toBe(t0 + 60_000);
    await vi.advanceTimersByTimeAsync(5_000 + 1_000);
    expect(outbox.of("round:results")).toHaveLength(1);
  });

  it("Done needs every chosen category filled in, but still saves the answers", async () => {
    const { room, outbox } = startGame();
    const missingFruit = { ...answersFor("A"), fruit: "   " };
    expect(room.done(id(1), 1, missingFruit)).toEqual({ ok: false, error: "not-all-filled" });
    expect(outbox.of("round:countdown")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(61_000);
    expect(outbox.last("round:results").scores[0]!.total).toBe(30);
  });

  it("an answer for a category the game doesn't use doesn't count as filled", () => {
    const { room } = startGame();
    const withAnimal = { ...answersFor("A", ["name", "country", "flower"]), animal: "A animal" };
    expect(room.done(id(1), 1, withAnimal)).toEqual({ ok: false, error: "not-all-filled" });
  });

  it("a later Done doesn't restart the countdown", async () => {
    const { room, outbox, t0 } = startGame();
    room.done(id(1), 1, answersFor("A"));
    await vi.advanceTimersByTimeAsync(4_000);
    expect(room.done(id(2), 1, answersFor("A", FOUR, " two"))).toEqual({ ok: true });
    expect(outbox.of("round:countdown")).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(t0 + 11_000 - Date.now());
    expect(outbox.of("round:results")).toHaveLength(1);
  });

  it("Done locks the player's answers", async () => {
    const { room, outbox } = startGame();
    room.done(id(1), 1, answersFor("A"));
    expect(room.submitAnswers(id(1), 1, { name: "" })).toEqual({
      ok: false,
      error: "round-closed",
    });
    expect(room.done(id(1), 1, answersFor("A"))).toEqual({ ok: false, error: "round-closed" });
    await vi.advanceTimersByTimeAsync(11_000);
    expect(outbox.last("round:results").scores[0]!.answers.name!.text).toBe("A name");
  });

  it("the round ends at once when every connected player is Done", async () => {
    const { room, outbox } = startGame();
    room.done(id(1), 1, answersFor("A"));
    room.done(id(2), 1, answersFor("A", FOUR, " two"));
    room.disconnect(id(3));
    await vi.advanceTimersByTimeAsync(5_000);
    expect(outbox.of("round:results")).toHaveLength(0);
    room.done(id(4), 1, answersFor("A"));
    expect(outbox.of("round:results")).toHaveLength(1);
  });

  it("a player who just disconnected counts as still writing for 5 seconds", async () => {
    const { room, outbox } = startGame();
    for (const n of [1, 2, 3]) room.done(id(n), 1, answersFor("A"));
    room.disconnect(id(4));
    await vi.advanceTimersByTimeAsync(4_999);
    expect(outbox.of("round:results")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(outbox.of("round:results")).toHaveLength(1);
    expect(outbox.last("round:results").scores[3]).toMatchObject({ total: 0, missed: true });
  });

  it("the round doesn't end early while a disconnected player is in their 5 seconds", async () => {
    const { room, outbox } = startGame();
    room.disconnect(id(4));
    await vi.advanceTimersByTimeAsync(1_000);
    for (const n of [1, 2, 3]) room.done(id(n), 1, answersFor("A"));
    expect(outbox.of("round:results")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(4_000);
    expect(outbox.of("round:results")).toHaveLength(1);
  });

  it("a player back within 5 seconds keeps the round open until they are Done", async () => {
    const { room, outbox } = startGame();
    for (const n of [1, 2, 3]) room.done(id(n), 1, answersFor("A"));
    room.disconnect(id(4));
    await vi.advanceTimersByTimeAsync(2_000);
    room.join(id(4), "P4");
    await vi.advanceTimersByTimeAsync(5_000);
    expect(outbox.of("round:results")).toHaveLength(0);
    room.done(id(4), 1, answersFor("A", FOUR, " two"));
    expect(outbox.last("round:results").scores[3]).toMatchObject({ total: 40, missed: false });
  });
});
