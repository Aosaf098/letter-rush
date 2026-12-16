# Playtest fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the changes from the first real playtest: host-started rounds, a looser Name rule with a junk filter, repeated letters forgiven in lenient mode, stronger lobby highlights, a theme setting and a full Rules page.

**Architecture:**
- **Rules** (names, repeated letters) go in `packages/game-core`, test-first, and the server picks them up unchanged.
- **Host-started rounds** change the protocol (a new `round:next` request, and `nextAt` removed from results) and the server's `Room`.
- **App changes** (theme, Rules, lobby, results footer) are screens plus small pure models with tests.

**Tech stack:** existing only. No new libraries: lucide's `Settings` icon is already installed, and the saved theme uses the AsyncStorage the app already has.

**Spec:** `docs/SPEC.md` (updated in Task 1 with the rulings below), `docs/DESIGN.md`.

**Branch:** `playtest-fixes`. Native execution, then one fresh reviewer for the whole branch, then fast-forward main.

## Global constraints

- Never hard-code the four categories. The Rules page lists all five and says the host picks 4.
- Wording follows DESIGN.md: short, plain sentences, no exclamation marks, no emoji in buttons, titles or menus.
- Players are named by nickname on screen. Messages use seat IDs only.
- Countdowns come from server time. Between rounds there is no countdown any more.
- Every tappable thing is at least 44 × 44 px.

## Rule → test map

| Rule (goes into SPEC.md) | Test |
| --- | --- |
| Name: any name-like answer is valid in both modes (letters, spaces, hyphens and apostrophes only, at least 2 letters, starting with the round's letter), even when it isn't on the list | game-core `check-answer.test.ts`: "Aosaf", "Namir", "Nomrud" valid in N/A rounds, strict and lenient |
| Name: no typo correction; duplicates only when tidied spelling is equal | `score-round.test.ts`: "Aosaf" + "Asaf" both score; "aosaf " + "Aosaf" cancel; lenient "Jon"/"John" both score |
| Name: never "too close to two words" | `check-answer.test.ts`: a name one letter from two listed names is valid, `corrected: false` |
| Junk filter, reason "doesn't look like a name": no vowel (a e i o u y); the same letter 3+ times in a row; more than 4 consonants in a row; a 1–2 letter unit repeated (Q1) | `check-answer.test.ts`: "fffss", "xkcd", "qwrtz", "Ababab", "Nnnamir" invalid with `code: "not-name-like"`; "Wynn", "Mohammed" valid |
| Listed names always pass (Q2) | "Armstrong" and "Gottschalk" valid; "Israel" still valid as a Name |
| Characters outside letters, spaces, hyphens and apostrophes, or fewer than 2 letters → "doesn't look like a name" (Q3) | "Am1r", "J.R.", "A" invalid; "Mary-Jane", "O'Neil", "José" valid; "Zoë" and "Zoe" are duplicates |
| Lenient: runs of one letter collapse before comparing, on both the answer and the list | "Nicaraguaaaa" → Nicaragua (`corrected: true`) and a duplicate of "Nicaragua"; "Gooseberry" and "Goooseberry" read as Gooseberry; "Nicaraguaaaa" with one more typo still matches |
| Strict mode unchanged | "Nicaraguaaaa" invalid in strict |
| The "different word" check still uses the answer as typed (Q5) | Fruit round: "Chilee" is still read as Chili, not blocked as the country Chile |
| No collisions after collapsing | `wordlists` data test: no two entries (or an entry and a banned name) collapse to the same key |
| The host starts each round. No automatic countdown between rounds | server `room-rounds.test.ts`: results stay; `round:next` by the host starts round N+1; a guest gets `not-host`; a stale `round` gets `wrong-phase`; a press during a round gets `wrong-phase` |
| After the last round the host presses "Show final scores" | `room-rounds.test.ts`: `round:next` after the last round sends `game:finished` |
| The game is saved when the last round is scored (Q6) | `room-rounds.test.ts`: the recorder is called once, at the last round's results, before Show final scores |
| Host hand-over after 15 s now applies during the game too (Q7) | `room-host.test.ts`: the host drops between rounds and the next player becomes host after 15 s; the old host returns as a guest; same mid-round |
| Hand-over when someone reconnects after the host has been gone 15 s or more (Q7) | `room-host.test.ts`: nobody is connected when the timer fires; a guest reconnects and becomes host |
| Rejoin while waiting shows the last results with the right footer | `room-rejoin.test.ts` snapshot; app `results-model.test.ts` footer for host and guest |
| Lobby highlights: solid accent with onAccent text | `controls` style helper test (`selectedStyle`), plus a screenshot check |
| Theme: Light / Dark / Use device setting; default device; saved on the device | `theme-preference.test.ts`: resolve(pref, deviceScheme); load/save with a memory store; a bad stored value falls back to device |
| Rules page covers every player rule | `rules-content.test.ts`: the text uses the live values (round options, timers, 4–8 players, skipped letters Q/X/Z, 10/40 points, 10 s countdown, tie-break order) taken from game-core and protocol, so it can't drift |
| Results footer: host button and guest wait line | `results-model.test.ts`: "Start next round" / "Show final scores"; "Waiting for Sam to start the next round." / "Waiting for Sam to show the final scores." (Q6) |
| End to end with Animal chosen | `app-e2e.test.ts` updated: the host client calls `nextRound()` after each round |

## Tasks

### Task 1: Docs

- **SPEC.md:**
  - Round flow steps 4–5: the host starts each round, the wait line, Show final scores.
  - Room details: hand-over during the game.
  - Name section: name-like answers and the junk filter.
  - Lenient: repeated letters collapse.
  - How answers are compared: names are never corrected.
- **DESIGN.md:**
  - Components: chips and segmented options selected = accent background with onAccent text.
  - Wording: "doesn't look like a name", and the results footer lines.
  - Screens: Settings (theme) and Rules, which replaces How to play; a gear icon on Home and in the lobby.
  - Remove "Next round starts in 10 seconds".
- **PLAN.md "Later":** word lists in a database with an admin page; an AI check for unknown names with saved verdicts.

Commit: `docs: rules from the first playtest`.

### Task 2: game-core: Name rule and junk filter

- **Files:**
  - `packages/game-core/src/names.ts`: `looksLikeName(key: string): boolean`, which runs on the tidied key.
  - `check-answer.ts`: the Name branch runs before the list lookup.
  - New `InvalidReason` `{ code: "not-name-like" }`.
- **Order for Name:** blank → wrong letter → on the list → valid. Otherwise, if the characters fail or `looksLikeName` fails → `not-name-like`. Otherwise → valid with `entry` set to the typed text (trimmed), `key` the tidied key, `corrected: false`.
- **Characters** are checked on the raw text: `^[\p{L}\p{M}\s'’‘\-‐‑]+$`. Letters are counted on the tidied key.
- **Junk checks** run on the tidied key (accents folded, so é counts as a vowel), with consonant runs counted within each word. Vowels: a e i o u y.
- **Tests:** the rows above. Write them first and watch them fail.

### Task 3: game-core: repeated letters in lenient mode

- **Files:**
  - `normalise.ts`: `collapseRepeats(key)`, where `(.)\1+` becomes `$1`.
  - `wordlists.ts`: a second index keyed by collapsed form.
  - `check-answer.ts`.
- **Lenient flow after the exact and banned checks:**
  1. The block check on the typed key, unchanged.
  2. An exact match on the collapsed key.
  3. Distance 1 between collapsed keys.
  4. The ambiguity rule as today.

  A match found through collapsing is `corrected: true`, so the results say "read as Nicaragua".
- **Banned names:** the banned check also tries the collapsed key, so "Hollland" stays banned and is never read as anything.
- **Data test:** no collapse collisions in the shipped lists. None exist today; I checked.

### Task 4: Protocol and server: host starts each round

- **Protocol:**
  - Remove `RESULTS_SECONDS` and `RoundResults.nextAt`. `last` stays.
  - Add client→server `"round:next": (p: { round: number }, ack) => void`, where `round` is the round whose results are showing.
- **Room:**
  - `scoreCurrent` no longer schedules anything. On the last round it records the game (standings computed then).
  - `nextRound(playerId, round)`:
    - not host → `not-host`.
    - Not waiting after that round → `wrong-phase`.
    - Otherwise → `startRound(round + 1)`, or `finish()`, which now only sends `game:finished` and switches phase.
- **Hand-over:**
  - `disconnect` starts the 15 s host timer in both lobby and playing.
  - `handOverHost` allows both phases.
  - `join` (reconnect) hands over at once when the host has been gone 15 s or more. A `hostGoneSince` timestamp is kept for this.
- **Socket handler** for `round:next`.
- **Tests:** existing tests that waited `RESULTS_SECONDS` switch to an explicit `nextRound` (helper `toRound`).

### Task 5: App: results footer and connection

- `connection.nextRound(round)` is an ack request with the same offline rules as the others.
- `results-model.ts`: `footer(results, isHost, hostName)` returns `{ kind: "button", label }` or `{ kind: "wait", text }`.
- `RoundResults.tsx`:
  - The host gets a primary button, disabled while sending. An error shows a banner.
  - A guest sees the wait line.
- **Reducer:** `round:results` has no `nextAt`. The `room:host-changed` event during play updates who sees the button.
- **e2e test** updated.

### Task 6: App: lobby highlights

- `controls.tsx`: Chip and Segmented selected state = `accent` background with `onAccent` text and an accent border of the same width as before, so sizes don't jump. The style comes from a pure `selectedStyle(colors, selected)`, which is tested.

### Task 7: App: theme setting

- **Files:**
  - `src/theme/theme-preference.ts`:
    - `type ThemePreference = "light" | "dark" | "device"`
    - `resolveScheme(pref, device)`
    - `loadPreference(store)` and `savePreference(store, pref)`, with key `letter-rush:theme`.
  - `ThemeProvider` in `theme.tsx`: `useTheme()` reads it.
  - Route `app/settings.tsx` and screen `Settings.tsx`:
    - BackHeader "Settings", then the section "Appearance".
    - A Segmented control: Light / Dark / Use device setting.
  - A gear `IconButton` ("Settings") on Home (top right) and in the lobby header (BackHeader `right`).
- **Web:** the status bar and page background follow the chosen scheme.

### Task 8: App: Rules page

- **Files:**
  - `app/rules.tsx` replaces `how-to-play.tsx`. Keep a redirect from `/how-to-play` so old links work.
  - `src/screens/Rules.tsx`.
  - `src/logic/rules-content.ts`: sections of plain sentences, built from game-core and protocol constants.
- **Sections:**
  - The game
  - Categories
  - Valid answers, with one line per category including the Name rule and the junk filter
  - How answers are compared
  - Spelling modes
  - Scoring and duplicates
  - Finishing a round (Done, 10 s, all Done)
  - Between rounds (the host starts the next round)
  - Leaving and rejoining (missed rounds score 0, Done answers count, 15 s host hand-over)
  - Winning and tie-breaks
- **Home:** a secondary button "Rules" under Join, replacing the small text link.
- **Lobby:** a text button "Rules" under the settings card.

### Task 9: Check in the browser, review, merge

- Run a 4-tab Playwright game, covering:
  - host buttons and the guest wait line
  - the host dropping between rounds, then the hand-over
  - the theme switch persisting across a reload
  - Rules from Home and from the lobby
  - screenshots of the lobby highlights in light and dark
- Run verify (tests, typecheck, lint, format, expo-doctor).
- One fresh reviewer, then one fix pass, then fast-forward main.

## Review focus

1. A double tap on Start next round, or a stale tap after a fast round, must never skip a round. The `round` field and a disabled button cover this; there is a test for each.
2. The host is gone between rounds and nobody else is connected when the 15 s ends. The next player to reconnect must get host, or the game is stuck.
3. A name with accents or apostrophes ("Zoë", "O'Neil") must pass, and its duplicate check must match the tidy rules.
4. Collapsing must not make a correct spelling invalid ("Gooseberry", "Apple"), or let a banned name through.
5. The theme must not flash the wrong scheme for long on a cold start. Native waits for the stored value before the first render (as fonts already do).
