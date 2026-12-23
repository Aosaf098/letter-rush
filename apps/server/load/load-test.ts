/**
 * Load test: rooms of 4 bot players play real games against a game server,
 * adding rooms in steps until replies slow down, something fails, or the time
 * runs out. Bots play as guests, so nothing is written to Supabase.
 *
 *   pnpm --filter server load-test -- --url https://<server> [--step 5]
 *     [--max-rooms 100] [--step-seconds 60] [--max-minutes 10]
 *
 * See load/README.md.
 */
import { randomUUID } from "node:crypto";
import type { Category } from "@letter-rush/game-core";
import type {
  ClientToServerEvents,
  RoomSnapshot,
  ServerToClientEvents,
} from "@letter-rush/protocol";
import { io, type Socket } from "socket.io-client";
import { MAX_P95_MS, percentile, stepVerdict } from "./stats";

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;
type Ack = { ok: boolean; error?: string; snapshot?: RoomSnapshot };

function option(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? (process.argv[i + 1] as string) : fallback;
}

const URL = option("url", "http://localhost:3000").replace(/\/+$/, "");
const STEP = Number(option("step", "5"));
const MAX_ROOMS = Number(option("max-rooms", "100"));
const STEP_SECONDS = Number(option("step-seconds", "60"));
const MAX_MINUTES = Number(option("max-minutes", "10"));
const REQUEST_TIMEOUT_MS = 10_000;
/** Ack errors that are a normal part of racing the round's end, not failures. */
const EXPECTED = new Set(["round-closed", "wrong-round", "wrong-phase", "not-host"]);

/** What the current step has measured so far. */
let window = {
  latencies: [] as number[],
  rounds: 0,
  errors: 0,
  disconnects: 0,
  errorKinds: new Map<string, number>(),
};
let stopping = false;
const sockets: Client[] = [];
const timers = new Set<ReturnType<typeof setTimeout>>();

const later = (ms: number, fn: () => void) => {
  const t = setTimeout(() => {
    timers.delete(t);
    if (!stopping) fn();
  }, ms);
  timers.add(t);
};

function fail(kind: string) {
  window.errors++;
  window.errorKinds.set(kind, (window.errorKinds.get(kind) ?? 0) + 1);
}

/** Sends a request, times its ack, and counts unexpected errors. */
function request(socket: Client, event: string, payload: unknown): Promise<Ack> {
  const started = performance.now();
  return new Promise((resolve) => {
    const emit = socket.emit.bind(socket) as unknown as (
      e: string,
      p: unknown,
      ack: (a: Ack) => void,
    ) => void;
    const timer = setTimeout(() => {
      fail(`${event}: no reply`);
      resolve({ ok: false, error: "timeout" });
    }, REQUEST_TIMEOUT_MS);
    emit(event, payload, (ack) => {
      clearTimeout(timer);
      window.latencies.push(performance.now() - started);
      if (!ack.ok && !EXPECTED.has(ack.error ?? "")) fail(`${event}: ${ack.error}`);
      resolve(ack);
    });
  });
}

function connect(): Promise<Client> {
  return new Promise((resolve, reject) => {
    const socket: Client = io(URL, {
      transports: ["websocket"],
      forceNew: true,
      reconnection: false,
    });
    sockets.push(socket);
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
    socket.on("disconnect", (reason) => {
      if (!stopping && reason !== "io client disconnect") window.disconnects++;
    });
  });
}

/** A bot: types answers for each round and presses Done; the host also moves the game on. */
function play(socket: Client, isHost: boolean, categories: () => readonly Category[]) {
  socket.on("round:started", ({ round, letter }) => {
    const answers = (n: number) =>
      Object.fromEntries(categories().map((c) => [c, `${letter}${"abcdefgh".slice(0, n + 2)}`]));
    // Type for about 6 s (an update every 2 s), then press Done.
    for (let i = 1; i <= 3; i++) {
      later(i * 2000 - Math.random() * 500, () => {
        void request(socket, "round:answers", { round, answers: answers(i) });
      });
    }
    later(6500 + Math.random() * 1000, () => {
      void request(socket, "round:done", { round, answers: answers(3) });
    });
  });
  if (!isHost) return;
  socket.on("round:results", ({ round }) => {
    window.rounds++;
    later(1500, () => void request(socket, "round:next", { round }));
  });
  socket.on("game:finished", () => {
    later(2000, async () => {
      const again = await request(socket, "game:play-again", {});
      if (again.ok) later(1000, () => void request(socket, "game:start", {}));
    });
  });
}

/** Opens one room of 4 bots and starts its game. */
async function openRoom(n: number): Promise<void> {
  let settings: readonly Category[] = [];
  const categories = () => settings;
  const host = await connect();
  play(host, true, categories);
  const created = await request(host, "room:create", {
    playerId: `load-${randomUUID()}`,
    nickname: `Bot${n}`,
  });
  if (!created.ok || !created.snapshot) return;
  settings = created.snapshot.settings.categories;
  const code = created.snapshot.code;
  for (let i = 2; i <= 4; i++) {
    const bot = await connect();
    play(bot, false, categories);
    await request(bot, "room:join", {
      code,
      playerId: `load-${randomUUID()}`,
      nickname: `Bot${n}-${i}`,
    });
  }
  await request(host, "settings:update", {
    settings: { ...created.snapshot.settings, rounds: 5, timerSeconds: 45 },
  });
  await request(host, "game:start", {});
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const deadline = Date.now() + MAX_MINUTES * 60_000;
  console.log(
    `Load test against ${URL}: +${STEP} rooms every ${STEP_SECONDS} s, up to ${MAX_ROOMS} rooms or ${MAX_MINUTES} min.`,
  );
  const health = await fetch(`${URL}/health`)
    .then((r) => r.ok)
    .catch(() => false);
  if (!health) throw new Error(`${URL}/health didn't answer. Is the server awake?`);
  console.log("rooms  players  rounds  replies  p50 ms  p95 ms  errors  dropped  verdict");
  let rooms = 0;
  let lastGood = 0;
  let verdict: ReturnType<typeof stepVerdict> | "time" | "max" = "ok";
  while (verdict === "ok") {
    window = { latencies: [], rounds: 0, errors: 0, disconnects: 0, errorKinds: new Map() };
    const opening = [];
    for (let i = 0; i < STEP && rooms < MAX_ROOMS; i++) opening.push(openRoom(++rooms));
    await Promise.all(opening).catch((error: unknown) => fail(`connect: ${String(error)}`));
    await pause(STEP_SECONDS * 1000);
    const p50 = Math.round(percentile(window.latencies, 50));
    const p95 = Math.round(percentile(window.latencies, 95));
    verdict = stepVerdict({ p95, errors: window.errors, disconnects: window.disconnects });
    if (verdict === "ok") lastGood = rooms;
    if (verdict === "ok" && rooms >= MAX_ROOMS) verdict = "max";
    if (verdict === "ok" && Date.now() + STEP_SECONDS * 1000 > deadline) verdict = "time";
    console.log(
      [
        rooms,
        rooms * 4,
        window.rounds,
        window.latencies.length,
        p50,
        p95,
        window.errors,
        window.disconnects,
        verdict,
      ]
        .map((v) => String(v).padStart(6))
        .join("  "),
    );
    for (const [kind, count] of window.errorKinds) console.log(`        ${count} × ${kind}`);
  }
  stopping = true;
  for (const t of timers) clearTimeout(t);
  for (const s of sockets) s.disconnect();
  console.log(
    lastGood > 0
      ? `\nResult: ${lastGood} rooms (${lastGood * 4} players) with p95 replies at or under ${MAX_P95_MS} ms and no errors.` +
          (verdict === "slow" || verdict === "errors"
            ? ` It ${verdict === "slow" ? "slowed down" : "failed"} at ${rooms} rooms.`
            : " The server never slowed down.")
      : `\nResult: the first step (${rooms} rooms) already ${verdict === "slow" ? "slowed down" : "failed"}.`,
  );
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
