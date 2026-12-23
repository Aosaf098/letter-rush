import {
  CATEGORIES,
  prepareWordLists,
  ROUND_LETTERS,
  type Category,
  type PreparedWordLists,
  type WordListInput,
} from "@letter-rush/game-core";
import { ANSWER_GRACE_MS, type ServerToClientEvents } from "@letter-rush/protocol";
import { vi } from "vitest";
import type { AccountVerifier } from "../accounts";
import { InMemoryGameRecorder, type GameRecorder } from "../game-recorder";
import { Room, type RoomDeps, type RoomOutbox } from "./room";

/**
 * Made-up lists for room tests: for each letter and category, the entries
 * "<L> <category>" and "<L> <category> two" ("M fruit", "M fruit two").
 */
export function makeLists(letters: readonly string[] = ROUND_LETTERS): PreparedWordLists {
  const input = Object.fromEntries(
    CATEGORIES.map((c) => [c, { entries: letters.flatMap((l) => [`${l} ${c}`, `${l} ${c} two`]) }]),
  ) as unknown as WordListInput;
  return prepareWordLists(input);
}

const SHARED_LISTS = makeLists();

type Event = keyof ServerToClientEvents;
type Sent = { to: string; event: Event; payload: unknown };

/** Records what a room sends. `to` is "all" or a player ID. */
export class RecordingOutbox implements RoomOutbox {
  readonly sent: Sent[] = [];

  toAll: RoomOutbox["toAll"] = (event, ...args) => {
    this.sent.push({ to: "all", event, payload: args[0] });
  };

  toPlayer: RoomOutbox["toPlayer"] = (playerId, event, ...args) => {
    this.sent.push({ to: playerId, event, payload: args[0] });
  };

  /** Payloads of every `event` sent so far, oldest first. */
  of<E extends Event>(event: E): Parameters<ServerToClientEvents[E]>[0][] {
    return this.sent.filter((s) => s.event === event).map((s) => s.payload) as never;
  }

  last<E extends Event>(event: E): Parameters<ServerToClientEvents[E]>[0] {
    const all = this.of(event);
    return all[all.length - 1] as never;
  }
}

export const id = (n: number) => `player-${n}`;
/** Seat ID of the n-th player to join (seats are numbered in join order). */
export const sid = (n: number) => `s${n}`;

export function makeRoom(overrides: Partial<RoomDeps> = {}) {
  const outbox = new RecordingOutbox();
  const recorder: GameRecorder & { games?: unknown[] } = new InMemoryGameRecorder();
  const onClose = vi.fn();
  const room = new Room({
    code: "ABCDE",
    lists: SHARED_LISTS,
    recorder,
    random: () => 0,
    timing: { scale: 1 },
    outbox,
    onClose,
    ...overrides,
  });
  return { room, outbox, recorder: recorder as InMemoryGameRecorder, onClose };
}

/** Seats players 1..count; player 1 is host. */
export function seat(room: Room, count: number): string[] {
  const ids: string[] = [];
  for (let n = 1; n <= count; n++) {
    const result = room.join(id(n), `P${n}`);
    if (!result.ok) throw new Error(`join ${n} failed: ${result.error}`);
    ids.push(id(n));
  }
  return ids;
}

export const FOUR: Category[] = ["name", "country", "flower", "fruit"];

/** Answers "<letter> <category>" (or with a suffix) for every given category. */
export function answersFor(letter: string, categories: readonly Category[] = FOUR, suffix = "") {
  return Object.fromEntries(categories.map((c) => [c, `${letter} ${c}${suffix}`]));
}

/** Lets the open round run out (no Done) until its results are sent. */
export async function runOutRound(outbox: RecordingOutbox): Promise<void> {
  const started = outbox.last("round:started");
  const events = outbox.sent.map((s) => s.event);
  if (events.lastIndexOf("round:results") > events.lastIndexOf("round:started")) return;
  await vi.advanceTimersByTimeAsync(started.endsAt + ANSWER_GRACE_MS - Date.now());
}

/**
 * Plays on (rounds run out by their timer, the host presses Start next round) until
 * round `n` has started.
 */
export async function toRound(
  room: Room,
  outbox: RecordingOutbox,
  n: number,
  hostId?: string,
): Promise<void> {
  while (outbox.last("round:started").round < n) {
    await runOutRound(outbox);
    const round = outbox.last("round:started").round;
    const next = room.nextRound(hostId ?? currentHost(room), round);
    if (!next.ok) throw new Error(`nextRound ${round} failed: ${next.error}`);
  }
}

/** Plays on until round `n`'s results have been sent. */
export async function toResultsOf(
  room: Room,
  outbox: RecordingOutbox,
  n: number,
  hostId?: string,
): Promise<void> {
  await toRound(room, outbox, n, hostId);
  await runOutRound(outbox);
}

/** The host's player ID (players are seated as id(n) in seat sn). */
export function currentHost(room: Room): string {
  const host = room.snapshot(id(1)).players.find((p) => p.isHost);
  if (!host) throw new Error("no host");
  return id(Number(host.seatId.slice(1)));
}

/** Plays the whole game out and has the host show the final scores. */
export async function finishGame(room: Room, outbox: RecordingOutbox, rounds: number) {
  await toResultsOf(room, outbox, rounds);
  const shown = room.nextRound(currentHost(room), rounds);
  if (!shown.ok) throw new Error(`show final scores failed: ${shown.error}`);
}

/**
 * A verifier that knows a fixed set of tokens: token → account ID, or null for a
 * token whose sign-in can't be checked ("unsaved"). Unknown tokens are invalid.
 */
export function fakeVerifier(tokens: Record<string, string | null>): AccountVerifier {
  return {
    verify: async (token) => {
      if (!Object.hasOwn(tokens, token)) return "invalid";
      const userId = tokens[token];
      return userId === null || userId === undefined ? "unsaved" : { userId };
    },
  };
}
