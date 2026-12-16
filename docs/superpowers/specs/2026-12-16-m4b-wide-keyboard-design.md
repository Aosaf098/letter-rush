# Milestone 4b: Wide layout, keyboard, design pass: design

Status: approved 2026-12-16. Approach A; all layout calls as proposed; two
rule answers added to docs/SPEC.md (host Leave mid-game hands over at once;
en and em dashes count as hyphens in names).

## Intent

The website should feel made for a laptop at 900 px and wider, not like a
stretched phone screen, and be fully playable from the keyboard. Success:
a full game played in a 1440 px browser window, typing answers and pressing
Enter only, with every screen matching `docs/design/laptop/` in light and
dark mode, while the phone layout (narrow browser and Expo Go) looks and
works exactly as before.

## Goals

1. Wide layout for every built screen: Home, Lobby, Round, Round results,
   Final scoreboard, Your game graph, Reconnecting, Rules, Settings.
2. Keyboard: first answer focused when a round starts; Enter moves to the
   next box; Enter in the last box presses Done; a visible accent focus
   ring on every button, link, chip, segment and input (web).
3. Impeccable critique of both layouts, light and dark. Suggestions are
   shown to the user before any big change; small fixes (contrast, spacing
   slips, missing labels) go straight in.
4. Leftovers: lobby settings fast taps, single rejoin from Try again, the
   Copied timer, host Leave mid-game, long dashes in names, phone keyboard
   light/dark.

## Non-goals

- Welcome screen (wide or phone): Milestone 5, with accounts. Home's
  History link and avatar from the laptop image: also Milestone 5.
- Any change to the phone layout's look, except the iPhone keyboard
  colour and fixes the user approves from the critique.
- Tablet or landscape phone layouts in the phone app: the wide layout is
  website only.

## Anti-goals

- The phone layout or Expo Go breaking or changing by accident.
- Two copies of a screen's logic that drift apart.
- A wide layout that only works at exactly 1440 px (it must wrap cleanly
  down to 900 px).

## Approaches

- **A. Shared logic hook + two layouts per screen (picked).** Each
  screen's state and handlers move into a hook (`useLobby()`, ...). The
  phone JSX stays as it is; a wide component uses the same hook and shared
  pieces. Phone code is safe; more files.
- B. One tree with responsive styles. Less code, but the wide designs add
  parts (top bar, Scores so far, progress line), so every screen fills
  with conditions and phone regressions are likely.
- C. Platform file names (`.web.tsx`). Ruled out: a narrow browser still
  needs the phone layout.

## Design

### Choosing the layout

`layoutFor(platform, width)` (pure, tested) returns `"wide"` only when the
platform is web and the width is at least 900 px. `useLayout()` wraps it
with `useWindowDimensions`, so resizing the window switches live. Each
route screen renders `<XPhone>` or `<XWide>`; both take the same hook
result.

### Wide shell

`WideScreen` (in `src/ui/wide.tsx`): page background, the **top bar**
(72 px, 1 px line under it, inside the 1180 px container): 30 px accent
logo tile with "L" and "Letter Rush" on the left, a muted context line
next to it ("Lobby", "Room K7M2Q", "Room K7M2Q · Round 3 of 10",
"Room K7M2Q · Game over"), and a `right` slot. Optional 4 px `progress`
line under the bar (Round). Body: centred container, max 1180 px, 32 px
side padding, scrolling. A `Columns` helper: flex row with wrap and a 48 px
gap; each column has a flex basis and min width so it drops to one column
when the window narrows.

### Screens (left | middle | right, as in the laptop images)

- **Home:** headline "Ready for a round, Sam?" (falls back to "Ready for a
  round?" with no saved nickname) and subtitle; "Create a room" card
  (nickname + primary) and "Join a room" card (code + secondary) side by
  side; "Rules" text link under them. Top bar right: gear (Settings). The
  nickname is shared by both cards, as on the phone.
- **Lobby:** left: room code (big, letter-spaced), Copy code, Share invite,
  "Players" with "5 of 8 · Sam is host", 8 seats in a 2-column grid (host
  tag, open seats dashed). Right: "Game settings" card (categories chips
  with solid accent selection, rounds, timer, spelling, Start game for the
  host; the wait line for others). Top bar: context "Lobby"; right:
  "Rules", gear, "Leave room".
- **Round:** left: "Your letter" tile and the countdown banner; middle:
  the chosen categories' answer boxes (72 px rows, 20 px text), "Press
  Enter for the next box" hint and Done; right: "Scores so far" (totals
  from the previous rounds, you highlighted). Top bar right: "Round 3 of
  10" and the timer chip; 4 px progress line.
- **Round results:** left: big letter, "Round 3 results", "You scored 20 ·
  80 in total", standings (clickable rows, selected one highlighted);
  right: the selected player's answers with pictures and status pills.
  Top bar right: the host's "Start next round" / "Show final scores"
  primary button (44 px tall in the bar), or the muted "Waiting for Sam
  to ..." line; after the 60 s fallback everyone gets the button.
- **Final scoreboard:** left: trophy, "Lina wins", points line, tie-break
  note, Play again, See your game graph; right: final standings with
  perfect rounds. Top bar right: "Back to home".
- **Your game graph:** title "Your game" with the three stats on the
  right; the two charts side by side in cards; missed-round note under
  them. Top bar right: "Back to scoreboard".
- **Reconnecting:** one centred 460 px column (icon, title, text, Now
  playing / Your total card, note, Try again + Leave game side by side).
  Top bar context "Room K7M2Q".
- **Rules / Settings:** top bar right: "Back"; title (30 px) and the
  content in one 720 px column (Settings: the Appearance segmented control
  in a card).

Wide type: page titles 26 to 52 px, answers 18 to 20 px, per DESIGN.md.

### Keyboard

- `focusAfterEnter(index, count)` (pure, tested): the next box, or
  `"done"` from the last box.
- Round: refs per answer box; the first box gets focus when a round
  starts (new round number) on both layouts and on phones;
  `returnKeyType` "next" / "done"; `blurOnSubmit={false}` except the last;
  Enter in the last box calls Done (same checks as the button: needs all
  answers filled, otherwise nothing happens and the empty box is focused).
- Focus rings: on web, every Pressable (Button, Chip, Segmented option,
  icon button, text link, standings row) and TextInput shows a 2 px accent
  outline with 2 px offset on keyboard focus (`:focus-visible` style via
  a small `useFocusRing` / `focusRing` style helper). Native unaffected.

### Leftovers

- **Lobby fast taps:** `mergePendingSettings(serverSettings, pending)`:
  taps build on a local pending copy, which is cleared when the server's
  settings match it or a request fails.
- **Try again:** `rejoin()` is single-flight: a press while a rejoin is
  running reuses it.
- **Copied:** one timer, restarted on each copy, cleared on unmount.
- **Host Leave mid-game (server):** `room.leave` during the game hands
  host at once to the earliest connected player when the leaver is host;
  the leaver keeps the seat, disconnected. Rules page line updated.
- **Long dashes in names (game-core):** the name character check accepts
  the same dash characters as `normaliseAnswer`.
- **Phone keyboard colour:** `keyboardAppearance` from the theme scheme
  on every TextInput (iPhone; Android follows the system).

## Testing

Pure logic test-first with Vitest (layout choice, focus order, settings
merge, single rejoin, dashes, host leave). Screens checked by a scratchpad
Playwright script against a local server: 1440, 1000, 900 and 899 px,
light and dark, compared with `docs/design/laptop/`; phone layout
screenshots before and after to confirm no change; a keyboard-only round.

## Left to the builder

Exact component split inside each screen, file names of the wide
components, and spacing values the images and DESIGN.md don't fix.

## Design pass (approved 2026-12-16, after the Impeccable critique)

Applied: Done hint (F1); guest's waiting line in the wide lobby top bar
(F2); `chartBar` colour token (F3); focus ring on text boxes only in the
wide layout (F4); Rules in the wide Home top bar (F5); Scores so far under
the answers from 900 to 1179 px (F6); "Trying…" on Try again (F7); guest
settings look read-only (F8); "You scored 20 this round · 50 in total"
(F9); last-box Enter hint (F10). The wide top bar always carries the
"whose turn" status; the logo goes Home only from Rules and Settings
outside a game. All recorded in `docs/DESIGN.md`.
