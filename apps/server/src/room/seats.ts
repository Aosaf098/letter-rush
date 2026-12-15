import { MAX_PLAYERS } from "@letter-rush/protocol";

export type Seat = {
  playerId: string;
  nickname: string;
  connected: boolean;
};

export type JoinResult =
  { ok: true; rejoined: boolean } | { ok: false; error: "room-full" | "nickname-taken" };

/**
 * A room's seats in join order. Each player ID has at most one seat, so
 * scoring never sees a player twice. The host is a seat's player ID.
 */
export class Seats {
  private seats: Seat[] = [];
  hostId: string | undefined;

  join(playerId: string, nickname: string): JoinResult {
    const existing = this.get(playerId);
    if (existing) {
      existing.connected = true;
      return { ok: true, rejoined: true };
    }
    if (this.seats.length >= MAX_PLAYERS) return { ok: false, error: "room-full" };
    const folded = nickname.toLocaleLowerCase();
    if (this.seats.some((s) => s.nickname.toLocaleLowerCase() === folded)) {
      return { ok: false, error: "nickname-taken" };
    }
    this.seats.push({ playerId, nickname, connected: true });
    this.hostId ??= playerId;
    return { ok: true, rejoined: false };
  }

  leave(playerId: string): boolean {
    const before = this.seats.length;
    this.seats = this.seats.filter((s) => s.playerId !== playerId);
    if (this.seats.length === before) return false;
    this.repickHost();
    return true;
  }

  /** Frees every disconnected seat; returns the removed player IDs. */
  removeDisconnected(): string[] {
    const removed = this.seats.filter((s) => !s.connected).map((s) => s.playerId);
    this.seats = this.seats.filter((s) => s.connected);
    this.repickHost();
    return removed;
  }

  setConnected(playerId: string, connected: boolean): void {
    const seat = this.get(playerId);
    if (seat) seat.connected = connected;
  }

  get(playerId: string): Seat | undefined {
    return this.seats.find((s) => s.playerId === playerId);
  }

  has(playerId: string): boolean {
    return this.get(playerId) !== undefined;
  }

  list(): readonly Seat[] {
    return this.seats;
  }

  connected(): readonly Seat[] {
    return this.seats.filter((s) => s.connected);
  }

  private repickHost(): void {
    if (this.hostId !== undefined && this.has(this.hostId)) return;
    this.hostId = (this.seats.find((s) => s.connected) ?? this.seats[0])?.playerId;
  }
}
