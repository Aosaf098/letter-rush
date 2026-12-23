import type { Answers, ErrorCode, RoomSnapshot, ServerToClientEvents } from "@letter-rush/protocol";
import type { GameSettings } from "@letter-rush/game-core";
import type { Identity } from "../identity";
import {
  applyEvent,
  fromSnapshot,
  withDone,
  type RoomState,
  type ServerEvent,
} from "../state/room-state";

/** The parts of a Socket.IO client socket this module uses (a fake in tests). */
export type SocketLike = {
  readonly connected: boolean;
  on(event: string, fn: (...args: never[]) => void): void;
  emit(event: string, payload: unknown, ack: (response: unknown) => void): void;
  connect(): void;
  disconnect(): void;
};

/** Server error codes, plus "offline" when the request couldn't reach the server. */
export type AppError = ErrorCode | "offline";
export type Result<T extends object = object> = ({ ok: true } & T) | { ok: false; error: AppError };

export type Status = "idle" | "connecting" | "connected" | "reconnecting";
export type KickReason = "closed" | "replaced" | "gone";

export type Connection = {
  state(): RoomState | null;
  create(nickname: string): Promise<Result>;
  join(code: string, nickname: string): Promise<Result>;
  leave(): Promise<void>;
  updateSettings(settings: GameSettings): Promise<Result>;
  start(): Promise<Result>;
  /** Sends answers 300 ms after the last change (only the latest). */
  sendAnswers(round: number, answers: Answers): void;
  /** Sends waiting answers now (call when the round's time is up). */
  flush(): void;
  done(round: number, answers: Answers): Promise<Result>;
  playAgain(): Promise<Result>;
  /** Host only: start the round after `round` (or show the final scores after the last). */
  nextRound(round: number): Promise<Result>;
  /** Try to reconnect now (Reconnecting screen). */
  retry(): void;
};

const REQUEST_TIMEOUT_MS = 8_000;
const ANSWER_DEBOUNCE_MS = 300;
const SERVER_EVENTS: readonly (keyof ServerToClientEvents)[] = [
  "room:player-joined",
  "room:player-left",
  "room:player-connection",
  "room:host-changed",
  "room:lobby",
  "settings:changed",
  "round:started",
  "round:countdown",
  "round:results",
  "game:finished",
];

/**
 * The app's link to the game server. Keeps the room state, rejoins the stored
 * room after every reconnect, and sends answers. The player ID goes only to
 * the server, in create and join requests.
 */
export function createConnection(deps: {
  socket: SocketLike;
  identity: Identity;
  onState: (state: RoomState | null) => void;
  onStatus: (status: Status) => void;
  onKicked: (reason: KickReason) => void;
  /** A fresh sign-in token, or null for guests. Sent with create, join and rejoin. */
  accessToken?: () => Promise<string | null>;
  now?: () => number;
}): Connection {
  const { socket, identity } = deps;
  const now = deps.now ?? Date.now;
  let state: RoomState | null = null;
  /** After session:replaced, don't take the seat back automatically. */
  let parked = false;
  let pending: { round: number; answers: Answers } | null = null;

  /** `{ accessToken }` when signed in, `{}` for guests (or if the token can't be read). */
  const signIn = async (): Promise<{ accessToken?: string }> => {
    const token = await deps.accessToken?.().catch(() => null);
    return token ? { accessToken: token } : {};
  };
  let debounce: ReturnType<typeof setTimeout> | undefined;
  /** The answers typed for the open round, kept so they survive a reconnect. */
  let typed: { round: number; answers: Answers } | null = null;
  let epoch = 0;

  const setState = (next: RoomState | null) => {
    state = next;
    deps.onState(next);
  };

  const request = <T extends object>(event: string, payload: unknown): Promise<Result<T>> => {
    if (!socket.connected) return Promise.resolve({ ok: false, error: "offline" });
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ ok: false, error: "offline" }), REQUEST_TIMEOUT_MS);
      socket.emit(event, payload, (response) => {
        clearTimeout(timer);
        resolve(response as Result<T>);
      });
    });
  };

  /**
   * Shows a fresh snapshot at once (events that follow apply on top of it),
   * then saves the session. After a reconnect in the same round, answers typed
   * here but not yet on the server are merged in and sent again.
   */
  const enterRoom = async (snapshot: RoomSnapshot, nickname: string) => {
    parked = false;
    const localNow = now();
    let next = fromSnapshot(snapshot, localNow, ++epoch);
    const current = snapshot.current;
    let resend: { round: number; answers: Answers } | null = null;
    if (current && !current.youAreDone && typed?.round === current.round) {
      const answers = { ...current.yourAnswers, ...typed.answers };
      next = { ...next, snapshot: { ...snapshot, current: { ...current, yourAnswers: answers } } };
      resend = { round: current.round, answers };
    } else if (!current || typed?.round !== current.round) {
      typed = null;
    }
    setState(next);
    deps.onStatus("connected");
    if (resend) void request("round:answers", resend);
    await identity.setSession({ code: snapshot.code });
    await identity.setNickname(nickname);
  };

  const leaveRoom = async (reason?: KickReason) => {
    clearPending();
    typed = null;
    setState(null);
    deps.onStatus("idle");
    if (reason) deps.onKicked(reason);
    if (reason !== "replaced") await identity.setSession(null);
  };

  const clearPending = () => {
    if (debounce !== undefined) clearTimeout(debounce);
    debounce = undefined;
    pending = null;
  };

  const sendPending = () => {
    const waiting = pending;
    clearPending();
    if (!waiting || state?.snapshot.current?.round !== waiting.round) return;
    if (state.snapshot.current.youAreDone) return;
    void request("round:answers", waiting);
  };

  /**
   * One rejoin at a time: Try again while one is under way waits for it instead of
   * sending another. A new connection always sends its own (`fresh`), since a join
   * sent on the old one may never be answered.
   */
  let rejoining: Promise<void> | undefined;
  let latestRejoin = 0;
  const rejoin = (fresh = false): Promise<void> => {
    if (rejoining && !fresh) return rejoining;
    const attempt: Promise<void> = rejoinOnce(++latestRejoin).finally(() => {
      if (rejoining === attempt) rejoining = undefined;
    });
    rejoining = attempt;
    return attempt;
  };

  const rejoinOnce = async (id: number) => {
    if (parked) return;
    const session = await identity.session();
    const nickname = await identity.nickname();
    if (!session || !nickname) {
      deps.onStatus("idle");
      return;
    }
    const playerId = await identity.playerId();
    const ack = await request<{ snapshot: RoomSnapshot }>("room:join", {
      code: session.code,
      playerId,
      nickname,
      ...(await signIn()),
    });
    // A newer rejoin has taken over (a new connection): this answer is stale.
    if (id !== latestRejoin) return;
    if (ack.ok) {
      await enterRoom(ack.snapshot, nickname);
    } else if (ack.error === "offline" || ack.error === "rate-limited") {
      // No reply, or asked to slow down: keep the seat and show Reconnecting (Try again).
      deps.onStatus("reconnecting");
    } else {
      // The room can't be rejoined (gone, finished, name now taken...): go home.
      await leaveRoom("gone");
    }
  };

  socket.on("connect", () => {
    deps.onStatus("connecting");
    void rejoin(true);
  });
  socket.on("disconnect", () => deps.onStatus(state ? "reconnecting" : "idle"));
  // The server can't be reached (the socket keeps retrying on its own).
  socket.on("connect_error", () => {
    if (state) {
      deps.onStatus("reconnecting");
      return;
    }
    void identity
      .session()
      .then((session) => deps.onStatus(session && !parked ? "reconnecting" : "idle"));
  });
  socket.on("room:closed", () => void leaveRoom("closed"));
  socket.on("session:replaced", () => {
    parked = true;
    void leaveRoom("replaced");
  });
  for (const type of SERVER_EVENTS) {
    socket.on(type, (payload: never) => {
      if (!state) return;
      if (type === "round:results") {
        clearPending();
        typed = null;
      }
      setState(applyEvent(state, { type, payload } as ServerEvent, now()));
    });
  }

  const enter = async (event: "room:create" | "room:join", payload: object, nickname: string) => {
    const playerId = await identity.playerId();
    const ack = await request<{ snapshot: RoomSnapshot }>(event, {
      ...payload,
      playerId,
      nickname,
      ...(await signIn()),
    });
    if (!ack.ok) return ack;
    await enterRoom(ack.snapshot, nickname);
    return { ok: true } as const;
  };

  return {
    state: () => state,
    create: (nickname) => enter("room:create", {}, nickname),
    join: (code, nickname) => enter("room:join", { code }, nickname),
    async leave() {
      const ack = request("room:leave", {});
      await leaveRoom();
      void ack;
    },
    updateSettings: (settings) => request("settings:update", { settings }),
    start: () => request("game:start", {}),
    nextRound: (round) => request("round:next", { round }),
    sendAnswers(round, answers) {
      pending = { round, answers };
      typed = { round, answers };
      if (debounce !== undefined) clearTimeout(debounce);
      debounce = setTimeout(sendPending, ANSWER_DEBOUNCE_MS);
    },
    flush: sendPending,
    async done(round, answers) {
      clearPending();
      const ack = await request("round:done", { round, answers });
      if (ack.ok && state) setState(withDone(state, answers));
      return ack;
    },
    async playAgain() {
      const ack = await request<{ snapshot: RoomSnapshot }>("game:play-again", {});
      if (ack.ok) setState(fromSnapshot(ack.snapshot, now(), ++epoch));
      return ack.ok ? { ok: true } : ack;
    },
    retry() {
      parked = false;
      if (socket.connected) void rejoin();
      else socket.connect();
    },
  };
}
