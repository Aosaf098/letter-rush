import type {
  Category,
  GameSettings,
  PlayerRoundScore,
  SettingsProblem,
  Standing,
} from "@letter-rush/game-core";

/** Messages between the game server and the app. Types and limits only, no logic. */

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 8;
/** Countdown started by the first player to press Done. */
export const COUNTDOWN_SECONDS = 10;
/** Answers still arriving this long after a round's end are accepted (network delay). */
export const ANSWER_GRACE_MS = 1000;
/** How long round results are shown before the next round (or the final scoreboard). */
export const RESULTS_SECONDS = 10;
/** A disconnected player keeps their lobby seat this long. */
export const LOBBY_SEAT_SECONDS = 120;
/** A running game with nobody connected this long is abandoned. */
export const ABANDON_SECONDS = 120;
/** A finished room is closed this long after the game ends. */
export const FINISHED_ROOM_SECONDS = 600;
export const NICKNAME_MAX = 16;
export const ANSWER_MAX = 40;
export const PLAYER_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
/** Room code characters: no 0/O and no 1/I/L. */
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 5;
/** Longest code with a future server or region prefix. */
export const ROOM_CODE_MAX_LENGTH = 8;

export type ErrorCode =
  | "bad-input"
  | "room-not-found"
  | "room-full"
  | "game-running"
  | "game-finished"
  | "nickname-taken"
  | "not-host"
  | "wrong-phase"
  | "not-enough-players"
  | "bad-settings"
  | "wrong-round"
  | "round-closed"
  | "not-all-filled"
  | "already-in-room"
  | "not-in-room";

export type Failure = { ok: false; error: ErrorCode; problems?: SettingsProblem[] };
export type Ack<T extends object = object> = ({ ok: true } & T) | Failure;

export type Answers = Partial<Record<Category, string>>;

export type PublicPlayer = {
  playerId: string;
  nickname: string;
  connected: boolean;
  isHost: boolean;
};

export type RoomPhase = "lobby" | "playing" | "finished";

export type RoundScore = PlayerRoundScore & { missed: boolean };

export type RoundResults = {
  round: number;
  letter: string;
  scores: RoundScore[];
  /** Game totals after this round, by player ID. */
  totals: Record<string, number>;
  /** Server time when the next round (or the final scoreboard) starts. */
  nextAt: number;
  last: boolean;
};

export type CurrentRound = {
  round: number;
  letter: string;
  endsAt: number;
  /** Set once someone has pressed Done. */
  countdown: { byPlayerId: string; endsAt: number } | null;
  /** This player's own answers so far, and whether they pressed Done. */
  yourAnswers: Answers;
  youAreDone: boolean;
};

/** Everything a player needs on joining or rejoining. Sent only in the join/create ack. */
export type RoomSnapshot = {
  code: string;
  phase: RoomPhase;
  you: string;
  players: PublicPlayer[];
  settings: GameSettings;
  rounds: RoundResults[];
  current: CurrentRound | null;
  standings: Standing[] | null;
  serverNow: number;
};

type Reply<T extends object = object> = (ack: Ack<T>) => void;

export type ClientToServerEvents = {
  "room:create": (
    req: { playerId: string; nickname: string },
    reply: Reply<{ snapshot: RoomSnapshot }>,
  ) => void;
  "room:join": (
    req: { code: string; playerId: string; nickname: string },
    reply: Reply<{ snapshot: RoomSnapshot }>,
  ) => void;
  "room:leave": (req: object, reply: Reply) => void;
  "settings:update": (req: { settings: GameSettings }, reply: Reply) => void;
  "game:start": (req: object, reply: Reply) => void;
  "round:answers": (req: { round: number; answers: Answers }, reply: Reply) => void;
  "round:done": (req: { round: number; answers: Answers }, reply: Reply) => void;
  "game:play-again": (req: object, reply: Reply<{ snapshot: RoomSnapshot }>) => void;
};

export type ServerToClientEvents = {
  "room:player-joined": (p: { player: PublicPlayer }) => void;
  "room:player-left": (p: { playerId: string }) => void;
  "room:player-connection": (p: { playerId: string; connected: boolean }) => void;
  "room:host-changed": (p: { playerId: string }) => void;
  "room:lobby": (p: { players: PublicPlayer[]; settings: GameSettings }) => void;
  "settings:changed": (p: { settings: GameSettings }) => void;
  "round:started": (p: {
    round: number;
    letter: string;
    endsAt: number;
    serverNow: number;
  }) => void;
  "round:countdown": (p: {
    round: number;
    byPlayerId: string;
    endsAt: number;
    serverNow: number;
  }) => void;
  "round:results": (p: RoundResults) => void;
  "game:finished": (p: { standings: Standing[] }) => void;
  "session:replaced": () => void;
  /** The room was closed (everyone left, abandoned, or finished long ago). */
  "room:closed": () => void;
};
