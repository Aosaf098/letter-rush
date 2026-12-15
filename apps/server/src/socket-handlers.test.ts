import { afterEach, describe, expect, it } from "vitest";
import { InMemoryRoomDirectory } from "./room-directory";
import type { HostedRoom } from "./socket-handlers";
import { collect, next, pause, request, startTestServer } from "./test-clients";

const pid = (n: number) => `player-${n}`;
const sid = (n: number) => `s${n}`;

describe("socket handlers", () => {
  let server: Awaited<ReturnType<typeof startTestServer>> | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
  });

  async function roomWith(count: number, directory = new InMemoryRoomDirectory<HostedRoom>()) {
    server = await startTestServer({ directory });
    const clients = [];
    const host = await server.client();
    const created = await request(host, "room:create", { playerId: pid(1), nickname: "P1" });
    expect(created.ok).toBe(true);
    const code: string = created.snapshot.code;
    clients.push(host);
    for (let n = 2; n <= count; n++) {
      const c = await server.client();
      const joined = await request(c, "room:join", { code, playerId: pid(n), nickname: `P${n}` });
      expect(joined.ok).toBe(true);
      clients.push(c);
    }
    return { code, clients, directory, server };
  }

  it("creates a room and lets others join it by code", async () => {
    server = await startTestServer();
    const host = await server.client();
    const created = await request(host, "room:create", { playerId: pid(1), nickname: "Sam" });
    expect(created.snapshot).toMatchObject({ phase: "lobby", you: sid(1) });
    expect(created.snapshot.code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$/);
    const joinedEvents = collect(host, "room:player-joined");
    for (let n = 2; n <= 4; n++) {
      const c = await server.client();
      const typed = created.snapshot.code.toLowerCase();
      const joined = await request(c, "room:join", {
        code: typed,
        playerId: pid(n),
        nickname: `P${n}`,
      });
      expect(joined.snapshot.players).toHaveLength(n);
    }
    await pause(20);
    expect(joinedEvents.map((e) => e.player.seatId)).toEqual([sid(2), sid(3), sid(4)]);
  });

  it("answers room-not-found for an unknown code", async () => {
    server = await startTestServer();
    const c = await server.client();
    expect(
      await request(c, "room:join", { code: "ZZZZZ", playerId: pid(1), nickname: "P1" }),
    ).toEqual({
      ok: false,
      error: "room-not-found",
    });
  });

  it("answers bad-input for malformed requests and survives a missing ack", async () => {
    server = await startTestServer();
    const c = await server.client();
    expect(await request(c, "room:create", { playerId: pid(1), nickname: 42 })).toEqual({
      ok: false,
      error: "bad-input",
    });
    expect(await request(c, "room:create", null)).toEqual({ ok: false, error: "bad-input" });
    (c as unknown as { emit: (e: string, p: unknown) => void }).emit("room:create", {
      playerId: pid(1),
      nickname: "P1",
    });
    await pause(20);
    expect(c.connected).toBe(true);
    expect(await request(c, "room:create", { playerId: pid(1), nickname: "P1" })).toEqual({
      ok: false,
      error: "already-in-room",
    });
  });

  it("refuses room requests from a socket that isn't in a room", async () => {
    server = await startTestServer();
    const c = await server.client();
    for (const event of [
      "game:start",
      "settings:update",
      "round:answers",
      "round:done",
      "room:leave",
      "game:play-again",
    ]) {
      expect(await request(c, event, {})).toEqual({ ok: false, error: "not-in-room" });
    }
  });

  it("refuses a second create or join from a socket already in a room", async () => {
    const { clients, code } = await roomWith(1);
    expect(
      await request(clients[0]!, "room:join", { code, playerId: pid(1), nickname: "P1" }),
    ).toEqual({
      ok: false,
      error: "already-in-room",
    });
  });

  it("the same player on a second socket takes over the seat", async () => {
    const { clients, code, server: s } = await roomWith(2);
    const old = clients[1]!;
    const replaced = next(old, "session:replaced");
    const connectionEvents = collect(clients[0]!, "room:player-connection");
    const fresh = await s.client();
    const rejoined = await request(fresh, "room:join", { code, playerId: pid(2), nickname: "P2" });
    expect(rejoined.snapshot.players).toHaveLength(2);
    await replaced;
    expect(await request(old, "room:leave", {})).toEqual({ ok: false, error: "not-in-room" });
    old.disconnect();
    await pause(30);
    expect(connectionEvents.filter((e) => !e.connected)).toEqual([]);
    expect(await request(fresh, "room:leave", {})).toEqual({ ok: true });
  });

  it("a disconnect marks the player disconnected for everyone", async () => {
    const { clients } = await roomWith(2);
    const event = next(clients[0]!, "room:player-connection");
    clients[1]!.disconnect();
    expect(await event).toEqual({ seatId: sid(2), connected: false });
  });

  it("forwards lobby and game requests to the room", async () => {
    const { clients } = await roomWith(4);
    const settings = {
      rounds: 5,
      timerSeconds: 45,
      mode: "strict",
      categories: ["name", "country", "flower", "fruit"],
    };
    expect(await request(clients[1]!, "game:start", {})).toEqual({ ok: false, error: "not-host" });
    const changed = next(clients[2]!, "settings:changed");
    expect(await request(clients[0]!, "settings:update", { settings })).toEqual({ ok: true });
    expect((await changed).settings).toEqual(settings);
    const started = next(clients[3]!, "round:started");
    expect(await request(clients[0]!, "game:start", {})).toEqual({ ok: true });
    const { round, letter } = await started;
    expect(round).toBe(1);
    expect(
      await request(clients[1]!, "round:answers", { round: 1, answers: { name: `${letter}x` } }),
    ).toEqual({
      ok: true,
    });
    expect(await request(clients[1]!, "round:done", { round: 1, answers: { name: "x" } })).toEqual({
      ok: false,
      error: "not-all-filled",
    });
  });

  it("removes the room from the directory when the last player leaves", async () => {
    const { clients, directory, code } = await roomWith(2);
    await request(clients[0]!, "room:leave", {});
    await request(clients[1]!, "room:leave", {});
    await pause(10);
    expect(await directory.get(code)).toBeUndefined();
    expect(directory.size).toBe(0);
  });
  it("refuses a second create sent before the first one finished", async () => {
    const directory = new InMemoryRoomDirectory<HostedRoom>();
    server = await startTestServer({ directory });
    const c = await server.client();
    const acks = await Promise.all([
      request(c, "room:create", { playerId: pid(1), nickname: "P1" }),
      request(c, "room:create", { playerId: pid(1), nickname: "P1" }),
    ]);
    expect(acks.map((a) => a.ok).sort()).toEqual([false, true]);
    expect(acks.find((a) => !a.ok)?.error).toBe("already-in-room");
    expect(directory.size).toBe(1);
  });

  it("a socket that disconnects while its join is in progress doesn't stay seated", async () => {
    class SlowDirectory extends InMemoryRoomDirectory<HostedRoom> {
      slow = false;
      override async get(code: string) {
        if (this.slow) await pause(30);
        return super.get(code);
      }
    }
    const directory = new SlowDirectory();
    const { code, server: s } = await roomWith(1, directory);
    directory.slow = true;
    const c = await s.client();
    void request(c, "room:join", { code, playerId: pid(2), nickname: "P2" }).catch(() => {});
    await pause(5);
    c.disconnect();
    await pause(60);
    directory.slow = false;
    const hosted = (await directory.get(code))!;
    const players = hosted.room.snapshot(pid(1)).players;
    expect(players.filter((p) => p.connected)).toHaveLength(1);
  });

  it("tells players when their room closes and lets them start again", async () => {
    const { clients, directory, code } = await roomWith(2);
    const closed = next(clients[1]!, "room:closed");
    await directory.remove(code);
    await closed;
    expect(await request(clients[1]!, "room:leave", {})).toEqual({
      ok: false,
      error: "not-in-room",
    });
    const again = await request(clients[1]!, "room:create", { playerId: pid(2), nickname: "P2" });
    expect(again.ok).toBe(true);
  });
});
