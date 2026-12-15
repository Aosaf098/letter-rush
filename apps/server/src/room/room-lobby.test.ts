import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { id, makeLists, makeRoom, seat, sid } from "./test-helpers";

const DEFAULTS = {
  rounds: 10,
  timerSeconds: 60,
  mode: "lenient",
  categories: ["name", "country", "flower", "fruit"],
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Room lobby", () => {
  it("starts in the lobby with the default settings", () => {
    const { room } = makeRoom();
    seat(room, 1);
    expect(room.phase).toBe("lobby");
    expect(room.snapshot(id(1)).settings).toEqual(DEFAULTS);
  });

  it("join answers with a snapshot and tells everyone", () => {
    const { room, outbox } = makeRoom();
    seat(room, 1);
    const result = room.join(id(2), "P2");
    expect(result.ok && result.snapshot.players.map((p) => p.seatId)).toEqual([sid(1), sid(2)]);
    expect(result.ok && result.snapshot.you).toBe(sid(2));
    expect(outbox.last("room:player-joined").player).toEqual({
      seatId: sid(2),
      nickname: "P2",
      connected: true,
      isHost: false,
    });
  });

  it("rejects a bad player ID or nickname", () => {
    const { room } = makeRoom();
    expect(room.join("bad", "P1")).toEqual({ ok: false, error: "bad-input" });
    expect(room.join(id(1), "")).toEqual({ ok: false, error: "bad-input" });
  });

  it("passes on room-full and nickname-taken", () => {
    const { room } = makeRoom();
    seat(room, 8);
    expect(room.join(id(9), "P9")).toEqual({ ok: false, error: "room-full" });
    const small = makeRoom().room;
    seat(small, 1);
    expect(small.join(id(2), "p1")).toEqual({ ok: false, error: "nickname-taken" });
  });

  it("only the host can change settings or start", () => {
    const { room } = makeRoom();
    seat(room, 4);
    expect(room.updateSettings(id(2), { ...DEFAULTS, rounds: 5 })).toEqual({
      ok: false,
      error: "not-host",
    });
    expect(room.start(id(2))).toEqual({ ok: false, error: "not-host" });
  });

  it("a settings change is stored and sent to everyone", () => {
    const { room, outbox } = makeRoom();
    seat(room, 2);
    const next = { ...DEFAULTS, rounds: 5, mode: "strict" };
    expect(room.updateSettings(id(1), next)).toEqual({ ok: true });
    expect(outbox.last("settings:changed").settings).toEqual(next);
    expect(room.snapshot(id(2)).settings).toEqual(next);
  });

  it("rejects malformed settings, including repeated categories", () => {
    const { room } = makeRoom();
    seat(room, 1);
    const repeated = { ...DEFAULTS, categories: ["name", "name", "fruit", "flower"] };
    expect(room.updateSettings(id(1), repeated)).toEqual({ ok: false, error: "bad-input" });
    expect(room.updateSettings(id(1), "nonsense")).toEqual({ ok: false, error: "bad-input" });
  });

  it("start needs 4 connected players", () => {
    const { room } = makeRoom();
    seat(room, 3);
    expect(room.start(id(1))).toEqual({ ok: false, error: "not-enough-players" });
    room.join(id(4), "P4");
    room.disconnect(id(4));
    expect(room.start(id(1))).toEqual({ ok: false, error: "not-enough-players" });
  });

  it("start rejects bad settings with validateSettings problems", () => {
    const { room } = makeRoom();
    seat(room, 4);
    room.updateSettings(id(1), { ...DEFAULTS, categories: ["name", "country", "fruit"] });
    expect(room.start(id(1))).toEqual({
      ok: false,
      error: "bad-settings",
      problems: [{ code: "categories-count" }],
    });
    expect(room.phase).toBe("lobby");
  });

  it("start rejects settings with fewer usable letters than rounds", () => {
    const { room } = makeRoom({ lists: makeLists(["A", "B", "C", "D"]) });
    seat(room, 4);
    room.updateSettings(id(1), { ...DEFAULTS, rounds: 5 });
    expect(room.start(id(1))).toEqual({
      ok: false,
      error: "bad-settings",
      problems: [{ code: "not-enough-letters" }],
    });
  });

  it("starts the game, then refuses a second start and settings changes", () => {
    const { room } = makeRoom();
    seat(room, 4);
    expect(room.start(id(1))).toEqual({ ok: true });
    expect(room.phase).toBe("playing");
    expect(room.start(id(1))).toEqual({ ok: false, error: "wrong-phase" });
    expect(room.updateSettings(id(1), DEFAULTS)).toEqual({ ok: false, error: "wrong-phase" });
  });

  it("refuses new players once the game is running", () => {
    const { room } = makeRoom();
    seat(room, 4);
    room.start(id(1));
    expect(room.join(id(5), "P5")).toEqual({ ok: false, error: "game-running" });
  });

  it("leaving tells everyone and passes on the host", () => {
    const { room, outbox } = makeRoom();
    seat(room, 3);
    room.leave(id(1));
    expect(outbox.last("room:player-left")).toEqual({ seatId: sid(1) });
    expect(outbox.last("room:host-changed")).toEqual({ seatId: sid(2) });
  });

  it("closes the room when the last player leaves the lobby", () => {
    const { room, onClose } = makeRoom();
    seat(room, 2);
    room.leave(id(1));
    expect(onClose).not.toHaveBeenCalled();
    room.leave(id(2));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
