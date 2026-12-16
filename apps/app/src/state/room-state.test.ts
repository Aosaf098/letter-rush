import type { RoomSnapshot, RoundResults } from "@letter-rush/protocol";
import { describe, expect, it } from "vitest";
import { applyEvent, fromSnapshot, withDone, type RoomState } from "./room-state";

const SETTINGS = {
  rounds: 5,
  timerSeconds: 60,
  mode: "lenient" as const,
  categories: ["name", "country", "fruit", "animal"] as const,
};

function lobby(): RoomState {
  const snapshot: RoomSnapshot = {
    code: "K7M2Q",
    phase: "lobby",
    you: "s2",
    players: [
      { seatId: "s1", nickname: "Sam", connected: true, isHost: true },
      { seatId: "s2", nickname: "Lina", connected: true, isHost: false },
    ],
    settings: { ...SETTINGS, categories: [...SETTINGS.categories] },
    rounds: [],
    current: null,
    standings: null,
    serverNow: 5_000,
  };
  return fromSnapshot(snapshot, 4_000);
}

const results = (round: number): RoundResults => ({
  round,
  letter: "A",
  scores: [],
  totals: { s1: 10 * round },
  last: false,
  openToAllAt: 0,
});

describe("room state", () => {
  it("starts from the snapshot, with the clock offset", () => {
    expect(lobby().offset).toBe(1_000);
  });

  it("players join, leave, drop and come back", () => {
    let s = lobby();
    s = applyEvent(
      s,
      {
        type: "room:player-joined",
        payload: { player: { seatId: "s3", nickname: "Omar", connected: true, isHost: false } },
      },
      0,
    );
    s = applyEvent(
      s,
      {
        type: "room:player-joined",
        payload: { player: { seatId: "s3", nickname: "Omar", connected: true, isHost: false } },
      },
      0,
    );
    expect(s.snapshot.players.map((p) => p.seatId)).toEqual(["s1", "s2", "s3"]);
    s = applyEvent(
      s,
      { type: "room:player-connection", payload: { seatId: "s3", connected: false } },
      0,
    );
    expect(s.snapshot.players[2]!.connected).toBe(false);
    s = applyEvent(s, { type: "room:player-left", payload: { seatId: "s1" } }, 0);
    s = applyEvent(s, { type: "room:host-changed", payload: { seatId: "s2" } }, 0);
    expect(s.snapshot.players.map((p) => [p.seatId, p.isHost])).toEqual([
      ["s2", true],
      ["s3", false],
    ]);
  });

  it("settings change", () => {
    const s = applyEvent(
      lobby(),
      {
        type: "settings:changed",
        payload: { settings: { ...SETTINGS, categories: ["name"], rounds: 10 } },
      },
      0,
    );
    expect(s.snapshot.settings.rounds).toBe(10);
  });

  it("a round starts, a countdown begins, results arrive once", () => {
    let s = applyEvent(
      lobby(),
      {
        type: "round:started",
        payload: { round: 1, letter: "M", endsAt: 70_000, serverNow: 10_000 },
      },
      8_000,
    );
    expect(s.snapshot.phase).toBe("playing");
    expect(s.offset).toBe(2_000);
    expect(s.snapshot.current).toEqual({
      round: 1,
      letter: "M",
      endsAt: 70_000,
      countdown: null,
      yourAnswers: {},
      youAreDone: false,
    });
    s = applyEvent(
      s,
      {
        type: "round:countdown",
        payload: { round: 1, bySeatId: "s1", endsAt: 20_000, serverNow: 10_500 },
      },
      8_400,
    );
    expect(s.snapshot.current!.countdown).toEqual({ bySeatId: "s1", endsAt: 20_000 });
    expect(s.offset).toBe(2_100);
    s = applyEvent(s, { type: "round:results", payload: results(1) }, 0);
    s = applyEvent(s, { type: "round:results", payload: results(1) }, 0);
    expect(s.snapshot.rounds).toHaveLength(1);
    expect(s.snapshot.current).toBeNull();
  });

  it("a countdown for another round is ignored", () => {
    let s = applyEvent(
      lobby(),
      { type: "round:started", payload: { round: 2, letter: "M", endsAt: 9, serverNow: 1 } },
      1,
    );
    s = applyEvent(
      s,
      { type: "round:countdown", payload: { round: 1, bySeatId: "s1", endsAt: 5, serverNow: 1 } },
      1,
    );
    expect(s.snapshot.current!.countdown).toBeNull();
  });

  it("Done locks your answers in the state", () => {
    let s = applyEvent(
      lobby(),
      { type: "round:started", payload: { round: 1, letter: "M", endsAt: 9, serverNow: 1 } },
      1,
    );
    s = withDone(s, { name: "Maya" });
    expect(s.snapshot.current).toMatchObject({ youAreDone: true, yourAnswers: { name: "Maya" } });
  });

  it("the game finishes, then play again goes back to the lobby", () => {
    let s = applyEvent(lobby(), { type: "round:results", payload: results(1) }, 0);
    const standings = [
      { seatId: "s1", total: 10, rounds40: 0, rounds30: 0, rounds20: 0, place: 1, winner: true },
    ];
    s = applyEvent(s, { type: "game:finished", payload: { standings } }, 0);
    expect(s.snapshot.phase).toBe("finished");
    expect(s.snapshot.standings).toEqual(standings);
    s = applyEvent(
      s,
      {
        type: "room:lobby",
        payload: { players: s.snapshot.players, settings: s.snapshot.settings },
      },
      0,
    );
    expect(s.snapshot).toMatchObject({
      phase: "lobby",
      rounds: [],
      current: null,
      standings: null,
    });
  });
});
