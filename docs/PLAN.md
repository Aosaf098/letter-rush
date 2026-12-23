# Letter Rush: build and launch plan

Work through the milestones in order. Each one ends with something that runs
and tests that pass. Tick items off as they are done.

Everything here is free until the website goes live. Going live costs a few dollars a month
for the game server once real players use it, plus a domain name if you want
one (optional).

## Milestone 0: Repo and tooling

- [x] pnpm monorepo with `apps/app`, `apps/server`, `packages/game-core`,
      `packages/wordlists`
- [x] TypeScript strict, Vitest, ESLint, Prettier
- [x] Expo app opens in the browser and on a phone with Expo Go
- [x] Server starts locally and answers a health check
- [x] Fill in the Commands section of `CLAUDE.md`

**Done when:** `pnpm test` and `pnpm typecheck` pass on an empty project.

## Milestone 1: Game rules engine (`game-core`), test-first

- [x] Answer normalisation (case, trimming, spaces)
- [x] Word-list lookup per category
- [x] Lenient matching (distance 1) that maps an answer to its list entry
- [x] Strict matching
- [x] Letter picker: skips Q, X, Z, no repeats in a game
- [x] Round scoring: validity, duplicates, 10 points each
- [x] Game totals and tie-breaks (40, then 30, then 20-point rounds)
- [x] Tests for every example in `docs/SPEC.md`

**Done when:** every rule in the spec has a passing test.

## Milestone 2: Word lists

- [x] Countries: official names only
- [x] Flowers and fruits: common English names, including alternates such as
      Eggplant and Aubergine
- [x] Animals: common English names
- [x] First names: a large list from an open dataset with a licence that
      allows use in the game
- [x] Emoji for fruits, flowers and animals where one exists (see
      `docs/DESIGN.md`)
- [x] A script that checks the lists for duplicates and bad entries

**Done when:** each letter (except Q, X, Z) has answers in every category.

## Milestone 3: Game server

- [x] Create a room (returns a short code), join by code, 4 to 8 players
- [x] Host settings: rounds, timer, spelling mode, 4 of 5 categories
- [x] Server-run rounds: letter, timer, 10-second countdown when the first
      player finishes
- [x] Pick letters with `pickLetter(used, random, usableLetters(lists,
      categories))`, and pass the prepared lists to `validateSettings`, so a
      letter a chosen category can't answer is never picked
- [x] Collect answers, score with `game-core`, broadcast results
- [x] Never pass repeated player IDs or repeated categories to `scoreRound`:
      check the host's settings with `validateSettings` before the game
      starts, and keep each player ID once in a room (a rejoin takes back the
      same seat, it doesn't add a second one). Repeats give wrong scores
      (a player cancels themselves; one answer counted four times)
- [x] Rejoin with the same player ID; missed rounds score 0
- [x] Rooms created and found only through the `RoomDirectory` interface
      (in-memory for now); games saved only through `GameRecorder`
- [x] Integration tests that simulate several players

**Done when:** a scripted test plays a full game with 4 fake players,
including one who disconnects and rejoins.

## Milestone 4a: The full game in the phone layout

- [x] Home: create room or join with code, choose nickname; How to play
      (now the Rules page)
- [x] Lobby: player seats, host settings (4 of 5 categories), start button
- [x] Round screen: letter, the chosen categories' inputs, timer, Done button
      that starts the countdown
- [x] Round results (tap a player to see their answers) and final scoreboard
      (Play again, Back to home)
- [x] "See your game graph" screen: points per round and running total
- [x] Reconnect handling (automatic rejoin) and clear error states
- [x] Answer pictures: flag images, word-list emoji, name avatars
- [x] Light and dark mode; every screen shows the host's chosen categories
- [x] Dev-only `?player=N` to play several players in one browser

**Done when:** 4 players, some on the phone app (Expo Go) and some in
browsers, can play a full game together against a locally running server.

## Playtest fixes (after 4a)

- [x] Host starts each round ("Start next round", "Show final scores");
      host hand-over during the game
- [x] Name rule: any name-like answer; "not a name" for other lists'
      words; "doesn't look like a name" junk filter; no typo correction
- [x] Lenient mode forgives repeated letters ("Nicaraguaaaa")
- [x] Lobby highlights: solid accent chips and segmented options
- [x] Settings screen: Light / Dark / Use device setting
- [x] Rules page from Home and the lobby

## Milestone 4b: Wide layout, keyboard, design pass

- [x] Wide layout for the website at 900 px and up (see `docs/DESIGN.md`)
- [x] Keyboard support: first answer focused, Enter moves between answers,
      Enter in the last box presses Done, visible focus rings
- [x] Design pass with Impeccable
- [x] Leftovers: lobby setting taps build on each other, one rejoin from
      Try again, one Copied timer, host Leave mid-game hands over at once,
      long dashes in names, phone keyboard follows light/dark

## Milestone 5: Accounts and history

- [x] Supabase project (free tier): Auth with email and Google
- [x] Welcome screen: sign in with email or Google, or play as guest
- [x] Server verifies Supabase tokens; guests keep working with no account
- [x] Save each finished game for signed-in players
- [x] History screen: past games, tap one to see standings and answers
- [x] Delete account and history from inside the app

**Done when:** a signed-in player finishes a game and sees it in their
history, and a guest can still play a full game.

## Milestone 6: Deploy to the web (free plans only)

Website on Vercel Hobby (https://letter-rush-app.vercel.app), game server on
Render Free, Supabase Free. Setup and updates: `docs/DEPLOY.md`.

- [x] Make the server's `start` script work after a production-only install
      (`tsx` moved to `dependencies`); Render Blueprint in `render.yaml`
- [x] Website build settings in `apps/app/vercel.json`
- [x] Log the allowed origins at startup (and when the default was used);
      `*` in `ALLOWED_ORIGINS` refuses to start
- [x] Startup warning when the Supabase keys are missing (or only one is set)
- [x] Rate limit per connection (20 messages at once, 10 a second; a
      connection that floods for 10 seconds is cut off)
- [x] Refuse malformed sign-in tokens without a call to Supabase
- [x] "Waking up the server" screen while the sleeping free server starts
- [x] Hide email sign-in until custom SMTP (moved to "Later: email sign-in")
- [x] Favicon, page title, description and link preview image
- [x] Privacy policy page (`/privacy`), linked from Welcome and Settings
- [x] Share message includes the live link (`/?code=K7M2Q`), and the code
      survives Welcome and Google sign-in
- [x] Load-test script (`apps/server/load/`)
- [x] Deploy guide (`docs/DEPLOY.md`)
- [x] Deploy the game server on Render
      (https://letter-rush-server.onrender.com) and the website on Vercel;
      set their environment variables (`docs/DEPLOY.md` A and B)
- [x] Add the live site to Supabase's Site URL and Redirect URLs, and to
      Google's JavaScript origins (`docs/DEPLOY.md` C and D)
- [x] Publish the Google OAuth consent screen (out of "Testing"), so anyone
      can sign in with Google, not only the listed test users
- [x] Load test against the live server, within the free plan (23 Dec
      2026, two 10-minute runs, guest bots, `apps/server/load/`):
      **275 rooms (1,100 players) with no errors or dropped connections and
      replies under 500 ms** (p95 331 ms). Replies held at about 215 ms
      (mostly network time) up to 225 rooms (900 players) and started to
      rise at 250 rooms. The test stopped at its 10-minute limit, so the
      true ceiling is higher. Bots finish a round in about 10 seconds, far
      busier than real players, so real games load the server less. Plan
      on one free server for about 200 rooms at once.
- [x] Live checks (23 Dec 2026): a full 5-round game on the live site (host
      on the wide layout, a friend who joined through the share link on the
      phone layout, two bots); game sockets from other sites refused; link
      preview tags, `og.png` and `/privacy` served. Cold start from sleep:
      the waking screen showed and Home was ready about 15 s after opening
      the site. Still for you: Google sign-in with an account that isn't a
      test user (then the game in History), and Expo Go on the live server
- [ ] Play a few full games with friends on the live site and fix what they
      report

**Done when:** friends can open the link, sign in or play as guests, and
finish games with no blocking bugs. The phone app (through Expo Go) can
join the same live games.

## Later: email sign-in (needs your own domain)

Email sign-in is built but hidden (`EXPO_PUBLIC_EMAIL_SIGNIN`), because
Supabase's built-in sender only reaches the project's team, a few emails an
hour, and free email providers need a domain you own.

- [ ] Connect your own domain (to the website on Vercel, and verified with the
      email provider)
- [ ] Set up our own email provider (custom SMTP) for Supabase Auth (such as
      Resend's free tier): **Project Settings → Authentication → SMTP
      Settings**
- [ ] Edit the "Magic Link" and "Confirm signup" templates to show the
      6-digit code (`{{ .Token }}`) as well as the link (see
      `supabase/README.md`)
- [ ] Set `EXPO_PUBLIC_EMAIL_SIGNIN=on` in Vercel and redeploy

## Later: scale up (only when real players need it)

- [ ] Move `RoomDirectory` to Redis so several game servers can share it
- [ ] Run several game servers behind a load balancer; route each room's
      players to the server that hosts it
- [ ] Turn `GameRecorder` into a queue that saves games in batches
- [ ] Add servers automatically as traffic grows

## Later: word lists and names

- [ ] Move the word lists into a database, with an admin page to add,
      edit and remove entries without a new release
- [ ] An AI check for unknown names (answers that pass the name rules but
      aren't on the names list), saving each verdict so the same name is
      only checked once

## Later: publish the phone apps

- Apple Developer Program ($99 a year) and Google Play developer account
  ($25 once)
- Add Sign in with Apple: Apple requires it (or an equivalent) when an
  iPhone app offers Google sign-in
- Store listings, screenshots, beta testing, and review
