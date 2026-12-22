# Milestone 5: Accounts and history: design

## Why

Players who sign in keep a record of every game they finish: the standings,
their own answers and their game graph. Guests keep playing exactly as they
do today. The server stays the only thing that writes history, so nobody can
fake a result.

## Goals

- Welcome screen (phone and wide): Continue with Google, Continue with email
  (a 6-digit code), or Play as guest.
- Signed-in players: nickname pre-filled; avatar and History in the top bar.
- History (phone and wide): past games newest first; one game shows its
  standings, my answers per round and my game graph.
- The server verifies Supabase tokens and saves finished games for signed-in
  players through the existing `GameRecorder` interface.
- Row-level security: a player can read only their own games, and nobody but
  the server can write them.
- Delete my account and history from inside the app.
- Works on the website and in Expo Go.

## Non-goals

- Terms and Privacy pages (M6), our own email provider (M6), publishing the
  Google consent screen (M6), Sign in with Apple and the native Google
  account picker (store release).
- Passwords, profile photos, editing an account, sharing a saved game.
- Adding a guest's earlier games to an account (the spec says they are not
  added).

## Anti-goals (a failure even if it works)

- A guest game that behaves differently from today.
- The secret key, or anything able to write history, inside the app.
- One player able to read another player's history or player ID.
- A game record lost for everyone because one player's save failed.

## Decisions (made with the user, 2026-12-22)

| Topic | Decision |
| --- | --- |
| Email sign-in | Both a sign-in link and a 6-digit code (Supabase email OTP), no passwords. The default Supabase template only has the link (template edits need custom SMTP, M6); the code works once M6 adds `{{ .Token }}` to the templates. (Revised 2026-12-22.) |
| Storage | One `game_history` row per signed-in player per game (approach A, below). |
| Same account twice in one room | The second device is refused: "You're already in this room on another device." |
| Signed-in player leaves mid-game | The game is still saved for them when it finishes, with 0 for missed rounds. |
| When Welcome shows | On first open, and again after signing out or deleting the account. The choice is remembered on the device. Guests get a "Sign in" link on Home. |
| Changing account | Only from Welcome, Home or Settings, never inside a room. A seat's account is fixed when the seat is taken. |
| Terms / Privacy line on Welcome | Left out until M6 adds the pages. |
| Avatar | The display name's initial on a `soft` circle (the existing Avatar style). No Google photo. |
| Nickname | Pre-filled with the nickname last used on this device, otherwise the display name (cut to 16 characters). |
| Display name | The Google first name (`given_name`, else the first word of `full_name`), otherwise the part of the email before "@". |

### SPEC.md wording to add under "Accounts and history"

- Signing in with email sends a 6-digit code to that address; the player
  types it into the app.
- The choice made on the Welcome screen is remembered on the device. Signing
  out or deleting the account shows the Welcome screen again.
- A player's account is fixed when they take a seat: signing in or out
  happens outside rooms, and rejoining keeps the seat's account.
- One account can hold only one seat in a room. Joining the same room with
  the same account on a second device is refused.
- A finished game is saved for every signed-in player who has a seat when it
  ends, including players who were disconnected (missed rounds score 0).
  An abandoned game is not saved for anyone.

## Approaches considered (storage)

- **A: one row per player per game (chosen).** The row holds the date,
  settings, every player's nickname and final standing, and that player's
  own rounds (letter, answers with their status, points). RLS is one rule
  ("your rows only"), deleting an account deletes only that player's rows,
  and the row never holds anyone's player ID or anyone else's answers.
  Costs: the shared part (settings, standings) is copied into each
  signed-in player's row; at 8 players that is a few KB per game.
- **B: shared `games` table plus `game_players`.** Tidier if games are ever
  shared between accounts, but RLS needs a join, account deletion leaves
  shared rows behind, and nothing in the spec needs it.

## Design

### Supabase (set up by the user, plus one SQL file from us)

`supabase/migrations/0001_game_history.sql`, run once in the SQL Editor:

```sql
create table public.game_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  room_code text not null,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  settings jsonb not null,      -- categories, rounds, timer, spelling
  standings jsonb not null,     -- [{ seatId, nickname, place, total, rounds40, rounds30, rounds20 }]
  my_seat_id text not null,
  my_place int not null,
  my_total int not null,
  rounds jsonb not null,        -- my rounds: [{ round, letter, total, missed, answers }]
  unique (user_id, room_code, started_at)
);
create index game_history_user_ended on public.game_history (user_id, ended_at desc);
alter table public.game_history enable row level security;
create policy "read own games" on public.game_history
  for select to authenticated using ((select auth.uid()) = user_id);
-- No insert/update/delete policies: only the server's secret key writes.
```

The `unique` constraint makes a repeated save harmless. `on delete cascade`
removes a player's history with their account.

### Server

- **Config:** `SUPABASE_URL` and `SUPABASE_SECRET_KEY`, both optional. If
  either is missing the server starts with accounts off (prints a warning):
  tokens are ignored, everyone plays as a guest, nothing is saved. Tests and
  CI need no keys.
- **`AccountVerifier` interface:** `verify(token) → { userId } | null`.
  Supabase version uses `auth.getClaims(token)` (checks the signature
  against the project's public keys, no shared secret). Tests use a fake.
- **Protocol:** `room:create` and `room:join` take an optional
  `accessToken`. New error codes: `account-in-room` ("You're already in this
  room on another device.") and `signed-out` ("Your sign-in has expired.
  Sign in again, or play as a guest.").
- **Seats:** a seat gets an optional `userId`, set only when the seat is
  first taken. A new seat with a token that fails verification is refused
  with `signed-out` (rather than silently playing unsaved). Rejoining an
  existing seat ignores the token, so a reconnect never fails over sign-in.
  `userId` never appears in any message to clients.
- **Recording:** `GameRecord.players[]` gains `userId?`. A pure
  `historyRows(record)` builds one row per signed-in player.
  `SupabaseGameRecorder` inserts each row on its own, so one failed row
  (e.g. an account deleted mid-game) doesn't lose the others; failures are
  logged. No signed-in players → no database call.
- **`DELETE /account`** (HTTP, `Authorization: Bearer <token>`): verifies the
  token, deletes the user's `game_history` rows, then deletes the user with
  the admin API. Answers CORS preflight for `ALLOWED_ORIGINS` only.
  Responses: 204 done, 401 bad token, 503 accounts off, 500 failed.

### App

- **Libraries (new):**
  - `@supabase/supabase-js`: sign-in, session refresh, reading history
    with RLS (app) and verifying tokens, saving games, deleting accounts
    (server). One library instead of a Postgres driver plus a JWT library.
  - `expo-web-browser`: opens Google sign-in in a browser sheet in Expo
    Go and returns to the app.
  - `@expo-google-fonts/roboto`: Google's sign-in button guidelines use
    Roboto Medium.
- **Config:** `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (designed to be public). If
  missing, the app runs guest-only and skips Welcome (dev warning).
- **Auth state** (`src/auth/`): a Supabase client storing its session in
  AsyncStorage (localStorage on the web) under a key that includes the dev
  `?player=N` number, so test tabs can be different accounts. An
  `AuthProvider` exposes `status` (`loading` / `welcome` / `guest` /
  `signedIn`), `displayName`, `email`, `sendCode`, `verifyCode`,
  `signInWithGoogle`, `signOut`, `deleteAccount`, `accessToken()`.
- **Google:** web: `signInWithOAuth` with `redirectTo` =
  `<origin>/auth/callback`; the `auth/callback` route swaps the code for a
  session and goes Home. Expo Go: same call with `skipBrowserRedirect`, the
  URL opened by `WebBrowser.openAuthSessionAsync`, redirect
  `Linking.createURL("auth/callback")` (an `exp://` address, now allowed).
- **Email link:** `signInWithOtp({ email, options: { emailRedirectTo } })`
  with the same `auth/callback` address as Google (web origin, or the
  `exp://` address in Expo Go). PKCE means the link only signs in on the
  device and browser that asked for it; elsewhere the callback shows the
  "only works on the device" line. In Expo Go the link opens the browser,
  which hands over to Expo Go (where possible: Expo Go must be running this
  project).
- **Connection:** `create` and `join` (and automatic rejoins) send a fresh
  `accessToken` when signed in.

### Screens

**Welcome** (`/welcome`, matches `01-welcome.png`, phone and wide). Shown by
Home when no choice is remembered and nobody is signed in.

- Buttons: Continue with Google (Google's button: white `#FFFFFF`, 1 px
  `#747775` border, `#1F1F1F` Roboto Medium text, the 4-colour G logo; dark:
  `#131314`, `#8E918F` border, `#E3E3E3` text), Continue with email
  (secondary, mail icon), "or", Play as guest (`soft` background, `softText`),
  the note "Guests can play every mode, but games aren't saved."
- Email, step 1 (replaces the buttons, in the same card on wide): "Email"
  field (email keyboard, autofill), primary **Send email**, text button
  "Back".
- Email, step 2: "We sent an email to sam@example.com. Open the link in it
  on this device, or type the 6-digit code from it." Code field (number
  pad, one-time-code autofill), primary **Sign in**, text buttons "Send
  another email" (waits 60 s between sends, showing "Send another email in
  42 s") and "Use a different email". Opening the link signs in and goes
  Home; a link opened elsewhere shows "This sign-in link only works on the
  device and browser where you asked for it. Go back there, or type the
  code instead."
- Errors (muted red line under the field, as elsewhere): "Enter an email
  address like sam@example.com."; "That code isn't right. Check it and try
  again."; "That code has expired. Send a new one."; "Too many tries. Wait a
  minute and try again."; offline: "Can't reach the sign-in service. Check
  your connection and try again."; Google cancelled: no message.
- Enter in the email field sends the email; Enter in the code field signs in.

**Home, signed in** (matches `02-home.png`).

- Wide top bar right: "Rules", "History", avatar + display name, gear.
  Avatar + name opens Settings.
- Phone: header row logo, "Letter Rush", avatar (44 × 44 tap target), gear.
  Footer: "History" and "Rules" secondary buttons side by side.
- Guests: "Sign in" text button in place of History/avatar (wide top bar and
  phone header). It opens Welcome.

**Settings: new "Account" section** (above Appearance).

- Signed in: avatar, display name and email; secondary **Sign out**; text
  button **Delete account and history** in the Invalid text colour.
- Delete asks first, in place: "This deletes your account and all your
  saved games. It can't be undone." with **Delete account** (Invalid
  background colour, white text) and **Cancel**. While in a room the
  delete button is disabled with "Leave your game first." After deletion:
  signed out, Welcome shown.
- Guests: "You're playing as a guest. Sign in to keep a history of your
  games." and secondary **Sign in**.

**History** (`/history` and `/history/[id]`; no image, follows DESIGN.md).

Phone, list:

```
‹  History
┌───────────────────────────────┐
│ Sat 19 Dec · 21:40       260  │
│ 1st of 5 · Won                │
│ with Lina, Omar, Priya, Sam   │
└───────────────────────────────┘
┌───────────────────────────────┐
│ Fri 18 Dec · 20:05       180  │
│ 3rd of 4                      │
│ with Lina, Sam, Tom           │
└───────────────────────────────┘
```

Cards: 16 px corners, 1 px `line` border, whole card tappable. Date and
time in the device's time zone (13 px muted), my total right-aligned
(20 px / 650, tabular), place line (15 px; "Won" / "Joint win" added for
place 1), the other players' nicknames (13 px muted, one line, ellipsis).
Newest first, last 100 games.

Phone, one game (`/history/[id]`): back header "Sat 19 Dec", a line
"1st of 5 · 260 points", then a segmented control **Standings / Answers /
Graph**:

- Standings: the final scoreboard rows (place, avatar, nickname, total),
  my row on `soft`, the winner line and tie-break note above them.
- Answers: one card per round, "Round 3 · M · 30 points", my answers with
  the round-results status pills, notes ("Omar too", "read as Mango") and
  answer pictures. A missed round says "Missed: 0 points".
- Graph: the game-graph screen's two charts and its total / place /
  perfect-rounds line.

Wide: top bar right "‹ Back to home". Two columns: the list (400 px) on the
left with the selected game on `soft`; the selected game on the right
(title "Sat 19 Dec, 21:40" 36 px, place line, then Standings and the two
graph charts side by side in cards, then the Answers cards in a two-column
grid). `/history` selects the newest game; `/history/[id]` selects that one.
The columns wrap to one under 900 px of content, as other wide screens do.

Empty: "No games yet. Games you finish while signed in appear here." and a
**Back to home** button. Loading: a muted "Loading your games…". Error:
"Can't load your history. Check your connection and try again." with
**Try again**. A guest who opens `/history` is sent to Welcome.

## Left to the builder

Component splits, query shape (list query selects only summary columns;
one game loads its full row), exact spacing within the DESIGN.md ranges,
copy of minor labels not given above.

## Keys

- `apps/server/.env` (secret): `SUPABASE_URL`, `SUPABASE_SECRET_KEY`.
- `apps/app/.env` (public): `EXPO_PUBLIC_SUPABASE_URL`,
  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
