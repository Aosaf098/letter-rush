import type { RoomSnapshot } from "@letter-rush/protocol";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createIdentity, memoryStore, type Store } from "../identity";
import { createConnection, type SocketLike } from "./connection";

const HOLD = Symbol("hold");

/** A socket whose "server" answers requests with `reply(event, payload)`. */
class FakeSocket implements SocketLike {
  connected = false;
  sent: { event: string; payload: unknown }[] = [];
  private handlers = new Map<string, ((...args: never[]) => void)[]>();
  reply: (event: string, payload: unknown) => unknown = () => ({ ok: true });
  /** Acks held back when `reply` returns HOLD, to answer later with `release`. */
  held: ((r: unknown) => void)[] = [];

  on(event: string, fn: (...args: never[]) => void) {
    this.handlers.set(event, [...(this.handlers.get(event) ?? []), fn]);
  }
  emit(event: string, payload: unknown, ack: (r: unknown) => void) {
    this.sent.push({ event, payload });
    const answer = this.reply(event, payload);
    if (answer === HOLD) this.held.push(ack);
    else if (answer !== undefined) queueMicrotask(() => ack(answer));
  }
  connect() {
    this.connected = true;
    this.fire("connect");
  }
  disconnect() {
    this.connected = false;
    this.fire("disconnect");
  }
  fire(event: string, ...args: unknown[]) {
    for (const fn of this.handlers.get(event) ?? []) fn(...(args as never[]));
  }
  ofType(event: string) {
    return this.sent.filter((s) => s.event === event);
  }
}

const snapshot = (code = "K7M2Q", round?: number): RoomSnapshot => ({
  code,
  phase: round ? "playing" : "lobby",
  you: "s1",
  players: [{ seatId: "s1", nickname: "Sam", connected: true, isHost: true }],
  settings: {
    rounds: 5,
    timerSeconds: 60,
    mode: "lenient",
    categories: ["name", "country", "fruit", "animal"],
  },
  rounds: [],
  current: round
    ? { round, letter: "M", endsAt: 99_000, countdown: null, yourAnswers: {}, youAreDone: false }
    : null,
  standings: null,
  serverNow: 1_000,
});

const flush = () => vi.advanceTimersByTimeAsync(0);

function setup(store: Store = memoryStore(), accessToken?: () => Promise<string | null>) {
  const socket = new FakeSocket();
  const identity = createIdentity(store, { newId: () => "player-abcdefgh-1" });
  const states: unknown[] = [];
  const kicked: string[] = [];
  const statuses: string[] = [];
  const connection = createConnection({
    socket,
    identity,
    onState: (s) => states.push(s),
    onStatus: (s) => statuses.push(s),
    onKicked: (reason) => kicked.push(reason),
    ...(accessToken && { accessToken }),
  });
  return { socket, identity, connection, states, kicked, statuses };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("connection: signed-in players", () => {
  it("create and join send the access token", async () => {
    const { socket, connection } = setup(memoryStore(), async () => "tok-1");
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot() });
    await connection.create("Sam");
    expect(socket.ofType("room:create")[0]!.payload).toEqual({
      playerId: "player-abcdefgh-1",
      nickname: "Sam",
      accessToken: "tok-1",
    });
    await connection.leave();
    await connection.join("K7M2Q", "Sam");
    expect(socket.ofType("room:join").at(-1)!.payload).toMatchObject({ accessToken: "tok-1" });
  });

  it("the automatic rejoin sends a fresh token too", async () => {
    let token = "tok-1";
    const store = memoryStore();
    const { socket, connection } = setup(store, async () => token);
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot() });
    await connection.create("Sam");
    token = "tok-2";
    socket.disconnect();
    socket.connect();
    await flush();
    expect(socket.ofType("room:join").at(-1)!.payload).toMatchObject({ accessToken: "tok-2" });
  });

  it("guests send no token field", async () => {
    const { socket, connection } = setup(memoryStore(), async () => null);
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot() });
    await connection.create("Sam");
    expect(socket.ofType("room:create")[0]!.payload).not.toHaveProperty("accessToken");
  });
});

describe("connection", () => {
  it("creates a room and keeps the session", async () => {
    const { socket, identity, connection } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot() });
    const ack = await connection.create("Sam");
    expect(ack.ok).toBe(true);
    expect(socket.ofType("room:create")[0]!.payload).toEqual({
      playerId: "player-abcdefgh-1",
      nickname: "Sam",
    });
    expect(await identity.session()).toEqual({ code: "K7M2Q" });
    expect(await identity.nickname()).toBe("Sam");
    expect(connection.state()?.snapshot.code).toBe("K7M2Q");
  });

  it("answers offline at once when the socket is down, without queueing", async () => {
    const { socket, connection } = setup();
    expect(await connection.create("Sam")).toEqual({ ok: false, error: "offline" });
    expect(socket.sent).toEqual([]);
  });

  it("rejoins on reconnect with the stored session, once per connect", async () => {
    const { socket, identity, connection, statuses } = setup();
    await identity.setSession({ code: "K7M2Q" });
    await identity.setNickname("Sam");
    socket.reply = (event) =>
      event === "room:join" ? { ok: true, snapshot: snapshot() } : { ok: true };
    socket.connect();
    await flush();
    socket.disconnect();
    expect(statuses.at(-1)).toBe("reconnecting");
    socket.connect();
    await flush();
    expect(socket.ofType("room:join").map((s) => s.payload)).toEqual([
      { code: "K7M2Q", playerId: "player-abcdefgh-1", nickname: "Sam" },
      { code: "K7M2Q", playerId: "player-abcdefgh-1", nickname: "Sam" },
    ]);
    expect(statuses.at(-1)).toBe("connected");
    expect(connection.state()?.snapshot.code).toBe("K7M2Q");
  });

  it("retry during a rejoin sends one room:join", async () => {
    const { socket, identity, connection, statuses } = setup();
    await identity.setSession({ code: "K7M2Q" });
    await identity.setNickname("Sam");
    socket.reply = (event) => (event === "room:join" ? HOLD : { ok: true });
    socket.connect();
    await flush();
    connection.retry();
    connection.retry();
    await flush();
    expect(socket.ofType("room:join")).toHaveLength(1);
    for (const ack of socket.held) ack({ ok: true, snapshot: snapshot() });
    await flush();
    expect(statuses.at(-1)).toBe("connected");
    connection.retry();
    await flush();
    expect(socket.ofType("room:join")).toHaveLength(2);
  });

  it("a new connection sends its own join even while an old one is unanswered", async () => {
    const { socket, identity } = setup();
    await identity.setSession({ code: "K7M2Q" });
    await identity.setNickname("Sam");
    socket.reply = (event) => (event === "room:join" ? HOLD : { ok: true });
    socket.connect();
    await flush();
    socket.disconnect();
    socket.connect();
    await flush();
    expect(socket.ofType("room:join")).toHaveLength(2);
  });

  it("a late failure from the old join doesn't undo the new one", async () => {
    const { socket, identity, statuses } = setup();
    await identity.setSession({ code: "K7M2Q" });
    await identity.setNickname("Sam");
    socket.reply = (event) => (event === "room:join" ? HOLD : { ok: true });
    socket.connect();
    await flush();
    socket.disconnect();
    socket.connect();
    await flush();
    const [oldAck, newAck] = socket.held;
    newAck!({ ok: true, snapshot: snapshot() });
    await flush();
    oldAck!({ ok: false, error: "offline" });
    await flush();
    expect(statuses.at(-1)).toBe("connected");
  });

  it("a rejoin to a room that is gone clears the session and reports it", async () => {
    const { socket, identity, connection, kicked } = setup();
    await identity.setSession({ code: "K7M2Q" });
    await identity.setNickname("Sam");
    socket.reply = () => ({ ok: false, error: "room-not-found" });
    socket.connect();
    await flush();
    expect(await identity.session()).toBeNull();
    expect(kicked).toEqual(["gone"]);
    expect(connection.state()).toBeNull();
  });

  it("room:closed and session:replaced send the player home", async () => {
    const { socket, identity, connection, kicked } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot() });
    await connection.create("Sam");
    socket.fire("room:closed");
    expect(kicked).toEqual(["closed"]);
    expect(await identity.session()).toBeNull();
    await connection.create("Sam");
    socket.fire("session:replaced");
    expect(kicked).toEqual(["closed", "replaced"]);
    expect(connection.state()).toBeNull();
    // A replaced tab doesn't take the seat back on its next reconnect.
    socket.disconnect();
    socket.connect();
    await flush();
    expect(socket.ofType("room:join")).toHaveLength(0);
  });

  it("applies server events to the state", async () => {
    const { socket, connection } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot() });
    await connection.create("Sam");
    socket.fire("round:started", { round: 1, letter: "M", endsAt: 61_000, serverNow: 1_000 });
    expect(connection.state()?.snapshot.current?.letter).toBe("M");
  });

  it("sends typed answers after 300 ms, only the latest", async () => {
    const { socket, connection } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot("K7M2Q", 1) });
    await connection.join("K7M2Q", "Sam");
    connection.sendAnswers(1, { name: "M" });
    connection.sendAnswers(1, { name: "Maya" });
    await vi.advanceTimersByTimeAsync(299);
    expect(socket.ofType("round:answers")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(socket.ofType("round:answers").map((s) => s.payload)).toEqual([
      { round: 1, answers: { name: "Maya" } },
    ]);
  });

  it("flush sends waiting answers at once", async () => {
    const { socket, connection } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot("K7M2Q", 1) });
    await connection.join("K7M2Q", "Sam");
    connection.sendAnswers(1, { name: "Maya" });
    connection.flush();
    expect(socket.ofType("round:answers")).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(500);
    expect(socket.ofType("round:answers")).toHaveLength(1);
  });

  it("Done replaces waiting answers and locks the state", async () => {
    const { socket, connection } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot("K7M2Q", 1) });
    await connection.join("K7M2Q", "Sam");
    connection.sendAnswers(1, { name: "Ma" });
    socket.reply = () => ({ ok: true });
    expect(await connection.done(1, { name: "Maya" })).toEqual({ ok: true });
    await vi.advanceTimersByTimeAsync(500);
    expect(socket.ofType("round:answers")).toHaveLength(0);
    expect(socket.ofType("round:done")[0]!.payload).toEqual({
      round: 1,
      answers: { name: "Maya" },
    });
    expect(connection.state()?.snapshot.current?.youAreDone).toBe(true);
  });

  it("nextRound asks the server to start the round after the given one", async () => {
    const { socket, connection } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot("K7M2Q", 1) });
    await connection.join("K7M2Q", "Sam");
    socket.reply = () => ({ ok: false, error: "not-host" });
    expect(await connection.nextRound(1)).toEqual({ ok: false, error: "not-host" });
    expect(socket.ofType("round:next")[0]!.payload).toEqual({ round: 1 });
  });

  it("no answers are sent once the round's results have arrived", async () => {
    const { socket, connection } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot("K7M2Q", 1) });
    await connection.join("K7M2Q", "Sam");
    connection.sendAnswers(1, { name: "Maya" });
    socket.fire("round:results", {
      round: 1,
      letter: "M",
      scores: [],
      totals: {},
      last: false,
      openToAllAt: 0,
    });
    await vi.advanceTimersByTimeAsync(500);
    connection.flush();
    expect(socket.ofType("round:answers")).toHaveLength(0);
  });

  it("leave clears the session even if the server doesn't answer", async () => {
    const { socket, identity, connection } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot() });
    await connection.create("Sam");
    socket.reply = () => undefined;
    void connection.leave();
    await flush();
    expect(await identity.session()).toBeNull();
    expect(connection.state()).toBeNull();
  });

  it("can't reach the server at start: reconnecting if there is a room to rejoin, else idle", async () => {
    const withRoom = setup();
    await withRoom.identity.setSession({ code: "K7M2Q" });
    withRoom.socket.fire("connect_error", new Error("down"));
    await flush();
    expect(withRoom.statuses.at(-1)).toBe("reconnecting");
    const fresh = setup();
    fresh.socket.fire("connect_error", new Error("down"));
    await flush();
    expect(fresh.statuses.at(-1)).toBe("idle");
  });

  it("after a rejoin in the same round, typed answers are kept and sent again", async () => {
    const { socket, identity, connection } = setup();
    await identity.setSession({ code: "K7M2Q" });
    await identity.setNickname("Sam");
    // The server's copy has only Name; the player had also typed Fruit while offline.
    const rejoin = snapshot("K7M2Q", 1);
    rejoin.current!.yourAnswers = { name: "Maya" };
    socket.reply = (event) =>
      event === "room:join" ? { ok: true, snapshot: rejoin } : { ok: true };
    socket.connect();
    await flush();
    const epoch = connection.state()!.epoch;
    socket.disconnect();
    connection.sendAnswers(1, { name: "Maya", fruit: "Mango" });
    await vi.advanceTimersByTimeAsync(300); // offline: nothing can be sent
    socket.connect();
    await flush();
    expect(connection.state()!.snapshot.current!.yourAnswers).toEqual({
      name: "Maya",
      fruit: "Mango",
    });
    expect(connection.state()!.epoch).toBeGreaterThan(epoch);
    expect(socket.ofType("round:answers").at(-1)!.payload).toEqual({
      round: 1,
      answers: { name: "Maya", fruit: "Mango" },
    });
  });

  it("a kicked player's status goes back to idle, so the room screen can send them home", async () => {
    const { socket, connection, statuses } = setup();
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot() });
    await connection.create("Sam");
    socket.fire("room:closed");
    await flush();
    expect(statuses.at(-1)).toBe("idle");
    await connection.create("Sam");
    socket.fire("session:replaced");
    await flush();
    expect(statuses.at(-1)).toBe("idle");
  });

  it("a rejoin with no reply shows Reconnecting; any other refusal sends the player home", async () => {
    const slow = setup();
    await slow.identity.setSession({ code: "K7M2Q" });
    await slow.identity.setNickname("Sam");
    slow.socket.reply = () => undefined;
    slow.socket.connect();
    await vi.advanceTimersByTimeAsync(8_000);
    expect(slow.statuses.at(-1)).toBe("reconnecting");

    const refused = setup();
    await refused.identity.setSession({ code: "K7M2Q" });
    await refused.identity.setNickname("Sam");
    refused.socket.reply = () => ({ ok: false, error: "nickname-taken" });
    refused.socket.connect();
    await flush();
    expect(refused.kicked).toEqual(["gone"]);
    expect(refused.statuses.at(-1)).toBe("idle");
    expect(await refused.identity.session()).toBeNull();
  });

  it("a rate-limited rejoin keeps the seat and shows Reconnecting", async () => {
    const limited = setup();
    await limited.identity.setSession({ code: "K7M2Q" });
    await limited.identity.setNickname("Sam");
    limited.socket.reply = () => ({ ok: false, error: "rate-limited" });
    limited.socket.connect();
    await flush();
    expect(limited.kicked).toEqual([]);
    expect(limited.statuses.at(-1)).toBe("reconnecting");
    expect(await limited.identity.session()).toEqual({ code: "K7M2Q" });
  });

  it("events that arrive while the session is being saved are not lost (slow phone storage)", async () => {
    const base = memoryStore();
    const slowStore: Store = {
      get: base.get,
      set: (k, v) => new Promise((r) => setTimeout(() => void base.set(k, v).then(r), 50)),
      remove: (k) => new Promise((r) => setTimeout(() => void base.remove(k).then(r), 50)),
    };
    const { socket, identity, connection } = setup(slowStore);
    const id = identity.playerId(); // first use stores a new ID (slow too)
    await vi.advanceTimersByTimeAsync(60);
    await id;
    socket.connect();
    socket.reply = () => ({ ok: true, snapshot: snapshot("K7M2Q", 1) });
    const joining = connection.join("K7M2Q", "Sam");
    await flush(); // the reply has arrived; storage is still writing
    socket.fire("round:results", {
      round: 1,
      letter: "M",
      scores: [],
      totals: {},
      last: false,
      openToAllAt: 0,
    });
    await vi.advanceTimersByTimeAsync(200);
    await joining;
    expect(connection.state()!.snapshot.rounds.map((r) => r.round)).toEqual([1]);
    expect(connection.state()!.snapshot.current).toBeNull();
  });

  it("a request without an answer times out as offline", async () => {
    const { socket, connection } = setup();
    socket.connect();
    socket.reply = () => undefined;
    const pending = connection.create("Sam");
    await vi.advanceTimersByTimeAsync(8_000);
    expect(await pending).toEqual({ ok: false, error: "offline" });
  });
});
