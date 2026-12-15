# Milestone 1: Game rules engine (`game-core`): design

Status: approved by user 2026-12-15.

## Intent

Put every game rule from `docs/SPEC.md` into `packages/game-core` as pure,
test-first TypeScript. The server (Milestone 3) scores rounds and the app
(Milestone 4) shows results by calling these functions, and neither
re-implements a rule. Success is the PLAN.md "done when": every rule in the
spec has a passing test, including every example in the spec.

## Goals

- Answer normalisation: capitals, trimming, repeated spaces, accents,
  hyphens, apostrophes and full stops.
- Checking one answer against the word lists, in strict and lenient mode,
  with a reason when it is invalid.
- Lenient matching: Damerau-Levenshtein distance 1 (one missing, extra,
  wrong or swapped letter), mapping a typo to its list entry.
- Letter picker: skips Q, X, Z; no repeats within a game.
- Round scoring: validity, duplicates per category, 10 points each.
- Game standings: totals, the three tie-breaks, joint winners.
- Host settings check: rounds, timer, spelling mode, exactly 4 different
  categories.

## Non-goals

- Real word lists. They arrive in Milestone 2. `game-core` takes word lists
  as an input, and tests use small hand-made lists holding the spec's
  example words.
- Rooms, timers, the 10-second countdown, players joining or rejoining
  (Milestone 3). `game-core` only needs to know that a player with no
  answers in a round scores 0.
- The end-of-game graph's numbers (best round, perfect rounds) and any UI
  text (Milestone 4).
- Saving games (Milestone 5).

## Anti-goals

- Any rule implemented outside `game-core`, or duplicated in server or app.
- A hard-coded set of four categories anywhere. Everything follows the
  host's chosen 4 of the 5.
- Randomness or I/O inside the rules: no `Math.random`, no clock, no file or
  network access. Randomness is passed in.
- English UI strings inside `game-core`. Invalid answers carry a structured
  reason; the app turns it into text.

## Constraints

- TypeScript strict with `noUncheckedIndexedAccess`; pure functions; no new
  runtime dependencies (Damerau-Levenshtein distance 1 is a few lines).
- Vitest, test-first. Every rule in `docs/SPEC.md` has at least one test,
  including the named examples.
- `game-core` must not import `@letter-rush/wordlists` (data stays in its
  own package; Milestone 2 decides the entry shape).
- Fast enough for one server to score a round for 8 players against lists of
  tens of thousands of names without noticeable delay.

## Approaches considered

1. **Pure functions with word lists passed in (chosen).** Tests use small
   fixture lists, Milestone 2 swaps in real data without touching the rules,
   and the server prepares the lists once at startup.
2. **`game-core` imports `@letter-rush/wordlists` directly.** Simpler calls,
   but the rules would be tested against lists that are empty until
   Milestone 2, and every test would depend on data files.
3. **Validation on the server, `game-core` only scores.** Breaks the
   CLAUDE.md rule that all rule logic lives in `game-core`.

## Decisions

### Rule decisions (from the user, now in `docs/SPEC.md`)

- Joint winners when still tied after the three tie-breaks.
- Banned names (Holland, Burma, Israel) are banned in Country only.
  "Israel" is valid in a Name round when the names list has it.
- A leading "The" is ignored everywhere, including the letter check.
- A list entry can have alternate forms ("Czechia" / "Czech Republic"); all
  forms of one entry are one answer for validity and duplicates.

### Who calls what (my call, from CLAUDE.md's "server is authoritative")

Only the server calls `prepareWordLists`, `checkAnswer`, `scoreRound`,
`pickLetter` and `rankPlayers`. The app only displays what the server sends,
so every result type is plain JSON-safe data (no classes, Maps or
functions), and the prepared index never ships to phones or browsers. The
app may import the constants and types (categories, settings options,
invalid reasons) to render screens.
- Accents ignored; hyphens count as spaces; apostrophes and full stops
  ignored; in both modes.
- An answer that is exactly an entry on any list (any category) or on the
  banned list gets no typo help.
- The answer as typed must start with the round's letter.
- One typo from two or more entries: invalid, with a reason naming those
  entries ("too close to Lion and Loon").
- Duplicates are checked within each category; the same word may score in
  two categories; close but different entries (Jon, John) are different
  answers; timers are 45, 60 or 90 seconds.

### Normalisation

`normaliseAnswer(text)`, applied to answers and list entries alike:

1. Unicode NFD, then remove combining marks (accents).
2. Lower-case.
3. Hyphens (`-`, and the Unicode hyphen/dash characters) become spaces.
4. Apostrophes (`'`, `’`, `‘`, `` ` ``) and full stops are removed.
5. Trim, and collapse runs of whitespace to one space.
6. If the result starts with `"the "` and something follows, drop that
   `"the "` ("The Netherlands" → "netherlands"; "The" alone stays "the").

The result is the comparison key. Duplicates, exact matches and typo
distance all use keys. An answer whose key is empty is blank.

### Word lists

Input shape (what the server passes in, built from Milestone 2 data):

```ts
type WordEntryInput =
  | string                                         // "Pineapple"
  | { name: string; alternates?: readonly string[] }; // { name: "Czechia", alternates: ["Czech Republic"] }

type WordListInput = Record<Category, {
  entries: readonly WordEntryInput[];  // display forms, e.g. "Côte d'Ivoire"
  banned?: readonly string[];          // country only today: ["Holland", "Burma", "Israel"]
}>;
```

An entry's **forms** are its name plus its alternates. Its **entry key** is
the key of its name; that is what duplicates group by and what a valid
result reports. Milestone 2 builds its data to this shape (it may add an
emoji field later; `game-core` ignores unknown fields).

`prepareWordLists(input)` builds an index once: for each category, every
form's key mapped to its entry, forms grouped by first letter for typo
search, the banned keys, and one set of every form key and banned key across
all categories (for the "different word" rule). All checking functions take the prepared index. Building it is
the only costly step, so the server does it once at startup.

### Checking one answer

`checkAnswer({ text, category, letter, mode }, lists)` returns one of:

- `{ status: "valid", entry, key, corrected }`: `entry` is the matched
  entry's name in display form (e.g. "Czechia" even when "Czech Republic"
  was typed), `key` its entry key, `corrected` true when a typo was
  forgiven.
- `{ status: "blank" }`
- `{ status: "invalid", reason }` where `reason` is one of
  `{ code: "wrong-letter" }`, `{ code: "banned" }`,
  `{ code: "not-in-list" }`, `{ code: "different-word" }`,
  `{ code: "ambiguous", candidates: string[] }` (entry names, sorted).

Steps, in order:

1. Key is empty → blank.
2. Key doesn't start with the round's letter (after normalisation, so
   "Écuador" counts as E and "The Netherlands" counts as N) → invalid,
   `wrong-letter`.
3. Key equals a form key of this category → valid, mapped to that form's
   entry. (The form starts with the letter, because the key does.)
4. Key is on this category's banned list → invalid, `banned`.
5. Strict mode → invalid, `not-in-list`.
6. Lenient: key equals any form key or banned key in any category →
   invalid, `different-word` (it's a real word, not a typo).
7. Lenient: collect this category's forms that start with the round's
   letter and are within Damerau-Levenshtein distance 1 of the key, then
   reduce them to their distinct entries.
   - no entry → invalid, `not-in-list`
   - exactly one entry → valid, mapped to it, `corrected: true` (two forms
     of the same entry are not "two words")
   - two or more entries → invalid, `ambiguous`, candidates = their names.

Distance is measured on keys, spaces included ("Netherland" → "Netherlands",
"Newzealand" → "New Zealand").

The letter passed in is one of `ROUND_LETTERS`, upper or lower case.

### Scoring a round

`scoreRound({ letter, mode, categories, players, answers }, lists)`:

- `categories` is the host's 4; `players` is every player ID in the game;
  `answers[playerId]?.[category]` is the text typed (missing = blank, so a
  player who missed the round scores 0).
- Each answer is checked. Within each category, valid answers are grouped by
  their matched entry key (so different forms of one entry, or a typo and
  the correct spelling in lenient mode, are one group); any key held by two or more players scores 0 for
  all of them (`duplicate`); a key held by one player scores 10.
- Returns, per player, each category's check result and points, and the
  round total (0 to 40). Each answer carries its status, the matched entry
  (so the app can show "read as Mango"), the reason code if invalid, and
  `sharedWith`: the other players whose valid answer matched the same entry
  (so the app can show "Omar too"). Added at user request.

### Letters

`ROUND_LETTERS` is A–Z without Q, X, Z (23 letters).
`pickLetter(usedLetters, random)` picks uniformly from the unused ones using
`random()` (a function returning `[0, 1)`, like `Math.random`, passed in by
the server). It throws if none remain, which can't happen in a valid game
(at most 20 rounds).

### Standings

`rankPlayers(roundTotalsByPlayer)` takes each player's round totals in round
order (the server records 0 for missed rounds) and returns every player with
total, counts of 40/30/20-point rounds, and a place. Sort: total, then
40-point rounds, then 30, then 20, all descending. Players equal on all four
share a place (1, 1, 3 style). Winners are everyone in place 1.

### Settings

Constants `ROUND_COUNT_OPTIONS = [5, 10, 12, 15, 20]`,
`TIMER_SECONDS_OPTIONS = [45, 60, 90]`, `SPELLING_MODES = ["strict",
"lenient"]`, `POINTS_PER_ANSWER = 10`. `validateSettings(settings)` returns
a list of problems (empty when valid): unknown round count, unknown timer,
unknown mode, not exactly 4 categories, repeated or unknown categories.

## Left to the builder

- File layout inside `packages/game-core/src` and internal helper names.
- Exact TypeScript type names, as long as the public functions above exist
  and are exported from the package index.
- How the prepared index stores data, as long as checking one answer
  doesn't scan every entry in every category.

## Verification

- `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check` pass.
- A test exists for every rule in `docs/SPEC.md` "Answer validity",
  "Spelling modes", "Scoring", "Winning" and "Game setup", and for each
  named example: Holland/Netherlands, Burma/Myanmar, Palestine/Israel,
  Eggplant/Aubergine, Monkey, Pineapple/Pinapple in both modes, Brazill,
  Tulipp, Netherland, Pearl/Pear, Ineapple, Lion/Loon, Jon/John,
  Côte d'Ivoire variants, Guinea-Bissau, Rose as Name and Flower, Israel as
  a Name, The Netherlands / The Gambia, Czechia / Czech Republic as one
  answer, the three tie-breaks and joint winners.
