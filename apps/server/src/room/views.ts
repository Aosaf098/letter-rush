import type { GameSettings } from "@letter-rush/game-core";
import type { PublicPlayer, RoomPhase, RoomSnapshot } from "@letter-rush/protocol";
import type { Seat } from "./seats";

/** Builds what clients see. Never includes other players' answers for an open round. */

export function publicPlayer(seat: Seat, hostId: string | undefined): PublicPlayer {
  return {
    playerId: seat.playerId,
    nickname: seat.nickname,
    connected: seat.connected,
    isHost: seat.playerId === hostId,
  };
}

export type SnapshotInput = {
  code: string;
  phase: RoomPhase;
  you: string;
  seats: readonly Seat[];
  hostId: string | undefined;
  settings: GameSettings;
  now: number;
};

export function toSnapshot(input: SnapshotInput): RoomSnapshot {
  return {
    code: input.code,
    phase: input.phase,
    you: input.you,
    players: input.seats.map((s) => publicPlayer(s, input.hostId)),
    settings: { ...input.settings, categories: [...input.settings.categories] },
    rounds: [],
    current: null,
    standings: null,
    serverNow: input.now,
  };
}
