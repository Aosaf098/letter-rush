# Letter Rush: design guide

The look and feel of the app. Screen images are in `docs/design/phone/` and
`docs/design/laptop/`. Match
them closely, and use the exact values below instead of guessing.

## Look

Clean and calm. A soft off-white (near-black in dark mode), one blue
accent, generous spacing, thin borders and no gradients or decoration.
The app supports light and dark mode. By default it follows the device's
setting; players can choose Light, Dark or Use device setting on the
Settings screen, and the choice is remembered on the device.

It runs as a phone app and as a website. Every screen has two layouts:

- **Phone layout** (phone app, and the website on screens narrower than
  900 px): the phone screen images in `docs/design/phone/`.
- **Wide layout** (the website at 900 px and wider): the laptop screen
  images in `docs/design/laptop/`. See "Wide layout" below.

## Font

- **Inter** (Google Fonts), weights 400, 500, 600, 700.
- Screen titles 20 px / 650. Big headlines 26 to 30 px / 650 to 700.
- Body 15 to 16 px. Labels and captions 12 to 13 px.
- Numbers use tabular figures so scores line up.

## Colours

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| bg | #F6F6F3 | #101214 | Screen background |
| card | #FFFFFF | #1A1D20 | Cards, inputs, secondary buttons |
| text | #16181B | #ECEDEE | Main text |
| muted | #5C636B | #9CA2A9 | Labels, captions |
| line | #DEDED8 | #2E3237 | Borders, dividers |
| accent | #2F55D4 | #8EA6FF | Primary buttons, the round's letter, charts |
| onAccent | #FFFFFF | #0C1330 | Text on accent |
| soft | #E8EDFB | #1F2740 | Selected chips, avatars, info banners |
| softText | #2340A8 | #B9C8FF | Text on soft |
| segment | #EBEBE6 | #1C1F22 | Segmented control track |
| chartBar | #A3B4EB | #4C63B8 | Game graph: ordinary rounds' bars (perfect rounds use accent) |

**Answer status colours**

| Status | Text light | Background light | Text dark | Background dark | Symbol |
| --- | --- | --- | --- | --- | --- |
| Scored (+10) | #17703F | #E2F2E8 | #6AD39B | #16291E | check |
| Duplicate | #9A4A00 | #FCEBD9 | #F2A957 | #2E2215 | = |
| Invalid | #B42929 | #FBE4E4 | #F48888 | #321A1A | × |
| Blank | muted | #EEEEEA | muted | #24272B | none |

Always show the symbol and label with the colour, never colour alone, so
colour-blind players can tell them apart.

## Shapes and spacing

- Screen padding 20 to 24 px at the sides.
- Primary and secondary buttons: 52 px tall, 12 px corners.
- Cards and lists: 16 px corners, 1 px `line` border, no shadows.
- Status pills: 28 px tall, fully rounded.
- Every tappable thing is at least 44 × 44 px.

## Components

- **Primary button:** accent background, onAccent text. One per screen.
- **Secondary button:** card background, 1 px line border, text colour.
- **Text button:** no background, muted text (for "Leave game", "Back to
  home").
- **Segmented control:** segment-coloured track; the selected option has a
  solid accent background with onAccent text (white in light mode, dark
  text in dark mode). Options are at least 44 px tall.
- **Category chips (Lobby):** five buttons in a row. Selected: solid accent
  background, 1.5 px accent border, onAccent text. Unselected: card
  background, 1 px line border. (The lobby images show the older soft
  highlight; this rule wins.)
- **Read-only settings (guests in the lobby):** chips and segmented
  options the guest can't pick fade to 50% opacity; the selected ones stay
  solid. The note under "Game settings" has a lock icon and names the
  host: "Only Sam can change these." (The host sees "Only the host can
  change these.")
- **Icon buttons:** 44 × 44 px, a 20 px line icon in the text colour, with
  an accessible label. The gear icon opens Settings. Exactly 4 must be selected, and the
  Start button stays disabled until then.
- **Player avatars:** circle with the player's initial on soft colour. The
  host has a 2 px accent ring. Empty seats are dashed circles.

## Answer pictures (round results)

- **Country:** the country's flag as a small image (21 × 14 px, 2 px
  corners). Use a flag image library, not flag emoji, which don't show on
  Windows and look different on each device. England, Scotland and Wales
  use their own flags; Northern Ireland uses the UK flag.
- **Fruit and flower:** an emoji stored next to each word-list entry
  (Mango 🥭, Hibiscus 🌺). Many have no emoji of their own: use 🌼 as the
  flower fallback, and show no picture for a fruit without one.
- **Animal:** an emoji per word-list entry where one exists; otherwise none.
- **Which emoji fit:** an entry's own emoji, or the emoji for the kind of
  thing it clearly is (🐟 for Salmon, 🐦 for Robin, 🪲 for a beetle). Never a
  look-alike species (no 🐆 for Jaguar). Only emoji from Emoji 15.0 or
  earlier and no joined (ZWJ) sequences, so they show on older phones
  (no 🍋‍🟩 lime).
- **Name:** a small person avatar, a different colour for each player.
- **Invalid and blank answers:** no picture.

## Wording

- Explain invalid answers by category: "not a name", "not a country",
  "not a flower", "not a fruit", "not an animal". Never "not in the list".
- A Name answer that fails the name checks in `docs/SPEC.md` ("Name"):
  "doesn't look like a name". A word from another list given as a name
  ("Mango"): "not a name".
- Explain duplicates by naming who else wrote it: "Omar too", "Lina, Priya
  too".
- When lenient mode corrects a word, say so: "read as Mango".
- Which note goes with which invalid answer:
  - Not a word on the category's list, or a word from another list (Chile
    as a fruit): "not a fruit" (the category's own word).
  - A banned country name (Holland, Burma, Israel): "not a country".
  - Doesn't start with the round's letter: "doesn't start with M".
  - One typo away from two or more entries: "too close to Lion and Loon".
- Winners: "Lina wins"; joint winners "Lina and Sam win", "Lina, Sam and
  Omar win". The tie-break note explains how the winner was decided:
  "Lina and Sam both scored 260. Lina had more 40-point rounds (3 vs 2)."
  (then 30-point, then 20-point rounds). Joint winners: "Lina and Sam tied
  on every tie-break, so they share the win." (three or more: "Lina, Sam
  and Omar tied on every tie-break, so they share the win.")
- Messages when a player is sent back to Home: the room closed: "This room
  has closed."; the game was opened in another tab or device: "You're
  playing this game on another screen."; the room is gone when the app
  tries to rejoin: "That game has ended."
- Share text for a room: "Join my Letter Rush game. Room code: K7M2Q",
  then on a new line the link that opens Home with the code filled in:
  "https://letter-rush-app.vercel.app/?code=K7M2Q" (the website's own
  address; `EXPO_PUBLIC_SITE_URL` in the phone app; no link if neither is
  known).
- Too many requests from one connection: "Too many requests. Wait a moment
  and try again."
- Short, plain sentences. No exclamation marks.

## Categories on screen

The screen images show Name, Country, Flower and Fruit. Those are only an
example. Every screen shows the 4 categories the host chose for the game,
in the order Name, Country, Flower, Fruit, Animal, never a fixed set. The
Home subtitle reads: "Names, countries, flowers, fruits and animals,
against the clock with 4 to 8 friends."

## Player colours (name avatars)

Each seat has a colour, by seat number (seat 1 uses colour 1, seat 9
wraps to colour 1). Used for the person avatar next to Name answers.

| Seat | Light | Dark |
| --- | --- | --- |
| 1 | #2F55D4 | #8EA6FF |
| 2 | #0F766E | #5EEAD4 |
| 3 | #7C3AED | #C4B5FD |
| 4 | #BE185D | #F9A8D4 |
| 5 | #9A3412 | #FDBA74 |
| 6 | #0E7490 | #67E8F9 |
| 7 | #4D7C0F | #BEF264 |
| 8 | #475569 | #CBD5E1 |

## Screens

1. **Welcome:** Continue with Google, Continue with email, or Play as
   guest. Shown on first open and after signing out or deleting the
   account; the choice is remembered on the device.
   - The Google button follows Google's sign-in button guidelines: the
     four-colour G logo and "Continue with Google" in Roboto Medium. Light:
     #FFFFFF background, 1 px #747775 border, #1F1F1F text. Dark: #131314
     background, 1 px #8E918F border, #E3E3E3 text. Same 52 px height and
     12 px corners as our buttons.
   - Continue with email is hidden for now (set `EXPO_PUBLIC_EMAIL_SIGNIN=on`
     to show it, after custom SMTP; see `docs/PLAN.md` "Later: email
     sign-in"). When shown:
     secondary button with a mail icon. Play as guest:
     `soft` background with `softText`. Under it: "Guests can play every
     mode, but games aren't saved."
   - In place of the images' "Terms and Privacy Policy" line: a centred
     text link "Privacy policy" under the guest note (there are no terms).
   - Email, step 1 (replaces the buttons): an "Email" field, primary **Send
     email**, text button "Back". Step 2: "We sent an email to
     sam@example.com. Open the link in it on this device, or type the
     6-digit code from it.", a code field, primary **Sign in**, text
     buttons "Send another email" (60 s between sends: "Send another email
     in 42 s") and "Use a different email". Enter sends the email / signs
     in. When the link is opened, the app signs in and goes to Home.
   - While working, the button reads "Sending…" / "Signing in…" and every
     choice (Play as guest too) waits. The field turns red only for a
     problem with what was typed, never for a service error.
   - The code step is remembered on the device for 10 minutes, so a player
     who comes back from their mail app finds it again.
   - Opened from a "Sign in" link (not on first open): a "‹ Back" link at
     the top right (phone: in the header row; wide: in the top bar).
   - After "Delete account and history": a banner "Your account and saved
     games were deleted."
   - A link opened on another device or browser can't sign in (it only
     works where it was asked for): "This sign-in link only works on the
     device and browser where you asked for it. Go back there, or type
     the code instead."
   - Errors under the field: "Enter an email address like
     sam@example.com."; "Enter the 6-digit code from the email."; "That
     code isn't right or has expired. Check it, or send another email."
     (Supabase can't tell the two apart); "Too many tries. Wait a minute
     and try again."; "Can't reach the sign-in service. Check your
     connection and try again." An expired link: "That sign-in link has
     expired. Send another email."
2. **Home:** nickname, Create a room, join with a code, a secondary
   "Rules" button, and a gear icon (Settings) at the top right.
   - Signed in: the nickname is pre-filled (last nickname on this device,
     else the display name). The header shows the player's avatar (the
     display name's initial on `soft`, 44 × 44 tap target) left of the
     gear; it opens Settings. The footer has "History" and "Rules"
     secondary buttons side by side.
   - Guest: a "Sign in" text button left of the gear opens Welcome.
   - Display name: the Google first name, otherwise the part of the email
     before "@".
3. **Lobby:** room code with copy and share, 8 player seats, host settings
   (categories, rounds, timer, spelling), Start game. A gear icon
   (Settings) at the right of the header and a "Rules" text button under
   the settings. A signed-in player whose sign-in couldn't be checked sees
   a banner at the top: "Can't check your sign-in right now, so this game
   won't be saved."
4. **Round:** round number, timer, big letter, countdown banner when
   someone finishes, four answer fields, Done. While an answer is missing,
   a muted line above Done says "Fill in all 4 answers to finish."
5. **Round results:** your score, the selected player's answers (starts on
   yours), standings. Tapping a player in the standings shows their
   answers. There is no countdown (the screen image shows one; this rule
   wins). The footer has the host's primary button, "Start next round", or
   after the last round "Show final scores". Other players see a muted
   line instead: "Waiting for Sam to start the next round." / "Waiting for
   Sam to show the final scores." (Sam is the host's nickname.) If the
   host hasn't pressed it 60 seconds after the results appear, every
   player gets the same primary button instead of the wait line.
6. **Final scoreboard:** winner, tie-break explanation, standings, See
   your game graph, Play again, Back to home. A player's perfect rounds
   show under their name only when they had at least one ("1 perfect
   round", "3 perfect rounds"). Your own row is on `soft`; your avatar
   there uses `card` so its circle stays visible.
7. **Your game graph:** total, place, perfect rounds; bar chart of points
   per round with each round's letter; line chart of the running total.
8. **Reconnecting:** seat is saved, missed rounds score 0, Try again
   (it reads "Trying…" for 3 seconds after a press), Leave game. Also shown when the connection drops in the lobby, with
   "Now playing: Lobby" and no total.
9. **Rules** (from Home and the lobby): a back arrow, the title "Rules"
   and every rule a player needs from `docs/SPEC.md`, in short sections of
   plain sentences (the game, categories, valid answers, how answers are
   compared, spelling modes, scoring, finishing a round, between rounds,
   leaving and rejoining, winning). Same look as the other phone screens
   (no image). It replaces the earlier "How to play" screen.
10. **Settings** (gear icon on Home and in the lobby): a back arrow, the
    title "Settings", and an "Appearance" section with a segmented control:
    Light / Dark / Use device setting. Default: Use device setting.
    Above it, an "Account" section. Signed in: avatar, display name and
    email, a secondary **Sign out**, and a text button **Delete account and
    history** in the Invalid text colour. Delete asks first, in place:
    "This deletes your account and all your saved games. It can't be
    undone." with **Cancel** (secondary, first, and focused) and **Delete
    account** (the danger button: Invalid text colour as background, `bg`
    colour text, which stays readable in dark mode; "Deleting…" while it
    works). While in a room, Sign out and Delete are disabled with "Leave
    your game first." Guest: "You're playing as a guest. Sign in to
    keep a history of your games." and a secondary **Sign in**.
    Below Appearance, an "About" section with a text link "Privacy policy".
11. **History** (signed-in players; no image):
    - List: back header "History"; one card per game, newest first (last
      100). Card: date and time ("Sat 19 Dec · 21:40", 13 px muted), my
      total right-aligned (20 px / 650, tabular), place line ("1st of 5 ·
      Won", "1st of 5 · Joint win", "3rd of 4"), the other players'
      nicknames ("with Lina, Omar, Priya, Sam", 13 px muted, one line).
    - One game: back header with the date and time ("Sat 19 Dec · 21:40"),
      "1st of 5 · 260 points", then a
      segmented control Standings / Answers / Graph. Standings: winner
      line, tie-break note and final rows with mine on `soft`. Answers: a
      card per round, "Round 3 · M · 30 points", my answers with status
      pills, notes and pictures; a missed round's title reads "Missed: 0
      points" and its card "You were disconnected this round." Graph: the
      perfect-rounds line ("2 perfect rounds") and the two charts.
    - Empty: "No games yet. Games you finish while signed in appear here."
12. **Waking up the server** (no image; same layout as Reconnecting: icon
    in a `soft` circle, title, muted body, centred): shown on Home (and on a
    room's address before the room has loaded) when the app has been
    unable to reach the game server for over 2 seconds: at launch, or after
    the phone or laptop slept (the free server sleeps when idle). Drops
    during a game show Reconnecting instead. Hourglass icon, "Waking up
    the server", "This can take up to a minute…". After 90 seconds: wifi-off
    icon, "Can't reach the server", "Check your connection and try
    again.", and a **Try again** button. Welcome, Rules, Settings, History
    and Privacy never wait for the game server.
13. **Privacy policy** (`/privacy`, from Welcome and Settings; no image):
    same look as Rules (back arrow, title, short sections in cards). Also
    the privacy address given to Google's sign-in screen.
      and **Back to home**. Loading: "Loading your games…". Error: "Can't
      load your history. Check your connection and try again." with **Try
      again**. Not found: "That game isn't in your history." with a
      secondary **See your games** (the list). A guest is sent to Welcome.
      Card labels for screen readers include the other players.

During the 10-second countdown, the timer chip on the Round screen shows
whichever end comes first (the countdown or the round timer), so it agrees
with the banner.

## Don'ts

- No emoji in buttons, titles or menus. Emoji appear only as answer
  pictures.
- No gradients, coloured left-border cards or drop shadows on cards.
- No fake status bar or keyboard drawn into screens.

## Wide layout (website, 900 px and wider)

- **Top bar** on every screen: 72 px tall, Letter Rush logo on the left
  with the room code and round next to it, and the screen's main link or
  status on the right (timer, "Leave room", "Back to home"). A 1 px `line`
  border under it.
- **Whose turn:** the top bar's right side always carries the "whose turn"
  status: on Round results the host's "Start next round" / "Show final
  scores" button, or everyone else's "Waiting for Sam to ..." line; in the
  lobby a guest's "Waiting for Sam to start the game." (the host's reason
  line stays above Start game).
- **Logo:** goes Home (accessible name "Letter Rush, home") only from Rules
  and Settings when no game is open. During a game, and in a lobby, it is
  not a link.
- **Content** in a centred container, max 1180 px wide, 32 px side padding.
- **Columns** that wrap onto one column when the window narrows (flex with
  wrap, gaps of 40 to 56 px):
  - Welcome: headline on the left, sign-in card (400 px) on the right.
  - Home: "Create a room" and "Join a room" cards side by side; headline
    "Ready for a round, Sam?" (or "Ready for a round?" with no saved
    nickname). Top bar right, signed in: "Rules", "History", avatar and
    display name (opens Settings), the gear. Guest: "Rules", "Sign in",
    the gear.
  - History: top bar right "‹ Back to home". Two columns that never wrap
    (40 px gap): the list (340 px) on the left, the selected game on
    `soft`; the list sticks to the top and scrolls on its own, so a click
    always shows its game (the page scrolls back to the top). The selected
    game on the right: title (36 px) with date and time, the place line,
    Standings, the two graph charts side by side in cards, then the round
    cards in two columns. `/history` selects the newest game.
  - Lobby: room code and 8 player seats on the left, game settings card on
    the right. Top bar right: "Rules", the gear and "Leave room".
  - Round: big letter tile and countdown banner on the left, the four
    answer boxes (72 px rows, 20 px text) in the middle, "Scores so far" on
    the right (under the answer card from 900 to 1179 px, where three
    columns don't fit). A 4 px progress line under the top bar shows time
    left. Under the answers: "Press Enter for the next box" ("Press Enter
    to finish" in the last box) and, while an answer is missing, "Fill in
    all 4 answers to finish." (the count follows the chosen categories).
  - Round results: letter, "You scored 20 this round · 50 in total" and
    clickable standings on the left, the selected player's answers on the
    right. The host's button or the wait line is on the right of the top
    bar (see "Whose turn").
  - Final scoreboard: winner, tie-break note and buttons on the left,
    final standings on the right.
  - Your game graph: the two charts side by side in cards.
  - Reconnecting: one centred column, 460 px wide, with Try again and
    Leave game side by side.
  - Rules and Settings: "‹ Back" on the right of the top bar; the title
    (36 px) and content in one column (Rules 720 px, Settings 560 px).
- Larger type than phone: page titles 26 to 52 px, answers 18 to 20 px.

## Keyboard (laptops)

- The first answer box is focused when a round starts.
- Enter moves to the next answer box; Enter in the last box presses Done.
- Every button can be reached with Tab and shows a visible focus ring in
  the accent colour: 2 px, 2 px offset, keyboard focus only
  (`:focus-visible`). Text boxes show it only in the wide layout, so the
  phone layout has no ring on tap.
