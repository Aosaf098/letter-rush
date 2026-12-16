import { normaliseAnswer, rankPlayers, type Category } from "@letter-rush/game-core";
import type { RoundResults } from "@letter-rush/protocol";
import { wordlists } from "@letter-rush/wordlists";
import { afterEach, describe, expect, it } from "vitest";
import { InMemoryGameRecorder } from "./game-recorder";
import { collect, next, request, startTestServer, type Client } from "./test-clients";

const CATEGORIES: Category[] = ["name", "country", "fruit", "animal"];
const pid = (n: number) => `player-${n}`;
const sid = (n: number) => `s${n}`;

/** The k-th built-in entry of `category` that starts with `letter` (wrapping around). */
function entry(category: Category, letter: string, k: number): string {
  const names = wordlists[category].entries
    .map((e) => (typeof e === "string" ? e : e.name))
    .filter((n) => normaliseAnswer(n).startsWith(letter.toLowerCase()));
  if (names.length === 0) throw new Error(`no ${category} for ${letter}`);
  return names[k % names.length]!;
}

/** Player n's answers: their own entries, except players 1 and 2 share the first country. */
function answersOf(n: number, letter: string) {
  return Object.fromEntries(
    CATEGORIES.map((c) => [c, entry(c, letter, c === "country" && n <= 2 ? 0 : n)]),
  );
}

describe("a full game over sockets", () => {
  let close: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await close?.();
  });

  it("plays 5 rounds with 4 players; one disconnects and rejoins", async () => {
    let seed = 42;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    const recorder = new InMemoryGameRecorder();
    const server = await startTestServer({ recorder, random, timing: { scale: 0.01 } });
    close = server.close;

    // Lobby: host creates, three join by code.
    const players: Client[] = [await server.client()];
    const created = await request(players[0]!, "room:create", {
      playerId: pid(1),
      nickname: "Sam",
    });
    const code = created.snapshot.code;
    for (const n of [2, 3, 4]) {
      const c = await server.client();
      const joined = await request(c, "room:join", { code, playerId: pid(n), nickname: `P${n}` });
      expect(joined.ok).toBe(true);
      players.push(c);
    }
    const host = players[0]!;
    const results: RoundResults[] = collect(host, "round:results");
    const started = collect(host, "round:started");
    const settings = { rounds: 5, timerSeconds: 45, mode: "lenient", categories: CATEGORIES };
    expect(await request(host, "settings:update", { settings })).toEqual({ ok: true });

    const play = async (round: number, who: number[]) => {
      const { letter } = started[round - 1]!;
      for (const n of who) {
        const ack = await request(players[n - 1]!, "round:answers", {
          round,
          answers: answersOf(n, letter),
        });
        expect(ack).toEqual({ ok: true });
      }
    };

    // Round 1: everyone plays; player 4 presses Done and starts the countdown.
    let resultsNext = next(host, "round:results");
    expect(await request(host, "game:start", {})).toEqual({ ok: true });
    await new Promise((r) => setTimeout(r, 20));
    await play(1, [1, 2, 3]);
    const countdown = next(host, "round:countdown");
    const letter1 = started[0]!.letter;
    expect(
      await request(players[3]!, "round:done", { round: 1, answers: answersOf(4, letter1) }),
    ).toEqual({ ok: true });
    expect((await countdown).bySeatId).toBe(sid(4));
    await resultsNext;

    // Player 3 drops before round 2 and misses it.
    players[2]!.disconnect();
    // The host starts each round; a guest can't.
    expect(await request(players[1]!, "round:next", { round: 1 })).toEqual({
      ok: false,
      error: "not-host",
    });
    const round2 = next(host, "round:started");
    resultsNext = next(host, "round:results");
    expect(await request(host, "round:next", { round: 1 })).toEqual({ ok: true });
    await round2;
    await play(2, [1, 2, 4]);
    await resultsNext;

    // Player 3 comes back during round 3 with the same player ID.
    const round3 = next(host, "round:started");
    expect(await request(host, "round:next", { round: 2 })).toEqual({ ok: true });
    await round3;
    const back = await server.client();
    const rejoined = await request(back, "room:join", { code, playerId: pid(3), nickname: "P3" });
    expect(rejoined.snapshot.players).toHaveLength(4);
    expect(rejoined.snapshot.current?.round).toBe(3);
    expect(rejoined.snapshot.rounds).toHaveLength(2);
    players[2] = back;
    resultsNext = next(host, "round:results");
    await play(3, [1, 2, 3, 4]);
    await resultsNext;

    for (const round of [4, 5]) {
      const startedNext = next(host, "round:started");
      resultsNext = next(host, "round:results");
      expect(await request(host, "round:next", { round: round - 1 })).toEqual({ ok: true });
      await startedNext;
      await play(round, [1, 2, 3, 4]);
      await resultsNext;
    }
    const finishedNext = next(host, "game:finished");
    expect(await request(host, "round:next", { round: 5 })).toEqual({ ok: true });
    const finished = await finishedNext;

    // Five rounds, five different letters.
    expect(results.map((r) => r.round)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(results.map((r) => r.letter)).size).toBe(5);
    expect(results[4]!.last).toBe(true);

    // Player 3 missed round 2 only.
    const p3 = results.map((r) => r.scores.find((s) => s.seatId === sid(3))!);
    expect(p3.map((s) => s.missed)).toEqual([false, true, false, false, false]);
    expect(p3[1]!.total).toBe(0);
    expect(p3[2]!.total).toBeGreaterThan(0);

    // Players 1 and 2 wrote the same country every round: neither scored it.
    for (const r of results) {
      for (const p of [sid(1), sid(2)]) {
        const country = r.scores.find((s) => s.seatId === p)!.answers.country!;
        expect(country.check.status).toBe("valid");
        expect(country.points).toBe(0);
      }
    }

    // Standings are rankPlayers over the round totals the players were sent.
    const roundTotals = Object.fromEntries(
      [1, 2, 3, 4].map((n) => [
        sid(n),
        results.map((r) => r.scores.find((s) => s.seatId === sid(n))!.total),
      ]),
    );
    expect(finished.standings).toEqual(
      rankPlayers(roundTotals).map(({ playerId, ...rest }) => ({ seatId: playerId, ...rest })),
    );

    // The game was saved once, through the recorder.
    await new Promise((r) => setTimeout(r, 20));
    expect(recorder.games).toHaveLength(1);
    expect(recorder.games[0]!.players.map((p) => p.playerId)).toEqual([1, 2, 3, 4].map(pid));
    expect(recorder.games[0]!.rounds).toHaveLength(5);
  }, 20_000);
});
