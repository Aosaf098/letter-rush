import {
  pickLetter,
  rankPlayers,
  scoreRound,
  usableLetters,
  validateSettings,
  type GameSettings,
  type PreparedWordLists,
} from "@letter-rush/game-core";
import {
  ABANDON_SECONDS,
  ANSWER_GRACE_MS,
  DISCONNECT_GRACE_SECONDS,
  FINISHED_EMPTY_SECONDS,
  FINISHED_ROOM_SECONDS,
  HOST_FALLBACK_SECONDS,
  HOST_HANDOVER_SECONDS,
  LOBBY_SEAT_SECONDS,
  COUNTDOWN_SECONDS,
  MIN_PLAYERS,
  type Ack,
  type PublicStanding,
  type Answers,
  type RoomPhase,
  type RoomSnapshot,
  type RoundResults,
  type RoundScore,
  type ServerToClientEvents,
} from "@letter-rush/protocol";
import type { GameRecord, GameRecorder } from "../game-recorder";
import {
  parseAnswers,
  parseNickname,
  parsePlayerId,
  parseRound,
  parseSettingsDraft,
} from "../input";
import { Seats } from "./seats";
import { currentRoundView, publicPlayer, toSnapshot } from "./views";

/** Multiplies every duration. 1 in production; tests make games fast with a small scale. */
export type Timing = { scale: number };

type Args<E extends keyof ServerToClientEvents> = Parameters<ServerToClientEvents[E]>;

/** Where a room sends its events. The socket layer delivers them. */
export type RoomOutbox = {
  toAll<E extends keyof ServerToClientEvents>(event: E, ...args: Args<E>): void;
  toPlayer<E extends keyof ServerToClientEvents>(
    playerId: string,
    event: E,
    ...args: Args<E>
  ): void;
};

export type RoomDeps = {
  code: string;
  lists: PreparedWordLists;
  recorder: GameRecorder;
  random: () => number;
  timing: Timing;
  outbox: RoomOutbox;
  /** Called once when the room should be removed from the directory. */
  onClose: () => void;
};

const DEFAULT_SETTINGS: GameSettings = {
  rounds: 10,
  timerSeconds: 60,
  mode: "lenient",
  categories: ["name", "country", "flower", "fruit"],
};

type Timer = ReturnType<typeof setTimeout>;

type OpenRound = {
  round: number;
  letter: string;
  endsAt: number;
  countdown: { bySeatId: string; endsAt: number } | null;
  /** By player ID. */
  answers: Map<string, Answers>;
  /** Players who pressed Done: their answers are locked. */
  done: Set<string>;
  scoreTimer: Timer;
};

type Game = {
  settings: GameSettings;
  usable: string[];
  startedAt: number;
  results: RoundResults[];
  current: OpenRound | null;
  standings: PublicStanding[] | null;
};

/**
 * One game room: seats, settings, rounds, answers and timers. All of a game's
 * state lives here. Payloads from players arrive untrusted and are parsed here.
 */
export class Room {
  private readonly seats = new Seats();
  private settings: GameSettings = {
    ...DEFAULT_SETTINGS,
    categories: [...DEFAULT_SETTINGS.categories],
  };
  private _phase: RoomPhase = "lobby";
  private game: Game | null = null;
  private readonly timers = new Set<Timer>();
  /** Lobby only: frees a disconnected player's seat after LOBBY_SEAT_SECONDS. */
  private readonly seatTimers = new Map<string, Timer>();
  /** Running game with nobody connected: abandons it after ABANDON_SECONDS. */
  private abandonTimer: Timer | undefined;
  /** Finished game: closes the room after FINISHED_ROOM_SECONDS. */
  private finishedTimer: Timer | undefined;
  /** Finished game with nobody connected: closes the room after FINISHED_EMPTY_SECONDS. */
  private emptyTimer: Timer | undefined;
  /** Lobby host disconnected: hands over after HOST_HANDOVER_SECONDS. */
  private hostTimer: Timer | undefined;
  /** The host has been gone HOST_HANDOVER_SECONDS with nobody to take over: the next to reconnect does. */
  private hostOverdue = false;
  /** Players who disconnected mid-round and still count as writing, by player ID. */
  private readonly graceTimers = new Map<string, Timer>();
  private closed = false;

  constructor(private readonly deps: RoomDeps) {}

  get code(): string {
    return this.deps.code;
  }

  get phase(): RoomPhase {
    return this._phase;
  }

  // ---- seats ----

  /** Whether this player already holds a seat here (a join would be a rejoin). */
  hasSeat(playerId: string): boolean {
    return this.seats.has(playerId);
  }

  /**
   * `userId`: the verified account of a signed-in player; `unsaved`: a signed-in player
   * whose sign-in couldn't be checked. Both only count for a new seat.
   */
  join(
    rawPlayerId: unknown,
    rawNickname: unknown,
    userId?: string,
    unsaved?: true,
  ): Ack<{ snapshot: RoomSnapshot }> {
    // The room may have closed while the player's sign-in was being checked.
    if (this.closed) return { ok: false, error: "room-not-found" };
    const playerId = parsePlayerId(rawPlayerId);
    const nickname = parseNickname(rawNickname);
    if (playerId === null || nickname === null) return { ok: false, error: "bad-input" };
    if (this._phase !== "lobby" && !this.seats.has(playerId)) {
      return { ok: false, error: this._phase === "playing" ? "game-running" : "game-finished" };
    }
    const result = this.seats.join(playerId, nickname, userId, unsaved);
    if (!result.ok) return result;
    const seat = this.seats.get(playerId)!;
    this.cancel(this.seatTimers.get(playerId));
    this.seatTimers.delete(playerId);
    this.cancel(this.abandonTimer);
    this.abandonTimer = undefined;
    this.cancel(this.emptyTimer);
    this.emptyTimer = undefined;
    this.cancel(this.graceTimers.get(playerId));
    this.graceTimers.delete(playerId);
    if (playerId === this.seats.hostId) {
      this.cancel(this.hostTimer);
      this.hostTimer = undefined;
      this.hostOverdue = false;
    } else if (this.hostOverdue) {
      this.hostOverdue = false;
      const hostBefore = this.seats.hostId;
      this.seats.hostId = playerId;
      this.announceHostChange(hostBefore);
    }
    if (result.rejoined) {
      this.deps.outbox.toAll("room:player-connection", { seatId: seat.seatId, connected: true });
    } else {
      this.deps.outbox.toAll("room:player-joined", {
        player: publicPlayer(seat, this.seats.hostId),
      });
    }
    return { ok: true, snapshot: this.snapshot(playerId) };
  }

  /**
   * In the lobby the seat is freed. Once the game has started the player keeps it,
   * disconnected; a host who leaves hands over at once, without the 15 s wait.
   */
  leave(playerId: string): void {
    if (this._phase !== "lobby") {
      const wasHost = playerId === this.seats.hostId && this.seats.get(playerId)?.connected;
      this.disconnect(playerId);
      if (wasHost && this._phase === "playing") {
        this.cancel(this.hostTimer);
        this.handOverHost();
      }
      return;
    }
    const seat = this.seats.get(playerId);
    const hostBefore = this.seats.hostId;
    if (!seat || !this.seats.leave(playerId)) return;
    this.deps.outbox.toAll("room:player-left", { seatId: seat.seatId });
    this.announceHostChange(hostBefore);
    if (this.seats.list().length === 0) this.close();
  }

  disconnect(playerId: string): void {
    const seat = this.seats.get(playerId);
    if (!seat || !seat.connected) return;
    this.seats.setConnected(playerId, false);
    this.deps.outbox.toAll("room:player-connection", { seatId: seat.seatId, connected: false });
    if (playerId === this.seats.hostId && this._phase !== "finished") {
      this.cancel(this.hostTimer);
      this.hostTimer = this.later(this.ms(HOST_HANDOVER_SECONDS * 1000), () => this.handOverHost());
    }
    const nobodyConnected = this.seats.connected().length === 0;
    if (this._phase === "lobby") {
      const timer = this.later(this.ms(LOBBY_SEAT_SECONDS * 1000), () => {
        this.seatTimers.delete(playerId);
        this.leave(playerId);
      });
      this.seatTimers.set(playerId, timer);
    } else if (this._phase === "playing") {
      const grace = this.later(this.ms(DISCONNECT_GRACE_SECONDS * 1000), () => {
        this.graceTimers.delete(playerId);
        this.endRoundIfAllDone();
      });
      this.graceTimers.set(playerId, grace);
      if (nobodyConnected && this.abandonTimer === undefined) {
        this.abandonTimer = this.later(this.ms(ABANDON_SECONDS * 1000), () => this.close());
      }
    } else if (nobodyConnected) {
      this.closeWhenEmpty();
    }
  }

  // ---- lobby ----

  updateSettings(playerId: string, raw: unknown): Ack {
    const check = this.hostInLobby(playerId);
    if (check) return check;
    const settings = parseSettingsDraft(raw);
    if (settings === null) return { ok: false, error: "bad-input" };
    this.settings = settings;
    this.deps.outbox.toAll("settings:changed", { settings });
    return { ok: true };
  }

  start(playerId: string): Ack {
    const check = this.hostInLobby(playerId);
    if (check) return check;
    if (this.seats.connected().length < MIN_PLAYERS) {
      return { ok: false, error: "not-enough-players" };
    }
    const problems = validateSettings(this.settings, this.deps.lists);
    if (problems.length > 0) return { ok: false, error: "bad-settings", problems };
    const hostBefore = this.seats.hostId;
    for (const removed of this.seats.removeDisconnected()) {
      this.cancel(this.seatTimers.get(removed.playerId));
      this.seatTimers.delete(removed.playerId);
      this.deps.outbox.toAll("room:player-left", { seatId: removed.seatId });
    }
    this.announceHostChange(hostBefore);
    const settings = { ...this.settings, categories: [...this.settings.categories] };
    this.game = {
      settings,
      usable: usableLetters(this.deps.lists, settings.categories),
      startedAt: Date.now(),
      results: [],
      current: null,
      standings: null,
    };
    this._phase = "playing";
    this.startRound(1);
    return { ok: true };
  }

  // ---- rounds ----

  submitAnswers(playerId: string, rawRound: unknown, rawAnswers: unknown): Ack {
    const open = this.openRoundFor(playerId, rawRound, rawAnswers);
    if (!open.ok) return open;
    open.current.answers.set(playerId, open.answers);
    return { ok: true };
  }

  /**
   * Stores the answers and, if every chosen category is filled in, locks them.
   * The first Done starts the countdown; when every connected player is Done
   * the round is scored at once.
   */
  done(playerId: string, rawRound: unknown, rawAnswers: unknown): Ack {
    const open = this.openRoundFor(playerId, rawRound, rawAnswers);
    if (!open.ok) return open;
    const { current, answers } = open;
    current.answers.set(playerId, answers);
    const categories = this.game!.settings.categories;
    if (!categories.every((c) => (answers[c] ?? "").trim() !== "")) {
      return { ok: false, error: "not-all-filled" };
    }
    current.done.add(playerId);
    if (current.countdown === null) {
      const now = Date.now();
      const endsAt = Math.min(now + this.ms(COUNTDOWN_SECONDS * 1000), current.endsAt);
      const bySeatId = this.seats.get(playerId)!.seatId;
      current.countdown = { bySeatId, endsAt };
      this.cancel(current.scoreTimer);
      current.scoreTimer = this.later(endsAt + this.ms(ANSWER_GRACE_MS) - now, () =>
        this.scoreCurrent(),
      );
      this.deps.outbox.toAll("round:countdown", {
        round: current.round,
        bySeatId,
        endsAt,
        serverNow: now,
      });
    }
    this.endRoundIfAllDone();
    return { ok: true };
  }

  /**
   * After the final scoreboard: back to the lobby with the same settings and
   * host. Disconnected players lose their seats.
   */
  playAgain(playerId: string): Ack<{ snapshot: RoomSnapshot }> {
    if (!this.seats.has(playerId)) return { ok: false, error: "not-in-room" };
    if (this._phase !== "finished" || !this.game) return { ok: false, error: "wrong-phase" };
    this.cancel(this.finishedTimer);
    this.finishedTimer = undefined;
    this.cancel(this.emptyTimer);
    this.emptyTimer = undefined;
    this.settings = { ...this.game.settings, categories: [...this.game.settings.categories] };
    this.game = null;
    this._phase = "lobby";
    const hostBefore = this.seats.hostId;
    this.seats.removeDisconnected();
    this.announceHostChange(hostBefore);
    const { players, settings } = this.snapshot(playerId);
    this.deps.outbox.toAll("room:lobby", { players, settings });
    return { ok: true, snapshot: this.snapshot(playerId) };
  }

  // ---- views ----

  snapshot(forPlayerId: string): RoomSnapshot {
    const unsaved = this.seats.get(forPlayerId)?.unsaved === true;
    const snapshot = toSnapshot({
      code: this.code,
      phase: this._phase,
      you: this.seats.get(forPlayerId)?.seatId ?? "",
      seats: this.seats.list(),
      hostId: this.seats.hostId,
      settings: this.game?.settings ?? this.settings,
      rounds: this.game?.results ?? [],
      current: this.game?.current ? currentRoundView(this.game.current, forPlayerId) : null,
      standings: this._phase === "finished" ? (this.game?.standings ?? null) : null,
      now: Date.now(),
    });
    // Only this player's own snapshot says their game won't be saved.
    return unsaved ? { ...snapshot, unsaved: true } : snapshot;
  }

  /** Stops every timer. The room sends nothing afterwards. */
  dispose(): void {
    this.closed = true;
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }

  // ---- internals ----

  private ms(milliseconds: number): number {
    return milliseconds * this.deps.timing.scale;
  }

  private later(milliseconds: number, fn: () => void): Timer {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      if (!this.closed) fn();
    }, milliseconds);
    this.timers.add(timer);
    return timer;
  }

  private cancel(timer: Timer | undefined): void {
    if (timer === undefined) return;
    clearTimeout(timer);
    this.timers.delete(timer);
  }

  private startRound(round: number): void {
    const game = this.game!;
    const used = game.results.map((r) => r.letter);
    const letter = pickLetter(used, this.deps.random, game.usable);
    const now = Date.now();
    const endsAt = now + this.ms(game.settings.timerSeconds * 1000);
    game.current = {
      round,
      letter,
      endsAt,
      countdown: null,
      answers: new Map(),
      done: new Set(),
      scoreTimer: this.later(endsAt + this.ms(ANSWER_GRACE_MS) - now, () => this.scoreCurrent()),
    };
    this.deps.outbox.toAll("round:started", { round, letter, endsAt, serverNow: now });
  }

  /** Checks a player's answer message is for the open round; returns the parsed answers. */
  private openRoundFor(
    playerId: string,
    rawRound: unknown,
    rawAnswers: unknown,
  ): { ok: true; current: OpenRound; answers: Answers } | Exclude<Ack, { ok: true }> {
    if (!this.seats.has(playerId)) return { ok: false, error: "not-in-room" };
    const round = parseRound(rawRound);
    const game = this.game;
    const answers = game ? parseAnswers(rawAnswers, game.settings.categories) : null;
    if (round === null || (game && answers === null)) return { ok: false, error: "bad-input" };
    if (!game || this._phase !== "playing") return { ok: false, error: "wrong-phase" };
    const current = game.current;
    const lastScored = game.results.length;
    if (current === null || current.round !== round) {
      return { ok: false, error: round <= lastScored ? "round-closed" : "wrong-round" };
    }
    if (current.done.has(playerId)) return { ok: false, error: "round-closed" };
    return { ok: true, current, answers: answers! };
  }

  private endRoundIfAllDone(): void {
    const current = this.game?.current;
    if (!current || current.done.size === 0) return;
    // A player who disconnected a moment ago still counts as writing.
    const writing = this.seats
      .list()
      .filter((s) => s.connected || this.graceTimers.has(s.playerId));
    if (writing.every((s) => current.done.has(s.playerId))) this.scoreCurrent();
  }

  /**
   * The host has been gone HOST_HANDOVER_SECONDS (lobby or game): the earliest connected
   * player takes over, or, with nobody connected, the next player to reconnect.
   */
  private handOverHost(): void {
    this.hostTimer = undefined;
    const host = this.seats.hostId === undefined ? undefined : this.seats.get(this.seats.hostId);
    if (this._phase === "finished" || !host || host.connected) return;
    const next = this.seats.connected()[0];
    if (!next) {
      this.hostOverdue = true;
      return;
    }
    const hostBefore = this.seats.hostId;
    this.seats.hostId = next.playerId;
    this.announceHostChange(hostBefore);
  }

  /** A finished room with nobody connected stays open FINISHED_EMPTY_SECONDS for returning players. */
  private closeWhenEmpty(): void {
    if (this.emptyTimer !== undefined) return;
    this.emptyTimer = this.later(this.ms(FINISHED_EMPTY_SECONDS * 1000), () => this.close());
  }

  private scoreCurrent(): void {
    const game = this.game!;
    const current = game.current!;
    this.cancel(current.scoreTimer);
    game.current = null;
    const { settings } = game;

    // Missed: disconnected when the round ends, unless they pressed Done (locked answers count).
    const seats = this.seats.list();
    // Scored by seat ID, so results (including `sharedWith`) never name a player ID.
    const playing = seats.filter((s) => s.connected || current.done.has(s.playerId));
    const scored = scoreRound(
      {
        letter: current.letter,
        mode: settings.mode,
        categories: settings.categories,
        players: playing.map((s) => s.seatId),
        answers: Object.fromEntries(
          playing.map((s) => [s.seatId, current.answers.get(s.playerId) ?? {}]),
        ),
      },
      this.deps.lists,
    );
    const scores: RoundScore[] = seats.map(({ seatId }) => {
      const score = scored.find((s) => s.playerId === seatId);
      return score
        ? { seatId, total: score.total, answers: score.answers, missed: false }
        : { seatId, total: 0, answers: {}, missed: true };
    });

    const totals: Record<string, number> = {};
    for (const { seatId } of seats) {
      totals[seatId] = [...game.results.map((r) => r.scores), scores]
        .map((round) => round.find((s) => s.seatId === seatId)?.total ?? 0)
        .reduce((sum, t) => sum + t, 0);
    }

    const last = current.round >= settings.rounds;
    const results: RoundResults = {
      round: current.round,
      letter: current.letter,
      scores,
      totals,
      last,
      openToAllAt: Date.now() + this.ms(HOST_FALLBACK_SECONDS * 1000),
    };
    game.results.push(results);
    this.deps.outbox.toAll("round:results", results);
    // The game is complete, and saved, as soon as the last round is scored.
    if (last) this.complete();
  }

  /**
   * Host only, while round `rawRound`'s results are showing: starts the next round, or after
   * the last round shows the final scoreboard. The round number stops a stale or repeated
   * tap from skipping a round.
   */
  nextRound(playerId: string, rawRound: unknown): Ack {
    if (!this.seats.has(playerId)) return { ok: false, error: "not-in-room" };
    const round = parseRound(rawRound);
    if (round === null) return { ok: false, error: "bad-input" };
    const game = this.game;
    const waiting =
      this._phase === "playing" &&
      game !== null &&
      game.current === null &&
      game.results.length === round;
    if (!waiting) return { ok: false, error: "wrong-phase" };
    // Host fallback: after HOST_FALLBACK_SECONDS any player in the room may press it.
    const openToAll = Date.now() >= game.results[round - 1]!.openToAllAt;
    if (this.seats.hostId !== playerId && !openToAll) return { ok: false, error: "not-host" };
    if (round >= game.settings.rounds) this.finish();
    else this.startRound(round + 1);
    return { ok: true };
  }

  /** Computes the standings and saves the game, right after the last round is scored. */
  private complete(): void {
    const game = this.game!;
    const seats = this.seats.list();
    const roundTotals = Object.fromEntries(
      seats.map(({ seatId }) => [
        seatId,
        game.results.map((r) => r.scores.find((s) => s.seatId === seatId)?.total ?? 0),
      ]),
    );
    const standings: PublicStanding[] = rankPlayers(roundTotals).map(
      ({ playerId: seatId, ...rest }) => ({ seatId, ...rest }),
    );
    game.standings = standings;
    void this.record({
      code: this.code,
      startedAt: game.startedAt,
      endedAt: Date.now(),
      settings: game.settings,
      players: seats.map((s) => ({
        playerId: s.playerId,
        seatId: s.seatId,
        nickname: s.nickname,
        ...(s.userId !== undefined && { userId: s.userId }),
      })),
      rounds: game.results.map((r) => ({ round: r.round, letter: r.letter, scores: r.scores })),
      standings,
    });
  }

  /** The host pressed Show final scores: everyone moves to the final scoreboard. */
  private finish(): void {
    const game = this.game!;
    this._phase = "finished";
    this.cancel(this.hostTimer);
    this.hostTimer = undefined;
    this.hostOverdue = false;
    this.deps.outbox.toAll("game:finished", { standings: game.standings! });
    this.cancel(this.abandonTimer);
    this.abandonTimer = undefined;
    this.finishedTimer = this.later(this.ms(FINISHED_ROOM_SECONDS * 1000), () => this.close());
    if (this.seats.connected().length === 0) this.closeWhenEmpty();
  }

  private async record(game: GameRecord): Promise<void> {
    try {
      await this.deps.recorder.record(game);
    } catch (error) {
      console.error(`Could not save game ${game.code}:`, error);
    }
  }

  private hostInLobby(playerId: string): Ack | null {
    if (this.seats.hostId !== playerId) return { ok: false, error: "not-host" };
    if (this._phase !== "lobby") return { ok: false, error: "wrong-phase" };
    return null;
  }

  private announceHostChange(hostBefore: string | undefined): void {
    const host = this.seats.hostId;
    if (host !== undefined && host !== hostBefore) {
      this.deps.outbox.toAll("room:host-changed", { seatId: this.seats.get(host)!.seatId });
    }
  }

  private close(): void {
    if (this.closed) return;
    this.dispose();
    this.deps.onClose();
  }
}
