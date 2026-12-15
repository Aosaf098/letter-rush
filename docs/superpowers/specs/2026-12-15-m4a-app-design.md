# Milestone 4a: Phone-layout app: design

Status: approved 2026-12-15. All ten answers as suggested; How to play built now; 3+ joint winners; every screen shows the chosen categories (test with Animal). Rules in docs/SPEC.md and docs/DESIGN.md.

## Intent

The whole game, playable end to end in the phone layout, on the phone app
(Expo Go) and the website, against the real M3 server. Success: 4 players
(3 browser tabs + 1 phone) play a full game, including a disconnect and
rejoin, with every screen matching `docs/design/phone/` in light and dark
mode.

## Non-goals (4b or later)

- Wide (900 px+) layout, keyboard support, focus rings, Impeccable pass (4b).
- Welcome / sign-in screen and accounts (M5). Everyone is a guest.
- Deploying anything (M6).

## Shape

```
apps/app
  app/                       Expo Router routes (thin: pick a screen, pass state)
    _layout.tsx              fonts, theme, GameProvider
    index.tsx                Home (also /?code=K7M2Q prefills the code)
    room/[code]/index.tsx    the game: Lobby | Round | Results | Final | Reconnecting, by state
    room/[code]/graph.tsx    Your game graph
  src/
    config.ts                EXPO_PUBLIC_SERVER_URL
    identity.ts              player ID + nickname + session in storage; dev ?player=N
    net/connection.ts        Socket.IO client: requests with acks, auto-rejoin, answer sending
    state/room-state.ts      pure reducer: snapshot + server events → RoomState
    state/game-context.tsx   React provider/hooks over connection + reducer
    logic/clock.ts           server clock offset; time left from server end times
    logic/wording.ts         answer status text ("not a fruit", "Omar too", "read as Mango")
    logic/standings.ts       winner line, tie-break note, "3 perfect rounds"
    logic/graph.ts           points per round, running total, place, best round, missed note
    logic/errors.ts          ErrorCode → friendly sentence
    theme/                   tokens (light/dark, exact DESIGN.md values), type scale
    ui/                      Button, Card, Segmented, Chip, Avatar, StatusPill, Banner,
                             Flag, AnswerPicture, TimerChip, BarChart, LineChart, Screen
    screens/                 Home, Lobby, Round, RoundResults, Final, Graph, Reconnecting
packages/wordlists
  src/pictures.ts            NEW subpath export "@letter-rush/wordlists/pictures":
                             emojiFor + flagCode from the four small lists only
                             (keeps the 156 kB names list out of the app bundle)
```

Rules stay in `game-core` and the server. The app only shows state and
sends inputs. Everything under `src/logic` and `src/state` is plain
TypeScript with Vitest tests. Screens are checked by running them (see
"Verification").

## Data flow

- **Identity:** on first launch a random player ID (`expo-crypto`
  `randomUUID`) is stored with AsyncStorage (localStorage on the web), with
  the nickname. The session (`{ code }`) is stored while in a room.
- **Dev tabs:** in development on the web only, `?player=2` namespaces the
  storage keys, so each tab is a different player. It's ignored in
  production builds and in the phone app.
- **Connection:** one Socket.IO client per app. On every (re)connect with
  a stored session, it sends `room:join` with the stored code, player ID
  and nickname. That is the automatic rejoin. A `room-not-found` or
  `game-finished` reply clears the session.
- **State:** the join ack's snapshot seeds `RoomState`; each server event is
  applied by the reducer. Players are named by seat ID only; `you` is your
  seat ID.
- **Time:** every `serverNow` updates `offset = serverNow - Date.now()`
  (smoothed: keep the latest). Time left = `endsAt - (Date.now() + offset)`,
  redrawn every 250 ms on screen only. The app never decides a round ended;
  it waits for `round:results`.
- **Answers:** while typing, the latest answers are sent with
  `round:answers` (debounced 300 ms, and flushed at Done). Inputs lock at the
  round's end time and after Done.

## Screen notes (phone images are the reference)

- **Home:** logo, headline, subtitle (see Q2), nickname, Create a room, "or
  join a room", code field + Join, How to play (Q3). Errors appear under
  the field they belong to.
- **Lobby:** room code with Copy and Share, "5 of 8 · Sam is host", 8 seats
  (host ring, "Open" dashed circles), settings: category chips (exactly 4;
  Start disabled until then), Rounds, Round timer, Spelling. Non-hosts see
  the settings read-only. Start needs 4 connected players; the button says
  why when disabled ("Waiting for 2 more players"). Back = leave room.
- **Round:** "Round 3 of 10", timer chip, progress bar, "Your letter" tile,
  countdown banner ("Lina is done. The round ends in 7 seconds."), the
  chosen categories' answer rows (never hard-coded), Done.
- **Round results:** "Round 3 results", letter pill, your score + total,
  the selected player's answers (starts on yours) with picture, word,
  note and status pill, standings with round points or "Missed"; tapping a
  row selects that player; footer "Next round starts in 10 seconds" (last
  round: "Final scores in 10 seconds").
- **Final scoreboard:** trophy, "Game over", "Lina wins", "260 points after
  10 rounds", tie-break note when the winner tied on total, final
  standings with "3 perfect rounds", See your game graph, Play again, Back
  to home.
- **Your game graph:** total, place "2nd of 5 players", perfect rounds; bar
  chart (0–40, letter under each bar, 40s full accent with green label);
  running-total line; a note for each missed round ("Round 4 (S): you were
  disconnected, so it scored 0."); Back to scoreboard.
- **Reconnecting:** shown while the socket is down and a session exists:
  room code, "Now playing Round 4 of 10", "Your total 80 points", "Rounds
  you miss score 0.", Try again, Leave game.

## Answer pictures and wording

- Country: `Flag` draws `country-flag-icons/string/3x2/<code>` with
  `react-native-svg` at 21 × 14 px, 2 px corners. A test checks that every
  country entry's flag code exists in the library.
- Flower, fruit, animal: `emojiFor(category, entry)` (🌼 fallback for flowers).
- Name: a person avatar tinted per player (seat colour).
- Invalid and blank: no picture.
- Notes: duplicate → "Omar too" / "Lina, Priya too"; corrected → "read as
  Mango"; invalid → see Q1; blank → "Blank" pill, no note.

## New dependencies (each needed)

| Package | Why |
| --- | --- |
| `socket.io-client` | talk to the game server |
| `@react-native-async-storage/async-storage` | keep player ID, nickname, session on phone and web |
| `expo-crypto` | a secure random player ID (it's the seat key); Hermes has no `crypto.getRandomValues` |
| `react-native-svg` | flags, icons and the two charts on phone and web |
| `country-flag-icons` (MIT) | flag SVGs, including England, Scotland, Wales, Palestine |
| `lucide-react-native` | the line icons in the designs (copy, share, trophy, chart, refresh, clock, info, back) |
| `@expo-google-fonts/inter` | the Inter font the design specifies |
| `expo-clipboard` | Copy room code |

All installed with `expo install` for SDK-matched versions.

## Verification

- Vitest for `src/logic`, `src/state`, `src/identity`, `src/net` (with a
  fake socket), and the pictures subpath. `apps/app` joins the Vitest
  projects.
- `pnpm typecheck`, `pnpm lint`, `pnpm dlx expo-doctor`.
- A scripted browser run: server + web app, 4 tabs with `?player=1..4`, a
  full 5-round game including a tab closed and reopened mid-game.
  Screenshots of each screen in light and dark are compared with the
  phone images.
