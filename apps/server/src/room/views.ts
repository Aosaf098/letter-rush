import type { GameSettings } from "@letter-rush/game-core";
import type {
  Answers,
  CurrentRound,
  PublicPlayer,
  RoomPhase,
  RoomSnapshot,
  RoundResults,
} from "@letter-rush/protocol";
import type { Standing } from "@letter-rush/game-core";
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
  rounds: readonly RoundResults[];
  current: CurrentRound | null;
  standings: readonly Standing[] | null;
  now: number;
};

type OpenRoundState = {
  round: number;
  letter: string;
  endsAt: number;
  countdown: { byPlayerId: string; endsAt: number } | null;
  answers: ReadonlyMap<string, Answers>;
  done: ReadonlySet<string>;
};

/** The open round as one player may see it: only their own answers. */
export function currentRoundView(round: OpenRoundState, playerId: string): CurrentRound {
  return {
    round: round.round,
    letter: round.letter,
    endsAt: round.endsAt,
    countdown: round.countdown ? { ...round.countdown } : null,
    yourAnswers: { ...(round.answers.get(playerId) ?? {}) },
    youAreDone: round.done.has(playerId),
  };
}

export function toSnapshot(input: SnapshotInput): RoomSnapshot {
  return {
    code: input.code,
    phase: input.phase,
    you: input.you,
    players: input.seats.map((s) => publicPlayer(s, input.hostId)),
    settings: { ...input.settings, categories: [...input.settings.categories] },
    rounds: [...input.rounds],
    current: input.current,
    standings: input.standings ? [...input.standings] : null,
    serverNow: input.now,
  };
}
