import type {
  Category,
  GameSettings,
  PlayerRoundScore,
  SettingsProblem,
  Standing,
} from "@letter-rush/game-core";

/**
 * Messages between the game server and the app. Types and limits only, no logic.
 *
 * A player ID is the secret that takes a seat back, so it never appears in a
 * message to other players. Messages name players by seat ID ("s1", "s2"...),
 * which is fixed for a seat for the life of the room.
 */

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 8;
/** Countdown started by the first player to press Done. */
export const COUNTDOWN_SECONDS = 10;
/** Answers still arriving this long after a round's end are accepted (network delay). */
export const ANSWER_GRACE_MS = 1000;
/** A disconnected player keeps their lobby seat this long. */
export const LOBBY_SEAT_SECONDS = 120;
/** A running game with nobody connected this long is abandoned. */
export const ABANDON_SECONDS = 120;
/** A finished room is closed this long after the game ends. */
export const FINISHED_ROOM_SECONDS = 600;
/** A finished room stays open this long after its last player disconnects. */
export const FINISHED_EMPTY_SECONDS = 120;
/** After a round's results have shown this long, any connected player can start the next round. */
export const HOST_FALLBACK_SECONDS = 60;
/** A host disconnected this long hands over to the earliest connected player. */
export const HOST_HANDOVER_SECONDS = 15;
/** A player who disconnects counts as still writing this long, so the round can't end early. */
export const DISCONNECT_GRACE_SECONDS = 5;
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
  | "not-in-room"
  /** This account already holds a seat in the room (on another device). */
  | "account-in-room"
  /** The sign-in token sent with create/join didn't verify. */
  | "signed-out"
  /** Too many messages from this connection; the request was not handled. */
  | "rate-limited";

export type Failure = { ok: false; error: ErrorCode; problems?: SettingsProblem[] };
export type Ack<T extends object = object> = ({ ok: true } & T) | Failure;

export type Answers = Partial<Record<Category, string>>;

export type PublicPlayer = {
  seatId: string;
  nickname: string;
  connected: boolean;
  isHost: boolean;
};

export type RoomPhase = "lobby" | "playing" | "finished";

/** One player's round score. `sharedWith` in each answer lists seat IDs. */
export type RoundScore = Omit<PlayerRoundScore, "playerId"> & { seatId: string; missed: boolean };

export type PublicStanding = Omit<Standing, "playerId"> & { seatId: string };

/** A player in a saved game's final standings. */
export type HistoryStanding = PublicStanding & { nickname: string };

/** One of my rounds in a saved game. `sharedWith` in each answer lists seat IDs. */
export type HistoryRound = { round: number; letter: string } & Omit<RoundScore, "seatId">;

/**
 * A saved game, as one signed-in player sees it: one row in the `game_history`
 * table (supabase/migrations/0001_game_history.sql). Written only by the server.
 */
export type HistoryRow = {
  user_id: string;
  room_code: string;
  /** ISO 8601 times. */
  started_at: string;
  ended_at: string;
  settings: GameSettings;
  standings: HistoryStanding[];
  my_seat_id: string;
  my_place: number;
  my_total: number;
  rounds: HistoryRound[];
};

export type RoundResults = {
  round: number;
  letter: string;
  scores: RoundScore[];
  /** Game totals after this round, by seat ID. */
  totals: Record<string, number>;
  /** True after the last round: the host's button shows the final scoreboard. */
  last: boolean;
  /** Server time after which any connected player may press the host's button. */
  openToAllAt: number;
};

export type CurrentRound = {
  round: number;
  letter: string;
  endsAt: number;
  /** Set once someone has pressed Done. */
  countdown: { bySeatId: string; endsAt: number } | null;
  /** This player's own answers so far, and whether they pressed Done. */
  yourAnswers: Answers;
  youAreDone: boolean;
};

/** Everything a player needs on joining or rejoining. Sent only in the join/create ack. */
export type RoomSnapshot = {
  code: string;
  phase: RoomPhase;
  /** Your own seat ID. */
  you: string;
  players: PublicPlayer[];
  settings: GameSettings;
  rounds: RoundResults[];
  current: CurrentRound | null;
  standings: PublicStanding[] | null;
  serverNow: number;
  /** Set when your sign-in couldn't be checked: you play as a guest and this game isn't saved. */
  unsaved?: true;
};

type Reply<T extends object = object> = (ack: Ack<T>) => void;

export type ClientToServerEvents = {
  "room:create": (
    /** `accessToken`: the Supabase access token of a signed-in player; absent for guests. */
    req: { playerId: string; nickname: string; accessToken?: string },
    reply: Reply<{ snapshot: RoomSnapshot }>,
  ) => void;
  "room:join": (
    req: { code: string; playerId: string; nickname: string; accessToken?: string },
    reply: Reply<{ snapshot: RoomSnapshot }>,
  ) => void;
  "room:leave": (req: object, reply: Reply) => void;
  "settings:update": (req: { settings: GameSettings }, reply: Reply) => void;
  "game:start": (req: object, reply: Reply) => void;
  "round:answers": (req: { round: number; answers: Answers }, reply: Reply) => void;
  "round:done": (req: { round: number; answers: Answers }, reply: Reply) => void;
  "game:play-again": (req: object, reply: Reply<{ snapshot: RoomSnapshot }>) => void;
  /**
   * While round `round`'s results are showing: starts the next round, or after the last
   * round shows the final scoreboard. Host only until the results' `openToAllAt`.
   */
  "round:next": (req: { round: number }, reply: Reply) => void;
};

export type ServerToClientEvents = {
  "room:player-joined": (p: { player: PublicPlayer }) => void;
  "room:player-left": (p: { seatId: string }) => void;
  "room:player-connection": (p: { seatId: string; connected: boolean }) => void;
  "room:host-changed": (p: { seatId: string }) => void;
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
    bySeatId: string;
    endsAt: number;
    serverNow: number;
  }) => void;
  "round:results": (p: RoundResults) => void;
  "game:finished": (p: { standings: PublicStanding[] }) => void;
  "session:replaced": () => void;
  /** The room was closed (everyone left, abandoned, or finished long ago). */
  "room:closed": () => void;
};
