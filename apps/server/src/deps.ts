import type { AccountAdmin } from "./account-route";
import type { AccountVerifier } from "./accounts";
import { prepareWordLists, type PreparedWordLists } from "@letter-rush/game-core";
import { wordlists } from "@letter-rush/wordlists";
import { InMemoryGameRecorder, type GameRecorder } from "./game-recorder";
import type { Timing } from "./room/room";
import { InMemoryRoomDirectory, type RoomDirectory } from "./room-directory";
import type { RateLimitOptions } from "./rate-limit";
import type { HostedRoom } from "./socket-handlers";

/** Everything the server is built from. Tests replace parts of it. */
export type ServerDeps = {
  /** Prepared once and shared read-only by every room. */
  lists: PreparedWordLists;
  directory: RoomDirectory<HostedRoom>;
  recorder: GameRecorder;
  /** Checks sign-in tokens; null when accounts are off (everyone plays as a guest). */
  verifier: AccountVerifier | null;
  /** Deletes accounts and their history; null when accounts are off. */
  accountAdmin: AccountAdmin | null;
  random: () => number;
  timing: Timing;
  /** Per-connection message limit; a connection refused for `disconnectAfterMs` is cut off. */
  rateLimit: RateLimitOptions & { disconnectAfterMs: number };
};

/** Normal play peaks at about 3 messages a second (answers are sent 300 ms after typing stops). */
const DEFAULT_RATE_LIMIT = { capacity: 20, perSecond: 10, disconnectAfterMs: 10_000 };

let builtInLists: PreparedWordLists | undefined;

/** The built-in word lists, prepared on first use (preparing takes a moment). */
function builtIn(): PreparedWordLists {
  builtInLists ??= prepareWordLists(wordlists);
  return builtInLists;
}

export function makeDeps(overrides: Partial<ServerDeps> = {}): ServerDeps {
  return {
    lists: overrides.lists ?? builtIn(),
    directory: overrides.directory ?? new InMemoryRoomDirectory<HostedRoom>(),
    recorder: overrides.recorder ?? new InMemoryGameRecorder(),
    verifier: overrides.verifier ?? null,
    accountAdmin: overrides.accountAdmin ?? null,
    random: overrides.random ?? Math.random,
    timing: overrides.timing ?? { scale: 1 },
    rateLimit: overrides.rateLimit ?? DEFAULT_RATE_LIMIT,
  };
}
