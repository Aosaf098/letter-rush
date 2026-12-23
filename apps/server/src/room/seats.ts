import { MAX_PLAYERS } from "@letter-rush/protocol";

export type Seat = {
  /** Secret: the key that takes the seat back. Never sent to other players. */
  playerId: string;
  /** Public name of the seat in messages ("s1", "s2"...). Never reused in a room. */
  seatId: string;
  nickname: string;
  connected: boolean;
  /** Secret: the signed-in account that took this seat (absent for guests). Fixed for the seat's life. */
  userId?: string;
  /** A signed-in player whose sign-in couldn't be checked: seated as a guest, game not saved. */
  unsaved?: true;
};

export type JoinResult =
  | { ok: true; rejoined: boolean }
  | { ok: false; error: "room-full" | "nickname-taken" | "account-in-room" };

/**
 * A room's seats in join order. Each player ID has at most one seat, so
 * scoring never sees a player twice. The host is a seat's player ID.
 */
export class Seats {
  private seats: Seat[] = [];
  private seatsMade = 0;
  hostId: string | undefined;

  /** Takes a seat, or takes it back. `userId` only counts for a new seat. */
  join(playerId: string, nickname: string, userId?: string, unsaved?: true): JoinResult {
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
    if (userId !== undefined && this.seats.some((s) => s.userId === userId)) {
      return { ok: false, error: "account-in-room" };
    }
    this.seatsMade += 1;
    const seat: Seat = { playerId, seatId: "s" + this.seatsMade, nickname, connected: true };
    if (userId !== undefined) seat.userId = userId;
    else if (unsaved) seat.unsaved = true;
    this.seats.push(seat);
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

  /** Frees every disconnected seat; returns the removed seats. */
  removeDisconnected(): Seat[] {
    const removed = this.seats.filter((s) => !s.connected);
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
