# Milestone 3: Game server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An authoritative Socket.IO game server: rooms through `RoomDirectory`, host settings, server-run rounds with timers and the 10-second countdown, scoring with `game-core`, rejoin with missed rounds scoring 0, and finished games saved through `GameRecorder`.

**Architecture:** A transport-free `Room` class owns all of one game's state and timers and talks out through a `RoomOutbox`; `socket-handlers.ts` is a thin adapter that parses untrusted input and maps one socket to one seat. Shared wire types live in a new types-only `packages/protocol`. Word lists are prepared once and injected.

**Tech Stack:** Node 24, TypeScript strict, Socket.IO 4, Vitest (fake timers for `Room`, real sockets for integration). New dev dependency: `socket.io-client` in `apps/server` (integration tests need a real client; the app needs the same library in M4).

**Spec:** `docs/SPEC.md` (wins on any disagreement); design: `docs/superpowers/specs/2026-12-15-m3-game-server-design.md`; architecture rules: `CLAUDE.md` "Architecture rules" and "Scale-ready rules".

## Global Constraints

- All rule logic comes from `@letter-rush/game-core` (`validateSettings`, `usableLetters`, `pickLetter`, `scoreRound`, `rankPlayers`). The server re-implements none of it.
- Never trust client scores, letters or timestamps. Clients send only `playerId`, `nickname`, `code`, settings (host), answers and Done.
- Nothing game-related at module level. Every room's state is inside its `Room`. Prepared word lists are the only shared object, read-only.
- Rooms are created, found and removed only via `RoomDirectory`; games are saved only via `GameRecorder`.
- Server sends changes, not state on a timer. No per-second ticks.
- Limits (in `packages/protocol`): `MIN_PLAYERS = 4`, `MAX_PLAYERS = 8`, `COUNTDOWN_SECONDS = 10`, `ANSWER_GRACE_MS = 1000`, `RESULTS_SECONDS = 10`, `LOBBY_SEAT_SECONDS = 120`, `ABANDON_SECONDS = 120`, `FINISHED_ROOM_SECONDS = 600`, `NICKNAME_MAX = 16`, `ANSWER_MAX = 40`, player ID `/^[A-Za-z0-9_-]{8,64}$/`, room code alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, length 5.
- Socket.IO `maxHttpBufferSize: 16_384`.
- Before each commit: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`. Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never `git push`. Work on branch `m3-game-server`.

## Review Focus

1. **Hostile payloads:** answers that aren't strings, 10 kB strings, keys like `__proto__` or `"Animal"` when Animal isn't chosen, `round` as a string. Expect `bad-input` or the key ignored, never a crash or a polluted object. Test in Task 1 and Task 6.
2. **Same player ID on two sockets** (two tabs, or a reconnect before the old socket times out): one seat, the newer socket wins, the old one gets `session:replaced` and its later messages are refused. Test in Task 8.
3. **Messages for the wrong moment:** `game:start` twice, `settings:update` mid-game, `round:done` for last round's number, answers after `endsAt + grace`. Each gets an error and changes nothing. Tests in Tasks 4–6.
4. **Host leaves the lobby** or everyone disconnects mid-game: a new host is picked / the room is abandoned and its timers cleared. Tests in Tasks 3 and 7.
5. **Timers outliving a room:** after `dispose()` no event fires. Test in Task 7 (`vi.getTimerCount() === 0`).

## Rule coverage (SPEC.md → test)

| Spec rule | Test |
| --- | --- |
| Create room → host + code; join with code | T2 `creates unique 5-char codes`; T3 `creator is host`; T9 integration |
| 4 to 8 players | T3 `rejects a 9th player`; T4 `start needs 4 connected players` |
| Host sets up and starts | T4 `only the host can change settings or start` |
| Same letter and timer for everyone | T5 `round:started goes to all with one letter and endsAt` |
| Settings options (rounds, timer, mode, 4 categories) | T4 `start rejects bad settings with validateSettings problems` |
| Reject settings with fewer usable letters than rounds | T4 `start rejects not-enough-letters` (tiny fixture lists) |
| Skip Q/X/Z, no repeats, skip letters a chosen category can't answer | T5 `20-round game uses 20 distinct letters, all in usableLetters` |
| First to fill all four starts a 10 s countdown; ends at whichever comes first | T6 `countdown`, `countdown capped by round end`, `not-all-filled` |
| Answers scored with game-core, shown, next round starts | T5 `round:results after endsAt + grace`, `next round after results pause` |
| Duplicates cancel (proves real players reach scoreRound) | T5 `two players with the same answer both score 0` |
| Rejoin while running; missed rounds score 0 | T7 `rejoin takes back the seat`, `missed round scores 0` |
| Highest total wins; tie-break 40/30/20 | T5 `game:finished standings come from rankPlayers incl. missed zeros` |
| Graph data from round scores (letter + per-round points) | T5 `round:results carries letter and every player's round total` |
| No repeated player IDs / categories into scoreRound | T3 `same playerId twice keeps one seat`; T4 `repeated categories rejected` |
| Missed = disconnected at round end; Done-locked answers still count | T7 `missed round scores 0`, `Done-then-disconnect answers still count` |
| Done locks answers; all Done ends the round | T6 `Done locks answers`, `round ends at once when every connected player is Done` |
| Results 10 s, next round by itself | T5 `next round after results pause` |
| Lobby: 2-min seat hold, start removes disconnected, host passes, no mid-game joins, nicknames unique | T7, T3, T4 |
| Abandon after 2 min with nobody connected | T7 `abandoned game not recorded` |
| Play again | T7b |
| Finished games saved through GameRecorder | T5 `recorder gets one GameRecord`; T7 `abandoned game not recorded` |

---

### Task 1: `packages/protocol` and input parsing

**Files:**
- Create: `packages/protocol/package.json` (`@letter-rush/protocol`, depends on `@letter-rush/game-core` for `Category`, `GameSettings`, `PlayerRoundScore`, `Standing` types), `packages/protocol/tsconfig.json`, `packages/protocol/src/index.ts`
- Create: `apps/server/src/input.ts`, `apps/server/src/input.test.ts`
- Modify: `apps/server/package.json` (deps: `@letter-rush/game-core`, `@letter-rush/wordlists`, `@letter-rush/protocol` as `workspace:*`; devDep `socket.io-client`)

**Interfaces — Produces:**
- `protocol`: the constants in Global Constraints; `ErrorCode` union (design doc list); `Ack<T> = ({ ok: true } & T) | { ok: false; error: ErrorCode; problems?: SettingsProblem[] }`; `PublicPlayer = { playerId, nickname, connected: boolean, isHost: boolean }`; `RoomPhase = "lobby" | "playing" | "finished"`; `RoomSnapshot`; `RoundResults = { round, letter, scores: (PlayerRoundScore & { missed: boolean })[], totals: Record<string, number>, nextAt: number; last: boolean }`; `ClientToServerEvents` / `ServerToClientEvents` maps typed for Socket.IO.
- `input.ts`: `parsePlayerId(x: unknown): string | null`, `parseNickname(x: unknown): string | null` (trim, collapse spaces, 1..16 chars, no control chars), `parseRoomCode(x: unknown): string | null` (uppercase, drop spaces/dashes, alphabet + length 5, prefix-tolerant: 5–8), `parseAnswers(x: unknown, categories: readonly Category[]): Partial<Record<Category, string>> | null` (plain object only; keeps only chosen categories via `Object.hasOwn`; non-string → `null` result; each value trimmed to ≤ 40 chars else `null`; result built with `Object.create(null)`-free literal keyed only by chosen categories), `parseRound(x: unknown): number | null` (positive integer), `parseSettingsDraft(x: unknown): GameSettings | null` (each field in its options list; categories array of 0–4 distinct known categories).

- [ ] **Step 1: Failing tests** in `input.test.ts`: valid/invalid cases for each parser, including `parseAnswers({ __proto__: ..., animal: "Ant", name: "Ann" }, ["name","country","flower","fruit"])` → `{ name: "Ann" }`; `parseAnswers({ name: 5 }, ...)` → `null`; `parseAnswers({ name: "x".repeat(41) })` → `null`; `parseRoomCode(" k7m-2q ")` → `"K7M2Q"`; `parseRoomCode("O0IL1")` → `null`; `parseNickname("  Sam   Lee ")` → `"Sam Lee"`; `parseNickname("")` → `null`; `parseSettingsDraft` accepts 3 categories, rejects repeated ones, rejects `rounds: 7`.
- [ ] **Step 2:** `pnpm install`, run `pnpm vitest run apps/server/src/input.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement protocol package and `input.ts`.
- [ ] **Step 4:** Tests pass; `pnpm typecheck` passes for the new package.
- [ ] **Step 5:** Commit `feat(server): protocol types and input parsing`.

### Task 2: `RoomDirectory` and `GameRecorder`

**Files:** Create `apps/server/src/room-directory.ts` (+ `.test.ts`), `apps/server/src/game-recorder.ts` (+ `.test.ts`).

**Interfaces — Produces:**
```ts
interface Disposable { dispose(): void }
interface RoomDirectory<R extends Disposable> {
  create(makeRoom: (code: string) => R): Promise<{ code: string; room: R }>;
  get(code: string): Promise<R | undefined>;
  remove(code: string): Promise<void>;          // calls room.dispose()
  whereIs(code: string): Promise<string | undefined>; // server ID
}
class InMemoryRoomDirectory<R> implements RoomDirectory<R> {
  constructor(opts?: { random?: () => number; prefix?: string; serverId?: string });
  readonly size: number;
}
type GameRecord = { code; startedAt; endedAt; settings: GameSettings;
  players: { playerId; nickname }[]; rounds: { round; letter; scores: RoundResults["scores"] }[];
  standings: Standing[] };
interface GameRecorder { record(game: GameRecord): Promise<void> }
class InMemoryGameRecorder implements GameRecorder { readonly games: GameRecord[] }
```

- [ ] **Step 1: Failing tests:** `creates unique 5-char codes` (with a `random` that repeats the same code first, the second create still gets a different code); codes match `/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$/`; `prefix: "EU"` → code starts with `EU` and `get` finds it; `get` is case-insensitive via `parseRoomCode`; `remove` calls `dispose` once and `get` then returns undefined; `whereIs` returns `"local"` for a known code, undefined otherwise; recorder stores records in order.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(server): RoomDirectory and GameRecorder (in-memory)`.

### Task 3: Seats

**Files:** Create `apps/server/src/room/seats.ts` (+ `.test.ts`).

**Interfaces — Produces:** `class Seats` with `join(playerId, nickname): { ok: true; rejoined: boolean } | { ok: false; error: "room-full" | "nickname-taken" }`, `leave(playerId): boolean`, `setConnected(playerId, connected: boolean)`, `get(playerId)`, `has(playerId)`, `list(): readonly Seat[]` (join order), `connected(): readonly Seat[]`, `hostId: string | undefined`, `removeDisconnected()`. `Seat = { playerId; nickname; connected; joinedAt }`. Host = first joiner; when the host leaves, host passes to the earliest-joined connected seat (else earliest seat).

- [ ] **Step 1: Failing tests:** `creator is host`; `same playerId twice keeps one seat` (`rejoined: true`, `list().length === 1`, nickname unchanged); `rejects a 9th player` (`room-full`), but an existing ID still rejoins when 8 are seated; `nickname-taken` compares case-insensitively and ignores the player's own seat; `host passes on when the host leaves`; `leave` of an unknown ID returns false.
- [ ] **Steps 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(server): room seats`.

### Task 4: Room lobby: settings and start

**Files:** Create `apps/server/src/room/room.ts`, `apps/server/src/room/views.ts`, `apps/server/src/deps.ts`, `apps/server/src/room/room-lobby.test.ts`, `apps/server/src/room/test-helpers.ts` (recording outbox, tiny fixture lists built with `prepareWordLists`, `makeRoom(overrides)`).

**Interfaces — Produces:**
```ts
type Timing = { scale: number };            // 1 in production, 0.01 in integration tests
type RoomOutbox = { toAll<E extends keyof ServerToClientEvents>(e: E, ...a: Parameters<ServerToClientEvents[E]>): void;
                    toPlayer<E ...>(playerId: string, e: E, ...a): void };
type RoomDeps = { code: string; lists: PreparedWordLists; recorder: GameRecorder; random: () => number;
                  timing: Timing; outbox: RoomOutbox; onClose: () => void };
class Room {
  constructor(deps: RoomDeps);
  readonly phase: RoomPhase;
  join(playerId, nickname): Ack<{ snapshot: RoomSnapshot }>;
  leave(playerId): void;
  disconnect(playerId): void;
  updateSettings(playerId, draft: GameSettings): Ack<{}>;
  start(playerId): Ack<{}>;
  submitAnswers(playerId, round: number, answers): Ack<{}>;
  done(playerId, round: number, answers): Ack<{}>;
  snapshot(forPlayerId: string): RoomSnapshot;
  dispose(): void;
}
```
`views.ts`: `toSnapshot(room state, forPlayerId)`, `toRoundResults(...)`. `ServerDeps` in `deps.ts` = `{ lists, directory, recorder, random, timing }` with `defaultDeps()` (prepares built-in lists once).

- [ ] **Step 1: Failing tests:** new room has default settings `{ rounds: 10, timerSeconds: 60, mode: "lenient", categories: ["name","country","flower","fruit"] }`; `only the host can change settings or start` (`not-host`); settings change broadcasts `settings:changed`; `start needs 4 connected players` (3 → `not-enough-players`; 4 with one disconnected → `not-enough-players`); `start rejects bad settings with validateSettings problems` (3 categories → `bad-settings` with `[{ code: "categories-count" }]`); `repeated categories rejected` (`updateSettings` with `["name","name","fruit","flower"]` → `bad-input`); `start rejects not-enough-letters` (fixture lists with usable letters < rounds → `bad-settings`, `not-enough-letters`); `start` twice → second `wrong-phase`; `settings:update` after start → `wrong-phase`; joining a running game with a new ID → `game-running`.
- [ ] **Steps 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(server): room lobby, settings and start`.

### Task 5: Rounds, scoring, results, finish

**Files:** Modify `room.ts`, `views.ts`; create `apps/server/src/room/room-rounds.test.ts` (Vitest fake timers, `vi.useFakeTimers()`; advance with `vi.advanceTimersByTimeAsync`).

**Behaviour:** `start` freezes settings, computes `usable = usableLetters(lists, categories)`, starts round 1. Each round: `letter = pickLetter(used, random, usable)`, `endsAt = now + timerSeconds*1000*scale`, broadcast `round:started { round, letter, endsAt, serverNow }`. Score timer at `endsAt + ANSWER_GRACE_MS*scale`. Scoring calls `scoreRound({ letter, mode, categories, players, answers }, lists)` with `players` = seats connected at scoring time plus disconnected seats that pressed Done (their locked answers); every other seat is missed (answers dropped). Adds `missed` entries with `total: 0`, broadcasts `round:results` with `nextAt = now + RESULTS_SECONDS*1000*scale` and `last: boolean`. After the last round's pause: `rankPlayers(roundTotals of every seat)`, broadcast `game:finished { standings }`, phase `finished`, `await recorder.record(...)` inside try/catch (log on failure).

- [ ] **Step 1: Failing tests:** `round:started goes to all with one letter and endsAt` (`endsAt === start + 60_000`); `round:results after endsAt + grace` (nothing at `endsAt + 999`, results at `+1000`); `answers after endsAt + grace are refused` (`round-closed`); `wrong-round` for a stale round number; `two players with the same answer both score 0` and a unique valid one scores 10; `round:results carries letter and every player's round total`; `next round after results pause`; `20-round game uses 20 distinct letters, all in usableLetters` (none of Q, X, Z); `game:finished standings come from rankPlayers incl. missed zeros` (build a tie on total broken by 40-point rounds); `recorder gets one GameRecord` with all rounds and standings; `a throwing recorder does not break game:finished`.
- [ ] **Steps 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(server): server-run rounds, scoring and standings`.

### Task 6: Done and the 10-second countdown

**Files:** Modify `room.ts`; create `apps/server/src/room/room-countdown.test.ts`.

**Behaviour:** `done(playerId, round, answers)` stores the answers, then: if any chosen category is blank → `not-all-filled` (answers still stored); if no countdown yet → `countdownEndsAt = min(now + 10_000*scale, endsAt)`, reschedule the score timer to `countdownEndsAt + grace`, broadcast `round:countdown { round, byPlayerId, endsAt: countdownEndsAt, serverNow }`; a later Done never moves the end. Done locks the player's answers: later `round:answers`/`round:done` from them → `round-closed`. When every connected seat has pressed Done, the round is scored right away (no grace wait needed: all answers are locked).

- [ ] **Step 1: Failing tests:** `countdown` (Done at t=5 s in a 60 s round → `round:countdown.endsAt === start + 15_000`, results at `+16_000`); `countdown capped by round end` (Done at t=55 s → `endsAt === start + 60_000`); `not-all-filled` (one blank chosen category; whitespace-only counts as blank); `second Done doesn't restart the countdown`; `Done for a non-chosen category key is ignored, not counted as filled`; `Done locks answers` (later `round:answers` → `round-closed`, scored text is the locked one); `round ends at once when every connected player is Done` (a disconnected seat doesn't hold it open).
- [ ] **Steps 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(server): Done and the 10-second countdown`.

### Task 7: Disconnect, rejoin, room lifetime

**Files:** Modify `room.ts`, `seats.ts`; create `apps/server/src/room/room-rejoin.test.ts`.

**Behaviour:** `disconnect` marks the seat, broadcasts `room:player-connection`. Rejoin via `join` with a seated ID while playing/finished: mark connected, broadcast, ack with snapshot holding current round (letter, `endsAt`, countdown end if any, the player's own stored answers for this round), past round results and totals. Missed rounds: disconnected when the round is scored and not Done → missed. Lobby: a disconnected seat is freed after `LOBBY_SEAT_SECONDS` (reconnect cancels); `start` removes disconnected seats (after checking ≥ 4 connected). Abandon: when the last connected player disconnects during play, start a `ABANDON_SECONDS` timer; any reconnect cancels it; on fire → `onClose()` (directory removes and disposes), nothing recorded. Finished: `onClose()` when no one is connected or after `FINISHED_ROOM_SECONDS`.

- [ ] **Step 1: Failing tests:** `rejoin takes back the seat` (seat count unchanged, `rejoined: true`, snapshot has current letter and own answers); `missed round scores 0` (disconnected through round 2 → `missed: true`, `total: 0`, round 3 scored normally after rejoin); `missed player's draft answers don't cancel others`; `Done-then-disconnect answers still count` (scored, can cancel a duplicate, `missed: false`); `lobby seat freed after 2 minutes disconnected`; `start removes disconnected lobby seats`; `host passes on when the host leaves the lobby`; `abandoned game not recorded` (all disconnect, advance 120 s → `onClose` called, recorder empty); `reconnect cancels abandon`; `dispose clears every timer` (`vi.getTimerCount() === 0`, no outbox calls after).
- [ ] **Steps 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(server): rejoin, missed rounds and room lifetime`.

### Task 7b: Play again

**Files:** Modify `room.ts`, `protocol` (`game:play-again {}` → `Ack<{ snapshot }>`; broadcast `room:lobby { snapshot-less: players, hostId, settings }`); create `apps/server/src/room/room-play-again.test.ts`.

**Behaviour:** Allowed only in phase `finished`, from any connected seat (else `wrong-phase` / `not-in-room`). Clears rounds, answers, letters and timers (incl. the finished-room timer), removes disconnected seats, keeps settings and host (if the host was removed, host passes per Seats), phase → `lobby`, broadcasts `room:lobby { players, hostId, settings }`.

- [ ] **Step 1: Failing tests:** `play again returns to lobby with same settings and host`; `disconnected players lose their seats`; `host removed → earliest connected becomes host`; `play again before the end → wrong-phase`; `second game after play again uses fresh letters and records a second game`.
- [ ] **Steps 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(server): play again`.

### Task 8: Socket handlers and server wiring

**Files:** Create `apps/server/src/socket-handlers.ts`; modify `apps/server/src/server.ts` (`createServer(config, deps?: Partial<ServerDeps>)` returns `{ httpServer, io, deps }`), `apps/server/src/server.test.ts` (keep health tests); create `apps/server/src/socket-handlers.test.ts` (real server on port 0 + `socket.io-client`).

**Behaviour:** Per socket, `socket.data = { code?, playerId? }`. Every handler parses input with `input.ts`; a missing/invalid ack callback is ignored safely; thrown errors become `bad-input`, never crash. `room:create`/`room:join` refuse `already-in-room` if this socket is seated. A player ID has at most one live socket per room: a newer socket for the same seat makes the server send `session:replaced` to the old one and clear its `socket.data`; later messages from it get `not-in-room`. Room outbox = `io.to(code)` / a `playerId → socketId` map held **inside the room's adapter object**, not module-level. `disconnect` → `room.disconnect(playerId)` only if this socket is still the seat's current socket.

- [ ] **Step 1: Failing tests:** create + 3 joins over sockets get one shared `room:player-joined` stream; `room-not-found` for an unknown code; `bad-input` for `room:join` with a numeric nickname; `same player on two sockets` → old socket gets `session:replaced`, seat count 1, old socket's `round:answers` is refused; disconnecting the old (replaced) socket doesn't mark the player disconnected; `/health` still answers.
- [ ] **Steps 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(server): socket handlers`.

### Task 9: Full-game integration test, docs

**Files:** Create `apps/server/src/full-game.test.ts`; modify `docs/PLAN.md` (tick M3), `CLAUDE.md` Commands only if a command changed.

- [ ] **Step 1: Write the test** `plays a full game with 4 players, one disconnects and rejoins`: `createServer(config, { timing: { scale: 0.01 }, random: seeded, recorder })`; 4 `socket.io-client` players; host sets `{ rounds: 5, timerSeconds: 45, mode: "lenient", categories: ["name","country","fruit","animal"] }` and starts; each round every connected player answers from the built-in lists for that letter (players 1 and 2 share one country to force a duplicate); player 3 disconnects after round 1's results, stays away for all of round 2, rejoins with the same `playerId` in round 3 and answers. Assert: 5 `round:results`; 5 distinct letters; player 3 `missed: true, total: 0` in round 2 only; duplicate country scored 0 for both; `game:finished.standings` equals `rankPlayers` of the round totals from the results; `recorder.games.length === 1` with 4 players and 5 rounds.
- [ ] **Step 2:** Run → PASS (it exercises finished code; if it fails, fix the cause with `superpowers:systematic-debugging`).
- [ ] **Step 3:** Manual check: `pnpm --filter server dev`, `/health` answers.
- [ ] **Step 4:** Full verification: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`.
- [ ] **Step 5:** Tick M3 in `docs/PLAN.md`; commit `test(server): full game with rejoin; tick M3`.
- [ ] **Step 6:** One fresh reviewer subagent (most capable model) reviews the whole branch against SPEC.md, CLAUDE.md and this plan; fix what holds up; fast-forward `main`; report "main is ready to push".
