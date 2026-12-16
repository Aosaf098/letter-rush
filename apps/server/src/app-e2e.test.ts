/**
 * The app's own client code (connection, room state, screen models) playing a
 * real game against the real server, with Animal chosen. Lives with the server
 * tests because it starts a server.
 */
import { normaliseAnswer, type Category } from "@letter-rush/game-core";
import { wordlists } from "@letter-rush/wordlists";
import { emojiFor } from "@letter-rush/wordlists/pictures";
import { io } from "socket.io-client";
import { afterEach, describe, expect, it } from "vitest";
import { createIdentity, memoryStore } from "../../app/src/identity";
import { gameGraph } from "../../app/src/logic/graph";
import { createConnection, type Connection, type SocketLike } from "../../app/src/net/connection";
import { rowsFor } from "../../app/src/screens/round-model";
import { answerRows, footer } from "../../app/src/screens/results-model";
import type { RoomState } from "../../app/src/state/room-state";
import { InMemoryGameRecorder } from "./game-recorder";
import { startTestServer } from "./test-clients";

const CATEGORIES: Category[] = ["name", "country", "fruit", "animal"];

type Client = { connection: Connection; socket: SocketLike; state: () => RoomState | null };

/** Built-in entries for a category starting with a letter; emoji-bearing animals first. */
function entries(category: Category, letter: string): string[] {
  const names = wordlists[category].entries
    .map((e) => (typeof e === "string" ? e : e.name))
    .filter((n) => normaliseAnswer(n).startsWith(letter.toLowerCase()));
  return category === "animal"
    ? [
        ...names.filter((n) => emojiFor("animal", n)),
        ...names.filter((n) => !emojiFor("animal", n)),
      ]
    : names;
}

/** Player n's answers; players 1 and 2 write the same animal. */
function answersOf(n: number, letter: string) {
  return Object.fromEntries(
    CATEGORIES.map((c) => {
      const list = entries(c, letter);
      const k = c === "animal" && n <= 2 ? 0 : n;
      return [c, list[k % list.length]!];
    }),
  );
}

async function until(check: () => boolean, what: string, ms = 5_000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > ms) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

describe("the app's client code against the real server", () => {
  let close: (() => Promise<void>) | undefined;
  const sockets: SocketLike[] = [];
  afterEach(async () => {
    for (const s of sockets) s.disconnect();
    await close?.();
  });

  it("four app clients play a game with Animal chosen", async () => {
    let seed = 11;
    const random = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    const recorder = new InMemoryGameRecorder();
    const server = await startTestServer({ recorder, random, timing: { scale: 0.01 } });
    close = server.close;

    const clients: Client[] = [];
    for (let n = 1; n <= 4; n++) {
      const socket = io(server.url, {
        transports: ["websocket"],
        autoConnect: false,
        forceNew: true,
      }) as unknown as SocketLike;
      sockets.push(socket);
      let state: RoomState | null = null;
      const connection = createConnection({
        socket,
        identity: createIdentity(memoryStore(), { newId: () => `app-player-${n}-abcdefgh` }),
        onState: (s) => (state = s),
        onStatus: () => {},
        onKicked: () => {},
      });
      socket.connect();
      await until(() => socket.connected, `client ${n} to connect`);
      clients.push({ connection, socket, state: () => state });
    }
    const [c1, c2, c3, c4] = clients as [Client, Client, Client, Client];
    const snap = (c: Client) => c.state()!.snapshot;

    expect((await c1.connection.create("Sam")).ok).toBe(true);
    const code = snap(c1).code;
    for (const [c, name] of [
      [c2, "Lina"],
      [c3, "Omar"],
      [c4, "Priya"],
    ] as const) {
      expect((await c.connection.join(code, name)).ok).toBe(true);
    }
    const settings = {
      rounds: 5,
      timerSeconds: 90,
      mode: "lenient" as const,
      categories: CATEGORIES,
    };
    expect(await c1.connection.updateSettings(settings)).toEqual({ ok: true });
    await until(
      () => clients.every((c) => snap(c).settings.categories.includes("animal")),
      "settings",
    );
    expect(await c1.connection.start()).toEqual({ ok: true });

    const playRound = async (round: number, who: Client[]) => {
      await until(
        () => who.every((c) => snap(c).current?.round === round),
        `round ${round} on every client`,
      );
      // Every screen lists exactly the chosen categories, Animal included.
      for (const c of who) {
        expect(rowsFor(snap(c).settings.categories).map((r) => r.label)).toEqual([
          "Name",
          "Country",
          "Fruit",
          "Animal",
        ]);
      }
      const letter = snap(who[0]!).current!.letter;
      for (const c of who) {
        const n = clients.indexOf(c) + 1;
        expect(await c.connection.done(round, answersOf(n, letter))).toEqual({ ok: true });
      }
      await until(
        () => who.every((c) => snap(c).rounds.length >= round),
        `results of round ${round}`,
      );
      // The host starts each round; the others wait for them by name.
      const results = snap(c1).rounds[round - 1]!;
      expect(footer(results, true, "Sam", 0)).toMatchObject({ kind: "button" });
      const guest = snap(c2);
      const host = guest.players.find((p) => p.isHost)!;
      expect(footer(results, host.seatId === guest.you, host.nickname, Date.now())).toEqual({
        kind: "wait",
        text:
          round === 5
            ? "Waiting for Sam to show the final scores."
            : "Waiting for Sam to start the next round.",
      });
      expect(await c2.connection.nextRound(round)).toEqual({ ok: false, error: "not-host" });
      expect(await c1.connection.nextRound(round)).toEqual({ ok: true });
    };

    await playRound(1, clients);
    const nameOf = (seatId: string) => snap(c1).players.find((p) => p.seatId === seatId)!.nickname;
    const rows = answerRows(
      snap(c1).rounds[0]!,
      snap(c1).you,
      snap(c1).settings.categories,
      nameOf,
    )!;
    expect(rows.map((r) => r.category)).toEqual(CATEGORIES);
    const animal = rows.find((r) => r.category === "animal")!;
    expect(animal).toMatchObject({ status: "duplicate", pill: "Duplicate", note: "Lina too" });
    const omarAnimal = answerRows(snap(c1).rounds[0]!, "s3", CATEGORIES, nameOf)!.find(
      (r) => r.category === "animal",
    )!;
    expect(omarAnimal.status).toBe("scored");
    expect(emojiFor("animal", omarAnimal.entry!)).toBeTruthy();

    // Priya drops for round 2 and comes back on her own in round 3.
    c4.socket.disconnect();
    await playRound(2, [c1, c2, c3]);
    await until(() => snap(c1).current?.round === 3, "round 3");
    c4.socket.connect();
    await until(() => snap(c4).current?.round === 3, "Priya's automatic rejoin");
    expect(snap(c4).rounds).toHaveLength(2);
    for (const round of [3, 4, 5]) await playRound(round, clients);

    await until(() => clients.every((c) => snap(c).phase === "finished"), "game over");
    const standings = snap(c1).standings!;
    for (const c of clients) expect(snap(c).standings).toEqual(standings);
    const priya = gameGraph(snap(c4).rounds, snap(c4).you);
    expect(priya.points.map((p) => p.missed)).toEqual([false, true, false, false, false]);
    expect(priya.missedNotes).toEqual([
      `Round 2 (${snap(c4).rounds[1]!.letter}): you were disconnected, so it scored 0.`,
    ]);
    expect(priya.total).toBe(standings.find((s) => s.seatId === snap(c4).you)!.total);
    await until(() => recorder.games.length === 1, "the game to be saved");
  }, 30_000);
});
