# Milestone 3: Game server: design

Status: approved by user 2026-12-15. Rulings 1–9 as suggested, except Done-locked answers of a player who then disconnects still count; Play again added to M3. All rulings are in docs/SPEC.md.

## Intent

Turn `apps/server` from a health check into the authoritative game server:
rooms, lobby settings, server-run rounds with timers and the 10-second
countdown, scoring with `game-core`, results, final standings, rejoin, and
saving finished games through `GameRecorder`. Success is PLAN.md's "done
when": a scripted test plays a full game with 4 fake players over real
sockets, including one who disconnects and rejoins.

## Non-goals

- Any app screen (Milestone 4). Supabase, tokens, Postgres (Milestone 5).
- Redis, several servers, load tests (later). Only the interfaces are ready.
- Kicking players, chat, spectators, public room lists.

## Shape

```
packages/protocol      NEW. Types-only package: socket event names, payloads,
                       error codes, input limits. Server and (in M4) app share it.
apps/server/src
  config.ts            unchanged (no new env variables in M3)
  server.ts            createServer(config, deps?) — HTTP /health + Socket.IO
  deps.ts              ServerDeps: lists, directory, recorder, random, timing
  input.ts             parse untrusted client payloads (ids, nickname, code, answers)
  room-directory.ts    RoomDirectory interface + InMemoryRoomDirectory + room codes
  game-recorder.ts     GameRecorder interface + InMemoryGameRecorder + GameRecord
  room/seats.ts        seat list: join, rejoin, leave, host, connection state
  room/room.ts         Room: lobby → playing → finished; rounds, timers, scoring
  room/views.ts        build snapshots and round results sent to clients
  socket-handlers.ts   one socket ↔ one (room, playerId); forwards to Room
```

**Room** is plain TypeScript with no Socket.IO import. It sends out events
through a `RoomOutbox` (`toAll(event, payload)`, `toPlayer(playerId, event,
payload)`), and uses `setTimeout`/`Date.now` scaled by `timing.scale`. Unit
tests drive it with Vitest fake timers and a recording outbox; integration
tests use real sockets with `timing.scale = 0.01` (a 45 s round lasts 450 ms).
`scale` is a test-only dependency, never read from the environment.

**Shared read-only data.** `prepareWordLists(wordlists)` runs once at start-up
and the prepared lists are passed to every room. It is immutable reference
data, not game state, so it doesn't break "nothing global across rooms".

**RoomDirectory** (async, so a Redis version fits later):
`create(makeRoom: (code) => Room): Promise<Room>`, `get(code)`,
`remove(code)`, `whereIs(code): Promise<string | undefined>` (server ID,
"local" for now). Codes: 5 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`
(no 0/O, 1/I/L), like "K7M2Q" in the lobby design; an optional `prefix`
(default "") reserves room for a server or region prefix. Retries on
collision. Lookups uppercase the code and drop spaces and dashes.

**GameRecorder:** `record(game: GameRecord): Promise<void>`. Called once when
a game finishes (never for abandoned games). A failing recorder is logged and
never breaks the game. `InMemoryGameRecorder` keeps `games: GameRecord[]`.

## Protocol (summary; exact types in `packages/protocol`)

Every client request has an ack: `{ ok: true, ... } | { ok: false, error }`.

| Client → server | Who / when | Effect |
| --- | --- | --- |
| `room:create { playerId, nickname }` | anyone not in a room | new room, caller is host; ack has snapshot |
| `room:join { code, playerId, nickname }` | anyone | join lobby, or **rejoin** if `playerId` already has a seat; ack has snapshot |
| `room:leave {}` | seated | gives up the seat |
| `settings:update { settings }` | host, lobby | replaces draft settings; broadcast |
| `game:start {}` | host, lobby | `validateSettings` + 4–8 connected players, then round 1 |
| `round:answers { round, answers }` | seated, round open | stores the latest answers (replace, not merge) |
| `round:done { round, answers }` | seated, round open | stores answers; first player with all 4 filled starts the countdown |

| Server → clients | Payload |
| --- | --- |
| `room:player-joined` / `room:player-left` / `room:player-connection` / `room:host-changed` | the one player changed |
| `settings:changed` | settings |
| `round:started` | `round, letter, endsAt, serverNow` |
| `round:countdown` | `round, bySeatId, endsAt, serverNow` |
| `round:results` | `round, letter, scores (incl. missed), totals, nextAt, last` |
| `game:finished` | `standings` (from `rankPlayers`) |
| `session:replaced` | to an old socket when the same player connects elsewhere |

Answers are never broadcast while a round is open. Player IDs are never sent to other players (a player ID takes a seat back): messages name players by seat ID ("s1", "s2"...). `room:closed` tells seated sockets their room has gone. The full room snapshot is
sent only in the create/join ack, never on a timer. Timestamps are server
epoch ms; `serverNow` lets the app work out its clock offset.

## Rules the server owns

- **Letters:** at game start, `usable = usableLetters(lists, categories)`;
  each round `pickLetter(usedLetters, random, usable)`.
- **Settings:** the lobby keeps a draft (each field must be one of the allowed
  options, categories 0–4 distinct known ones, so the host can deselect
  and pick again); `game:start` runs `validateSettings` and returns its problems.
  Defaults match the lobby design: 10 rounds, 60 s, lenient, Name/Country/Flower/Fruit.
- **No repeats into `scoreRound`:** a player ID has at most one seat; settings
  categories are validated distinct before start and frozen for the game.
- **Round timing:** `endsAt = start + timerSeconds`. Updates are accepted until
  `endsAt + ANSWER_GRACE_MS` (1 s, for network delay; the app locks its inputs
  at `endsAt`), then the round is scored.
- **Countdown:** `round:done` with all 4 categories non-blank starts it if none
  is running: `endsAt = min(now + 10 s, roundEndsAt)`.
- **Missed rounds:** disconnected when the round is scored and not Done → missed: 0, answers dropped. Done-locked answers count.
- **Done** locks answers; if every connected player is Done, the round is scored at once.
- **Results pause:** `RESULTS_SECONDS` (10) between rounds and before `game:finished`.
- **Play again** (`game:play-again`): any connected player, phase finished → lobby, same settings and host, disconnected seats removed.
- **Saving in M3:** every finished game is recorded; M5's Postgres recorder saves only for signed-in players.
- **End:** standings from `rankPlayers` over every seated player's round totals
  (0 for missed rounds); then `recorder.record(...)`.

## Room lifetime

- Lobby: room removed when no seats are left.
- Playing: if no player is connected for `ABANDON_SECONDS` (120 s), timers stop,
  the room is removed and the game is not saved.
- Finished: room removed 2 minutes after its last player disconnects (a
  reconnect cancels that), or 10 minutes after the end, whichever comes first.
- Lobby host disconnected 15 s: host passes to the earliest connected player.
- A player who disconnects mid-round counts as still writing for 5 s.
- `Room.dispose()` clears every timer; the directory calls it on remove.

## Error codes

`bad-input`, `room-not-found`, `room-full`, `game-running`, `game-finished`,
`nickname-taken`, `not-host`, `wrong-phase`, `not-enough-players`,
`bad-settings` (with `problems`), `wrong-round`, `round-closed`,
`not-all-filled`, `already-in-room`, `not-in-room`.
