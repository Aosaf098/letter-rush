import {
  validateSettings,
  type GameSettings,
  type PreparedWordLists,
} from "@letter-rush/game-core";
import {
  MIN_PLAYERS,
  type Ack,
  type RoomPhase,
  type RoomSnapshot,
  type ServerToClientEvents,
} from "@letter-rush/protocol";
import type { GameRecorder } from "../game-recorder";
import { parseNickname, parsePlayerId, parseSettingsDraft } from "../input";
import { Seats } from "./seats";
import { publicPlayer, toSnapshot } from "./views";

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
  private closed = false;

  constructor(private readonly deps: RoomDeps) {}

  get code(): string {
    return this.deps.code;
  }

  get phase(): RoomPhase {
    return this._phase;
  }

  join(rawPlayerId: unknown, rawNickname: unknown): Ack<{ snapshot: RoomSnapshot }> {
    const playerId = parsePlayerId(rawPlayerId);
    const nickname = parseNickname(rawNickname);
    if (playerId === null || nickname === null) return { ok: false, error: "bad-input" };
    if (this._phase !== "lobby" && !this.seats.has(playerId)) {
      return { ok: false, error: this._phase === "playing" ? "game-running" : "game-finished" };
    }
    const result = this.seats.join(playerId, nickname);
    if (!result.ok) return result;
    const seat = this.seats.get(playerId)!;
    if (result.rejoined) {
      this.deps.outbox.toAll("room:player-connection", { playerId, connected: true });
    } else {
      this.deps.outbox.toAll("room:player-joined", {
        player: publicPlayer(seat, this.seats.hostId),
      });
    }
    return { ok: true, snapshot: this.snapshot(playerId) };
  }

  leave(playerId: string): void {
    const hostBefore = this.seats.hostId;
    if (!this.seats.leave(playerId)) return;
    this.deps.outbox.toAll("room:player-left", { playerId });
    this.announceHostChange(hostBefore);
    if (this.seats.list().length === 0) this.close();
  }

  disconnect(playerId: string): void {
    const seat = this.seats.get(playerId);
    if (!seat || !seat.connected) return;
    this.seats.setConnected(playerId, false);
    this.deps.outbox.toAll("room:player-connection", { playerId, connected: false });
  }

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
    this._phase = "playing";
    return { ok: true };
  }

  snapshot(forPlayerId: string): RoomSnapshot {
    return toSnapshot({
      code: this.code,
      phase: this._phase,
      you: forPlayerId,
      seats: this.seats.list(),
      hostId: this.seats.hostId,
      settings: this.settings,
      now: Date.now(),
    });
  }

  /** Stops every timer. The room sends nothing afterwards. */
  dispose(): void {
    this.closed = true;
  }

  private hostInLobby(playerId: string): Ack | null {
    if (this.seats.hostId !== playerId) return { ok: false, error: "not-host" };
    if (this._phase !== "lobby") return { ok: false, error: "wrong-phase" };
    return null;
  }

  private announceHostChange(hostBefore: string | undefined): void {
    const host = this.seats.hostId;
    if (host !== undefined && host !== hostBefore) {
      this.deps.outbox.toAll("room:host-changed", { playerId: host });
    }
  }

  private close(): void {
    if (this.closed) return;
    this.closed = true;
    this.deps.onClose();
  }
}
