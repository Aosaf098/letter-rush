# Milestone 4b: Wide layout, keyboard, design pass: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user chose native execution) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The website gets the laptop layout at 900 px and up and full keyboard play; six small leftovers are fixed; Impeccable reviews both layouts.

**Architecture:** Each screen's state and handlers move into a hook; the existing phone JSX becomes `XPhone`, a new `XWide` uses the same hook inside a shared `WideScreen` shell. `useLayout()` picks wide only on web at ≥ 900 px. Pure rules (layout choice, Enter behaviour, settings merge, scores so far) live in tested model files.

**Tech Stack:** Expo Router / React Native Web, TypeScript strict, Vitest, Socket.IO server, Playwright (scratchpad only, never in the repo).

**Spec:** `docs/superpowers/specs/2026-12-16-m4b-wide-keyboard-design.md`, `docs/DESIGN.md` ("Wide layout", "Keyboard"), `docs/SPEC.md`.

## Global Constraints

- Wide layout only when `Platform.OS === "web"` and window width ≥ 900 px. Phone layout and Expo Go unchanged.
- Top bar 72 px, 1 px `line` border under it; content max 1180 px, 32 px side padding; column gaps 40 to 56 px (use 48); columns wrap to one.
- Round: answer rows 72 px, 20 px text; 4 px progress line under the top bar. Reconnecting column 460 px.
- Page titles 26 to 52 px, answers 18 to 20 px. Colours only from `src/theme/tokens.ts`.
- Focus ring: accent colour, visible on every button, link and input on web.
- Never hard-code the four categories; screens follow `settings.categories`.
- No new libraries. No emoji in buttons/titles. No shadows/gradients.
- Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check` before calling a task done. Commit after each green step. Never push.

## Review Focus

1. **Resizing across 900 px mid-round** must keep typed answers, the selected results player and lobby pending settings: that state lives in the screen hook, never in `XPhone`/`XWide`. (Task 6–9 hooks own all state; browser check resizes 1000 → 899 → 1000 during a round.)
2. **Enter in the last box with an empty box** must not send Done; it focuses the first empty box. (Task 5 `enterAction` tests.)
3. **Rejoining mid-round after Done, or when time is up,** must not focus a locked box. (Task 5 `focusOnStart` test.)
4. **Top bar at 900 px with 16-character nicknames and 8 players** must not overflow or overlap. (Task 11 browser check.)
5. **Lobby settings rejected by the server** (e.g. rounds > usable letters) must snap back to the server's settings, not keep the local pending copy. (Task 3 test.)

## Rule → test map

| Rule (source) | Test |
| --- | --- |
| En/em dashes count as hyphens in names (SPEC "Name") | `names.test.ts`: "Mary–Jane" and "Mary—Jane" pass `hasNameCharacters`; `score("M","Mary–Jane","Mary-Jane")` → `[0,0]` |
| Hyphens, en and em dashes count as spaces (SPEC "How answers are compared") | existing `normalise.test.ts` en dash test + new em dash case |
| Host Leave mid-game hands over at once; old host keeps seat, rejoins as normal player (SPEC "Room details") | `room-host.test.ts`: host `leave` mid-round → `room:host-changed` with no timer advance; host's seat still listed, disconnected; host rejoins → `isHost` false. Same between rounds. |
| Non-host Leave mid-game keeps the seat (unchanged) | `room-host.test.ts`: non-host leave → no host change, seat kept |
| Host Leave with nobody else connected | `room-host.test.ts`: next player to reconnect becomes host (as today's overdue rule) |
| Rules page states the Leave rule | `rules-content.test.ts`: "Leaving and rejoining" section contains "If the host leaves during the game" |
| Wide only on web ≥ 900 px (DESIGN "Look") | `layout.test.ts`: web 899 → phone, web 900 → wide, ios/android 1400 → phone |
| First answer focused when a round starts (DESIGN "Keyboard") | `round-model.test.ts` `focusOnStart`: open round → 0; done or time up → null |
| Enter moves to next box; Enter in last box presses Done | `round-model.test.ts` `enterAction` (4 categories incl. Animal) |
| Scores so far on the wide Round screen | `round-model.test.ts` `scoresSoFar`: totals from the last round's results, sorted, you flagged; round 1 all 0 |
| Results top bar: host button / wait line / 60 s fallback | existing `results-model.test.ts` `footer` (reused, no new rule) |
| Lobby fast taps don't undo each other | `lobby-model.test.ts` `mergePendingSettings` |
| Try again doesn't send a second join | `connection.test.ts` "retry during a rejoin sends one room:join" |

---

### Task 0: Phone-layout baseline screenshots

**Files:** scratchpad only: `<scratchpad>/m4b/shots.mjs` (Playwright, `channel: "chrome"`).

- [ ] **Step 1:** Start the server (`pnpm --filter server dev`) and web app (`BROWSER=none pnpm exec expo start --web --port 8081` in `apps/app`, stdin `/dev/null`, never `CI=1`).
- [ ] **Step 2:** Script plays 4 tabs (`?player=1..4`) through lobby → round → results → final → graph, and opens Rules, Settings, Reconnecting (stop server), screenshotting each at 390 × 844 in light and dark into `<scratchpad>/m4b/before/`. `bringToFront()` before each shot. Keep the script; Tasks 6–12 extend it.

### Task 1: Long dashes in names (game-core)

**Files:** Modify `packages/game-core/src/names.ts:2`, `packages/game-core/src/normalise.ts:1`; Test `names.test.ts`, `normalise.test.ts`.

- [ ] **Step 1:** Failing tests: `hasNameCharacters("Mary–Jane")` and `("Mary—Jane")` true; `score("M", "Mary–Jane", "Mary-Jane")` → `[0, 0]`; `normaliseAnswer("Guinea—Bissau")` → `"guinea bissau"`.
- [ ] **Step 2:** `pnpm --filter @letter-rush/game-core test` → FAIL on `hasNameCharacters`.
- [ ] **Step 3:** Export `DASH_CHARACTERS = "-‐‑‒–—−"` from `normalise.ts`; build both `DASHES` and `NAME_CHARACTERS` from it, so the two never drift.
- [ ] **Step 4:** Tests PASS. **Step 5:** Commit `fix(game-core): en and em dashes count as hyphens in names`.

### Task 2: Host Leave mid-game hands over at once (server) + Rules line

**Files:** Modify `apps/server/src/room/room.ts:176-215` (`leave`, `handOverHost`); `apps/app/src/logic/rules-content.ts:117`; Test `apps/server/src/room/room-host.test.ts`, `apps/app/src/logic/rules-content.test.ts`.

- [ ] **Step 1:** Failing tests per the rule map (host leave mid-round; between rounds; nobody else connected → next reconnect is host; non-host leave unchanged; old host rejoins with `isHost` false). No `vi.advanceTimersByTime` before the host-changed assertion.
- [ ] **Step 2:** Run → FAIL (host change only after 15 s).
- [ ] **Step 3:** In `leave()` for phase ≠ lobby: call `disconnect(playerId)`, then if the leaver was host, cancel `hostTimer` and call `handOverHost()` at once (it already sets `hostOverdue` when nobody is connected). Rules line appended to the existing sentence: "If the host leaves during the game, the earliest-joined connected player takes over at once."
- [ ] **Step 4:** PASS, including existing `room-host` and `full-game` tests. **Step 5:** Commit `feat(server): host Leave mid-game hands over at once`.

### Task 3: Lobby fast taps and the Copied timer

**Files:** Modify `apps/app/src/screens/lobby-model.ts`, `apps/app/src/screens/Lobby.tsx:37-67`; Create `apps/app/src/ui/useFlash.ts`; Test `lobby-model.test.ts`.

**Interfaces — Produces:** `mergePendingSettings(server: GameSettings, pending: GameSettings | null, change: Partial<GameSettings>): GameSettings`; `shownSettings(server: GameSettings, pending: GameSettings | null): GameSettings`; `useFlash(ms: number): [boolean, () => void]`.

- [ ] **Step 1:** Failing tests: two changes in a row (`rounds: 15` then `mode: "strict"`) with no server echo → second result has both; `shownSettings(server, pending)` → pending when set; pending `null` → server.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. In `Lobby`, keep `pending` in a ref + state; each tap computes from `mergePendingSettings`, sends it, shows `shownSettings`; clear pending when the server's `settings` deep-equal it, or on a failed ack (snap back to server; Review Focus 5). `useFlash`: one timer in a ref, restarted on each call, cleared on unmount; replaces both `setTimeout` calls.
- [ ] **Step 4:** PASS. **Step 5:** Commit `fix(app): lobby setting taps build on each other; one Copied timer`.

### Task 4: Try again sends one rejoin

**Files:** Modify `apps/app/src/net/connection.ts:150-173, 248-252`; Test `connection.test.ts`.

- [ ] **Step 1:** Failing test "retry during a rejoin sends one room:join": socket connected, `room:join` reply held; call `connection.retry()` twice; release reply → `socket.ofType("room:join")` has length 1; status ends `connected`.
- [ ] **Step 2:** FAIL (3 joins). **Step 3:** `rejoin` keeps `let rejoining: Promise<void> | undefined`; a call while set returns it; cleared in `finally`.
- [ ] **Step 4:** PASS (existing "once per connect" test still sends one per connect). **Step 5:** Commit `fix(app): Try again doesn't send a second rejoin`.

### Task 5: Keyboard rules, layout choice, focus rings, keyboard colour

**Files:** Create `apps/app/src/ui/layout.ts`, `apps/app/src/ui/layout.test.ts`, `apps/app/src/ui/focus-ring.ts`; Modify `round-model.ts`, `round-model.test.ts`, `ui/controls.tsx`, `ui/BackHeader.tsx`, `ui/SettingsButton.tsx`, `screens/Round.tsx`, `screens/Home.tsx`.

**Interfaces — Produces:**
- `WIDE_MIN_WIDTH = 900`; `layoutFor(platform: string, width: number): "phone" | "wide"`; `useLayout(): "phone" | "wide"` (`useWindowDimensions`).
- `enterAction(index: number, answers: Answers, categories: readonly Category[]): { focus: number } | { done: true }`: not last → `{ focus: index + 1 }`; last and all filled (trimmed) → `{ done: true }`; last with blanks → `{ focus: firstBlankIndex }`.
- `focusOnStart(current: { youAreDone: boolean }, timeUp: boolean): number | null` → 0 or null.
- `focusRing(colors): ViewStyle` web-only style object (`outlineColor: accent`, `outlineWidth: 2`, `outlineOffset: 2`, `outlineStyle: "solid"`) applied via Pressable's `style={({ focused }) => ...}` (RN Web passes `focused` for keyboard focus); `{}` on native. Inputs get the same ring on focus.
- `TextLink({ label, onPress })` in `controls.tsx`: muted text button with 44 px min height and focus ring (used by top bars and "Rules").

- [ ] **Step 1:** Failing tests: `layoutFor` (web 899 phone, web 900 wide, ios 1400 phone, android 1400 phone); `enterAction` with categories `["name","country","flower","animal"]` (index 0 → focus 1; index 3 all filled → done; index 3 with country blank → focus 1; whitespace-only counts blank); `focusOnStart` (open → 0; done → null; time up → null).
- [ ] **Step 2:** FAIL. **Step 3:** Implement the functions. Round: refs per box, focus `focusOnStart` result when `current.round` changes (effect keyed on round + epoch); `onSubmitEditing` → `enterAction` (`done` calls the same `done()` the button uses, guarded by `canPressDone`); `returnKeyType` "next"/"done"; `blurOnSubmit={false}`. Add `focusRing` to Button, Chip, Segmented options, BackHeader arrow, SettingsButton, Field and Round inputs (replace the `webFocus` stub at `Round.tsx:212`). `keyboardAppearance={scheme}` on Field and Round inputs.
- [ ] **Step 4:** PASS + typecheck. Browser: Tab through Home and Lobby shows the ring on every control; a round on phone layout focuses box 1 and Enter walks to Done. **Step 5:** Commit `feat(app): keyboard play, focus rings and layout choice`.

### Task 6: Wide shell + Home wide

**Files:** Create `apps/app/src/ui/wide.tsx`; Create `apps/app/src/screens/useHome.ts`, `HomeWide.tsx`; Modify `Home.tsx` (becomes `HomePhone` + switch), `app/index.tsx` if needed.

**Interfaces — Produces:**
- `WideScreen({ context?: string, right?: ReactNode, progress?: number /* 0..1 */, children })`: top bar (logo tile 30 px accent with "L" onAccent, "Letter Rush" 15/600, context muted 14) + optional 4 px progress line (accent on `line` track) + scrolling body in the 1180 px container, top padding 40.
- `Columns({ children, gap = 48 })`, `Column({ basis: number, minWidth: number, children })`: flex row wrap.
- `WideTitle` (`Txt` with size 30–52, weight 700) as needed.
- Pattern for every screen: `export function Home() { const model = useHome(); return useLayout() === "wide" ? <HomeWide {...model}/> : <HomePhone {...model}/>; }`.

- [ ] **Step 1:** Move Home's state/handlers into `useHome()` with no JSX change to the phone version; run tests + phone screenshot diff vs `before/` (identical).
- [ ] **Step 2:** Build `HomeWide` per design doc (headline with saved nickname, two 1:1 cards, Rules `TextLink`, gear in top bar). Enter in the code box joins (as phone).
- [ ] **Step 3:** Browser: 1440 light/dark vs `laptop/02-home.png`; 900 and 1000 (cards wrap cleanly); 899 shows phone. **Step 4:** Commit `feat(app): wide shell and Home`.

### Task 7: Lobby wide

**Files:** Create `useLobby.ts`, `LobbyWide.tsx`; Modify `Lobby.tsx`.

- [ ] **Step 1:** Extract `useLobby(state)` (includes Task 3's pending settings and `useFlash`); phone unchanged (screenshot diff).
- [ ] **Step 2:** `LobbyWide`: left column (basis 540): room code 64 px letter-spaced + Copy code/Share invite secondaries; Players header with `headerLine`; seats 2-column grid (52 px tiles, avatar, HOST tag in softText, open seats dashed). Right column (basis 560): Game settings card with existing `Chip`/`Segmented`, start reason line, Start game (host). Top bar context "Lobby"; right: `TextLink` Rules, `SettingsButton`, `TextLink` "Leave room".
- [ ] **Step 3:** Browser vs `laptop/03-lobby.png` (solid accent chips win), 900 wrap, 8 seats with 16-char names. **Step 4:** Commit `feat(app): wide lobby`.

### Task 8: Round wide

**Files:** Create `useRound.ts`, `RoundWide.tsx`; Modify `Round.tsx`, `round-model.ts`, `round-model.test.ts`.

**Interfaces — Produces:** `scoresSoFar(players: readonly PublicPlayer[], rounds: readonly RoundResults[], you: string): { seatId: string; nickname: string; total: number; isYou: boolean }[]` sorted by total desc, then seat order.

- [ ] **Step 1:** Failing `scoresSoFar` tests (round 1 → all 0 in seat order; after rounds → last round's `totals`; `isYou`). **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Extract `useRound(state)` holding answers, refs, done, focus effect (Review Focus 1, 3). Phone unchanged.
- [ ] **Step 4:** `RoundWide`: left (basis 240) "Your letter" tile 240 × 240 letter 150 px accent + countdown banner; middle (basis 520) answer card with 72 px rows, label 14 muted 100 px wide, input 20 px, hint "Press Enter for the next box" with a key cap, Done right-aligned (auto width); right (basis 260) "Scores so far" list (you row soft). Top bar context "Room K7M2Q"; right: "Round 3 of 10" + timer chip; `progress` = time left / round length from `displayEnd`.
- [ ] **Step 5:** Browser: keyboard-only round at 1440 (focus box 1, Enter ×4 → Done); resize 1000 → 899 → 1000 mid-round keeps answers; vs `laptop/04-round.png`. **Step 6:** Commit `feat(app): wide round screen`.

### Task 9: Round results wide

**Files:** Create `useRoundResults.ts`, `RoundResultsWide.tsx`; Modify `RoundResults.tsx`.

- [ ] **Step 1:** Extract hook (selected player, `footer(...)` result, next-round press); phone unchanged.
- [ ] **Step 2:** `RoundResultsWide`: left (basis 340) letter 96 px + "Round N results" + "You scored 20 · 80 in total"; Standings header + "Click a player to see their answers"; rows with place, name, +round, total, chevron, selected row soft. Right (basis 560): "{Name}'s answers"/"Your answers" card, rows with picture, category, answer 18 px + note, status pill. Top bar context "Room K7M2Q · Round 3 of 10"; right: host/fallback primary button (compact, 44 px) or muted wait line from `footer`.
- [ ] **Step 3:** Browser vs `laptop/05-round-results.png`; wait line for non-host; button after 60 s. **Step 4:** Commit `feat(app): wide round results`.

### Task 10: Final scoreboard and game graph wide

**Files:** Create `useFinal.ts`, `FinalWide.tsx`, `useGraph.ts`, `GraphWide.tsx`; Modify `Final.tsx`, `Graph.tsx`; `ui/charts.tsx` only to accept a `width` prop if it doesn't already.

- [ ] **Step 1:** Extract both hooks; phone unchanged.
- [ ] **Step 2:** `FinalWide` (left basis 380: trophy circle, winner 52 px, points line, tie-break note card, Play again + See your game graph; right basis 640: standings with avatar + perfect rounds, you row soft); top bar context "Room K7M2Q · Game over", right `TextLink` "Back to home". `GraphWide`: "Your game" 40 px + three stats right; two chart cards 1:1; missed note; top bar right "‹ Back to scoreboard".
- [ ] **Step 3:** Browser vs `06`/`07` images. **Step 4:** Commit `feat(app): wide final scoreboard and game graph`.

### Task 11: Reconnecting, Rules and Settings wide

**Files:** Create `ReconnectingWide.tsx`, `RulesWide.tsx`, `SettingsWide.tsx` (+ hooks only where there is state); Modify the three screens.

- [ ] **Step 1:** `ReconnectingWide`: 460 px centred column, Try again + Leave game side by side; lobby variant "Now playing: Lobby" with no total. `RulesWide`/`SettingsWide`: 720 px column, title 30 px, top bar right `TextLink` "Back" (same back behaviour as phone, incl. close on game start).
- [ ] **Step 2:** Browser: stop server mid-game and in lobby at 1440 vs `08-reconnecting.png`; Rules/Settings in both themes; top bar at 900 px with 16-char nicknames (Review Focus 4). **Step 3:** Commit `feat(app): wide reconnecting, rules and settings`.

### Task 12: Full check, Impeccable critique (gate), polish

- [ ] **Step 1:** Re-run the Task 0 script: phone shots vs `before/` (only intended diffs: focus ring absent without keyboard, keyboard colour invisible on web); wide shots at 1440/1000/900 light and dark into `<scratchpad>/m4b/after/`.
- [ ] **Step 2:** Run `/impeccable critique` on both layouts, light and dark, using the screenshots. Apply small fixes directly (contrast, spacing slips, labels). **Show the user every bigger suggestion and wait for their OK.**
- [ ] **Step 3:** Apply approved changes (`/impeccable polish`), each as its own commit, re-running tests and screenshots.

### Task 13: Docs, verification, review, hand-off

- [ ] **Step 1:** `docs/DESIGN.md`: Round results wide top bar holds the host button / wait line; Rules and Settings wide (720 px column, Back in the top bar); Home wide shows "Rules" (History and avatar arrive with M5). `docs/PLAN.md`: tick the three 4b items and add a "Leftovers" line.
- [ ] **Step 2:** `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check` all green; `pnpm dlx expo-doctor` in `apps/app`.
- [ ] **Step 3:** One fresh reviewer (most capable model) reviews the whole branch against this plan and the design doc; fix confirmed findings.
- [ ] **Step 4:** Fast-forward `main` to the branch; tell the user main is ready to push, and how to check the wide layout in their browser.
