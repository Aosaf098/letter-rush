import { describe, expect, it } from "vitest";
import { Seats } from "./seats";

const id = (n: number) => `player-${n}`;

function seated(count: number): Seats {
  const seats = new Seats();
  for (let n = 1; n <= count; n++) seats.join(id(n), `P${n}`);
  return seats;
}

describe("Seats", () => {
  it("gives each seat a public seat ID that is never reused", () => {
    const seats = seated(2);
    seats.leave(id(2));
    seats.join(id(3), "P3");
    expect(seats.list().map((s) => s.seatId)).toEqual(["s1", "s3"]);
  });

  it("creator is host", () => {
    const seats = seated(1);
    expect(seats.hostId).toBe(id(1));
    expect(seats.list()[0]).toMatchObject({ playerId: id(1), nickname: "P1", connected: true });
  });

  it("same playerId twice keeps one seat and the first nickname", () => {
    const seats = seated(1);
    seats.setConnected(id(1), false);
    expect(seats.join(id(1), "Other")).toEqual({ ok: true, rejoined: true });
    expect(seats.list()).toHaveLength(1);
    expect(seats.get(id(1))).toMatchObject({ nickname: "P1", connected: true });
  });

  it("rejects a 9th player, but a seated player can still rejoin a full room", () => {
    const seats = seated(8);
    expect(seats.join(id(9), "P9")).toEqual({ ok: false, error: "room-full" });
    expect(seats.join(id(3), "P3")).toEqual({ ok: true, rejoined: true });
    expect(seats.list()).toHaveLength(8);
  });

  it("rejects a nickname already taken, ignoring capital letters", () => {
    const seats = seated(2);
    expect(seats.join(id(3), "p1")).toEqual({ ok: false, error: "nickname-taken" });
    expect(seats.join(id(3), "P3")).toEqual({ ok: true, rejoined: false });
  });

  it("host passes to the earliest-joined connected player when the host leaves", () => {
    const seats = seated(3);
    seats.setConnected(id(2), false);
    expect(seats.leave(id(1))).toBe(true);
    expect(seats.hostId).toBe(id(3));
  });

  it("host passes to the earliest seat when nobody else is connected", () => {
    const seats = seated(3);
    seats.setConnected(id(2), false);
    seats.setConnected(id(3), false);
    seats.leave(id(1));
    expect(seats.hostId).toBe(id(2));
  });

  it("has no host once everyone has left", () => {
    const seats = seated(1);
    seats.leave(id(1));
    expect(seats.hostId).toBeUndefined();
    expect(seats.list()).toEqual([]);
  });

  it("leave of an unknown player returns false", () => {
    expect(seated(1).leave("nobody-123")).toBe(false);
  });

  it("removeDisconnected frees disconnected seats and re-picks the host if needed", () => {
    const seats = seated(4);
    seats.setConnected(id(1), false);
    seats.setConnected(id(3), false);
    expect(seats.removeDisconnected().map((s) => s.playerId)).toEqual([id(1), id(3)]);
    expect(seats.list().map((s) => s.playerId)).toEqual([id(2), id(4)]);
    expect(seats.hostId).toBe(id(2));
  });

  it("connected lists only connected seats, in join order", () => {
    const seats = seated(3);
    seats.setConnected(id(2), false);
    expect(seats.connected().map((s) => s.playerId)).toEqual([id(1), id(3)]);
    expect(seats.has(id(2))).toBe(true);
  });

  describe("accounts", () => {
    it("a seat keeps the account it was taken with", () => {
      const seats = new Seats();
      seats.join(id(1), "Sam", "u1");
      expect(seats.get(id(1))!.userId).toBe("u1");
    });

    it("refuses a second seat for the same account", () => {
      const seats = new Seats();
      seats.join(id(1), "Sam", "u1");
      expect(seats.join(id(2), "Lina", "u1")).toEqual({ ok: false, error: "account-in-room" });
      expect(seats.list()).toHaveLength(1);
    });

    it("rejoining never changes the seat's account", () => {
      const seats = new Seats();
      seats.join(id(1), "Sam", "u1");
      seats.setConnected(id(1), false);
      expect(seats.join(id(1), "Sam", "u2")).toEqual({ ok: true, rejoined: true });
      expect(seats.join(id(1), "Sam")).toEqual({ ok: true, rejoined: true });
      expect(seats.get(id(1))!.userId).toBe("u1");
    });

    it("guest seats never clash", () => {
      const seats = new Seats();
      seats.join(id(1), "Sam");
      expect(seats.join(id(2), "Lina")).toEqual({ ok: true, rejoined: false });
      expect(seats.get(id(2))!.userId).toBeUndefined();
    });
  });
});
