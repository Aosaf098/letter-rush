import type { Answers, RoomSnapshot, ServerToClientEvents } from "@letter-rush/protocol";
import { offsetFrom } from "../logic/clock";

/** What the app knows about its room: the server's snapshot, kept up to date by events. */
export type RoomState = {
  snapshot: RoomSnapshot;
  /** Server clock minus device clock, in ms. */
  offset: number;
  /** Goes up with every fresh snapshot (join, rejoin, play again), so screens can start over from it. */
  epoch: number;
};

export type ServerEvent = {
  [E in keyof ServerToClientEvents]: {
    type: E;
    payload: Parameters<ServerToClientEvents[E]>[0];
  };
}[keyof ServerToClientEvents];

export function fromSnapshot(snapshot: RoomSnapshot, localNow: number, epoch = 0): RoomState {
  return { snapshot, offset: offsetFrom(snapshot.serverNow, localNow), epoch };
}

/** Applies one server event. Pure: returns a new state. */
export function applyEvent(state: RoomState, event: ServerEvent, localNow: number): RoomState {
  const s = state.snapshot;
  const next = (snapshot: Partial<RoomSnapshot>, offset = state.offset): RoomState => ({
    ...state,
    snapshot: { ...s, ...snapshot },
    offset,
  });

  switch (event.type) {
    case "room:player-joined": {
      const { player } = event.payload;
      if (s.players.some((p) => p.seatId === player.seatId)) return state;
      return next({ players: [...s.players, player] });
    }
    case "room:player-left":
      return next({ players: s.players.filter((p) => p.seatId !== event.payload.seatId) });
    case "room:player-connection":
      return next({
        players: s.players.map((p) =>
          p.seatId === event.payload.seatId ? { ...p, connected: event.payload.connected } : p,
        ),
      });
    case "room:host-changed":
      return next({
        players: s.players.map((p) => ({ ...p, isHost: p.seatId === event.payload.seatId })),
      });
    case "room:lobby":
      return next({
        phase: "lobby",
        players: event.payload.players,
        settings: event.payload.settings,
        rounds: [],
        current: null,
        standings: null,
      });
    case "settings:changed":
      return next({ settings: event.payload.settings });
    case "round:started": {
      const { round, letter, endsAt, serverNow } = event.payload;
      return next(
        {
          phase: "playing",
          current: { round, letter, endsAt, countdown: null, yourAnswers: {}, youAreDone: false },
        },
        offsetFrom(serverNow, localNow),
      );
    }
    case "round:countdown": {
      const { round, bySeatId, endsAt, serverNow } = event.payload;
      if (!s.current || s.current.round !== round) return state;
      return next(
        { current: { ...s.current, countdown: { bySeatId, endsAt } } },
        offsetFrom(serverNow, localNow),
      );
    }
    case "round:results": {
      const results = event.payload;
      if (s.rounds.some((r) => r.round === results.round)) return state;
      return next({ rounds: [...s.rounds, results], current: null });
    }
    case "game:finished":
      return next({ phase: "finished", standings: event.payload.standings, current: null });
    case "session:replaced":
    case "room:closed":
      return state;
  }
}

/** After this player's Done was accepted: their answers are locked. */
export function withDone(state: RoomState, answers: Answers): RoomState {
  const current = state.snapshot.current;
  if (!current) return state;
  return {
    ...state,
    snapshot: {
      ...state.snapshot,
      current: { ...current, yourAnswers: answers, youAreDone: true },
    },
  };
}
