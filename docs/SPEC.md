# Letter Rush: game spec

## Overview

Letter Rush is an online multiplayer word game based on the classic Name,
Country, Flowers and Fruits. It is played in the phone app (iPhone and Android)
and on the website. Each round a random letter is picked, and every
player writes one answer per category that starts with that letter. Only
unique, valid answers score.

Categories: the host picks any **4** of these **5**: **Name**, **Country**,
**Flower**, **Fruit**, **Animal**.

## Rooms and online play

The game is played online. Each game runs in a room.

- A player creates a room and becomes its host. The room gets a code to share.
- Other players join the room with that code.
- A room holds 4 to 8 players.
- The host sets up the game and starts it when everyone has joined.
- All players in the room play the same rounds at the same time, with the
  same letter and timer.
- A player who disconnects can rejoin the game while it is still running.
  They score 0 for every round they missed.

**Room details**

- Nicknames are 1 to 16 characters and unique within a room, ignoring
  capital letters. A player who rejoins keeps their original nickname.
  A nickname with nothing visible in it (only invisible characters such
  as zero-width spaces) is rejected.
- In the lobby, a player who loses connection keeps their seat for 2
  minutes; after that the seat is freed.
- The host can start the game only with at least 4 connected players.
  Seats whose player is disconnected when the game starts are removed.
- If the host leaves the lobby, the earliest-joined player who is still
  connected becomes host.
- If the host presses Leave during the game, the earliest-joined player
  who is still connected becomes host at once (no 15-second wait). The old
  host keeps their seat and can rejoin as a normal player.
- If the host loses connection (in the lobby or during the game) and isn't
  back within 15 seconds, the earliest-joined player who is still connected
  becomes host. If the old host returns, they rejoin as a normal player. If
  nobody else is connected when those 15 seconds end, the next player who
  reconnects becomes host.
- New players cannot join a game that is running. Only players who already
  have a seat can rejoin.
- A game carries on if fewer than 4 players stay connected. If nobody is
  connected for 2 minutes, the game is abandoned and not saved.
- After the game ends, the room stays open for 2 minutes after its last
  player disconnects, so a player who reconnects can still see the final
  scoreboard.
- **Missed rounds:** a player who is disconnected when a round ends has
  missed it. They score 0 for it, and the answers they had typed are
  dropped, so they don't cancel anyone else's answers. Exception: if they
  pressed Done before disconnecting, their locked answers count as normal.
- **Play again:** after the final scoreboard, any player in the room can
  choose Play again. The room goes back to its lobby with the same settings
  and the same host. Connected players stay seated; disconnected players
  lose their seats (if that includes the host, the earliest-joined
  connected player becomes host).

## Game setup (before the game starts)

The host chooses:

1. Number of rounds: 5, 10, 12, 15 or 20
2. Round timer: 45 seconds, 1 minute or 1 minute 30 seconds
3. Spelling mode: **Strict** or **Lenient** (applies to the whole game)
4. Categories: any 4 of Name, Country, Flower, Fruit and Animal (exactly 4,
   the same for the whole game)

The settings are rejected if the game would run out of letters: there must
be at least as many usable letters (see "Round flow") for the chosen
categories as there are rounds. The built-in word lists are kept so that
every choice of 4 categories has at least 20 usable letters.

## Round flow

1. A random letter is picked. Hard letters (Q, X, Z) are skipped. Each letter
   is used once per game, with no repeats. A letter is also skipped when one
   of the game's chosen categories has no answers for it on the built-in word
   lists. Example: if no flower started with U, U would never be picked in
   a game that includes Flower, and could still be picked in a game without
   it.
2. Each player writes one answer per category, starting with that letter.
3. The first player to fill in all four categories can start a 10-second
   countdown for everyone. The round ends when that countdown or the round
   timer runs out, whichever comes first.
   - A player presses Done to finish; Done needs all four answers filled
     in. The first Done starts the countdown; later ones don't restart it.
   - Done locks that player's answers for the rest of the round.
   - If every connected player has pressed Done, the round ends right away.
     A player who disconnects still counts as writing for 5 seconds, so the
     round can't end early without them until those 5 seconds have passed.
     (They still miss the round if they aren't back when it ends.)
4. Answers are checked and scored, and the round's results are shown.
5. The host starts each round. There is no automatic countdown between
   rounds: the results stay on screen until the host presses "Start next
   round". The other players see "Waiting for [host name] to start the
   next round." After the last round the host's button is "Show final
   scores" (the others see "Waiting for [host name] to show the final
   scores."), which opens the final scoreboard. The game is complete, and
   saved, as soon as the last round is scored. The player with the most
   points wins.
   - **Host fallback:** if the host hasn't pressed "Start next round" or
     "Show final scores" within 60 seconds of the results appearing, any
     connected player can press it. After those 60 seconds the button is
     shown to every player. The first press counts; a second one does
     nothing.

## Answer validity

An answer is valid only if it is real, fits its category and starts with the
round's letter. Blank or invalid answers score zero.

Answers are checked automatically against built-in word lists for each
category.

**Country**

- The countries are the 193 UN member states plus Palestine and the Holy
  See, minus Israel, plus England, Scotland, Wales and Northern Ireland:
  198 countries. "United Kingdom" stays a country too.
- Only the official country name counts.
- A country is accepted by its short English name: "Russia", "South Korea",
  "Syria", "Laos", "Bolivia", "Tanzania", "Iran". Long formal names that
  would start with a different letter are not accepted: "Republic of
  Korea" is not an R answer and "United Republic of Tanzania" is not a U
  answer. A formal name that starts with the same word as the short name
  is accepted as another form of it: "United States of America", "Russian
  Federation", "Brunei Darussalam".
- These countries have two official short names, and both are accepted as
  forms of one answer: "Czechia" / "Czech Republic", "Viet Nam" /
  "Vietnam", "Türkiye" / "Turkey", "Cabo Verde" / "Cape Verde", "Holy See"
  / "Vatican City". "Great Britain" is accepted as another form of "United
  Kingdom" (the two are the same answer), and "DR Congo" as another form of
  "Democratic Republic of the Congo".
- "St" is accepted for "Saint": "St Lucia" is the same answer as "Saint
  Lucia".
- Initials are not accepted: "USA", "UK", "UAE" and "DRC" are invalid.
  ("DR Congo" is a named exception, above.)
- The banned list (invalid in every round and every mode) includes
  "Holland", "Burma", "Israel", "Swaziland", "Macedonia", "East Timor",
  "Ivory Coast", "Zaire", "Ceylon", "Persia", "Siam" and other informal or
  old names.
- Informal or old names are invalid in every round and every mode. Examples:
  "Holland" is invalid and "Netherlands" is valid. "Burma" is invalid and
  "Myanmar" is valid.
- "Palestine" counts as a country. "Israel" does not count and is invalid in
  every round and every mode.
- These banned names apply to the Country category only. "Israel" is a real
  first name, so it is valid in a Name round.
- A country can have more than one accepted form, but only if each one is
  also an official name, for example "Czechia" and "Czech Republic". An
  informal or old name is never an accepted form: "Holland" and "Burma"
  stay banned.
- A leading "The" is ignored: "The Netherlands" is an N answer and is the
  same answer as "Netherlands" (see "How answers are compared").

**Flower and Fruit**

- Any common English name counts. Example: "Eggplant" is valid in an E round
  and "Aubergine" is valid in an A round.
- Common names an ordinary player would know. Scientific (Latin) names and
  obscure entries are not on the lists. Where a letter has no common
  answer, the list may hold the best-known real one instead (for example a
  fruit for I), so that letter stays playable.
- Fruit includes fruits that are usually cooked as vegetables ("Tomato",
  "Cucumber", "Pepper", "Pumpkin", "Eggplant", "Olive") and nuts ("Almond",
  "Walnut", "Coconut"). Beans, peas, grains and root or leaf vegetables are
  not fruits.
- Named varieties are not separate answers: "Granny Smith" is not a fruit
  answer, "Apple" is. A fruit that is sold under its own name counts on
  its own ("Clementine", "Satsuma", "Tangerine").

**Name**

- A person's first name, from any country or culture. In both spelling
  modes, any answer that looks like a name is valid, even if it is not on
  the names list: "Aosaf", "Namir" and "Nomrud" score.
- A name answer may contain only letters (accents allowed), spaces,
  hyphens and apostrophes, and must have at least 2 letters. It must start
  with the round's letter, as in every category.
- Names on the names list are always valid. The list comes from open name
  data (see `packages/wordlists/SOURCES.md`).
- **Not a name:** an answer that is exactly an entry (or alternate form) on
  the Country, Flower, Fruit or Animal list is invalid as a name ("not a
  name"), unless it is also on the names list. "Mango" and "France" are
  not names; "Rose", "Lily", "Chad", "Jordan", "Georgia" and "Robin" are,
  because they are on the names list.
- **Doesn't look like a name:** an answer that is not on the names list is
  invalid ("doesn't look like a name") if it:
  - has no vowel (a, e, i, o, u or y), like "xkcd" or "qwrtz";
  - has the same letter 3 or more times in a row, like "fffss";
  - has more than 4 consonants in a row within one word;
  - is one or two letters repeated 3 or more times, like "ababab" ("Lulu",
    "Kiki" and "Coco" pass);
  - has any character other than letters, spaces, hyphens and apostrophes
    ("Am1r", "J.R."), or fewer than 2 letters.
  En and em dashes (– and —) count as hyphens: "Mary–Jane" is a valid
  name, the same as "Mary-Jane".
  "Aosaf", "Namir", "Nomrud", "Wynn" and "Mohammed" pass. These checks
  use the tidied answer (see "How answers are compared"), so "é" counts as
  a vowel.
- Names are never corrected, in either mode. Two names are the same answer
  only when they are spelled the same after tidying: "Aosaf" and "Asaf" are
  different answers, and so are "Jon" and "John".

**Animal**

- Any common English name of an animal counts. Example: "Monkey" is valid in
  an M round.
- Mammals, birds, fish, reptiles, amphibians, insects and other
  invertebrates all count. Both general names ("Wolf", "Eagle") and
  well-known kinds ("Polar Bear", "Bald Eagle") count, each as its own
  answer.
- Breeds are not answers: "Labrador" and "Siamese" are invalid; "Dog" and
  "Cat" are valid.
- Well-known extinct animals count ("Dodo", "Mammoth"), including
  well-known dinosaurs ("Triceratops", "Stegosaurus", "Velociraptor",
  "Brachiosaurus", "Tyrannosaurus"). "T-Rex" and "Tyrannosaurus Rex" are
  forms of "Tyrannosaurus". Mythical creatures ("Unicorn", "Dragon") do not
  count.
- Scientific (Latin) names and obscure entries are not on the list, except
  dinosaurs, which are only known by those names.

**How answers are compared**

These apply everywhere answers are checked or compared, in both spelling
modes:

- Capital letters are ignored, and spaces at the start or end and repeated
  spaces are ignored.
- Accents are ignored: "Côte d'Ivoire" and "Cote d'Ivoire" match.
- Letters that work like accented letters are treated the same way and read
  as plain letters: ø → o, ł → l, đ and ð → d, ß → ss, æ → ae, œ → oe,
  þ → th. "Møller" and "Moller" match, and "Strauß" and "Strauss" match.
- Hyphens, en dashes and em dashes count as spaces: "Guinea-Bissau",
  "Guinea–Bissau" and "Guinea Bissau" match.
- Apostrophes and full stops are ignored: "Cote dIvoire", "Cote d'Ivoire" and
  "Côte d'Ivoire" all match.
- A leading "The" is ignored everywhere, including for the round's letter.
  "The Netherlands" is an N answer and matches "Netherlands"; "The Gambia"
  and "Gambia" are the same answer.
- The answer as the player typed it (after ignoring a leading "The") must
  start with the round's letter. In a P round, "Ineapple" is invalid even
  though it is one letter away from "Pineapple".
- A list entry can have alternate accepted forms, for example "Czechia" and
  "Czech Republic". All forms of one entry are the same answer: each is
  valid, and two players who write different forms of it cancel each other
  as duplicates. For countries, alternate forms must be other official
  names only; informal names ("Holland", "Burma") are never alternate forms
  and stay banned.
- Different entries in a list are different answers, even when they are
  close. "Jon" and "John" are both valid names and are not the same answer.
- Name answers are compared by these tidying rules only: no typo
  correction and no repeated-letter collapsing (see "Name").

## Spelling modes

**Strict**

- The answer must be spelled exactly right. "Pineapple" scores and
  "Pinapple" doesn't.

**Lenient**

- **Short answers get no typo help.** Everything below (typos, repeated
  and double letters) applies only when the typed answer has 4 or more
  letters after tidying. A shorter answer must match a list entry exactly:
  "Bx" is not read as Bee and "Apl" is not read as Apple, while "Fig",
  "Emu" and "Cat" score when spelled right. "Catt" has 4 letters, so it is
  still read as Cat.

- Close misspellings are accepted: one missing, extra, wrong or swapped
  letter. Examples: "Pinapple", "Brazill", "Tulipp", "Netherland".
- Repeated letters are forgiven: runs of the same letter are collapsed to
  one letter, in both the answer and the list, before comparing.
  "Nicaraguaaaa" is read as Nicaragua and is the same answer as
  "Nicaragua". After collapsing, one more typo is still accepted. Correct
  spellings with double letters ("Gooseberry", "Apple") stay valid.
- Whether an answer is a different word (below) is decided on the answer
  as typed, before collapsing: "Chilee" in a Fruit round is read as Chili.
- A banned country name stays banned with repeated letters: "Hollland" is
  invalid.
- A different word is not a misspelling and is not accepted. An answer that
  is exactly an entry on the Country, Flower, Fruit or Animal list (in any
  of those categories), or on the list of banned country names (Holland,
  Burma, Israel), is a different word and gets no typo help. Example:
  "Chile" is a country, so in a Fruit round it is not treated as a typo of
  "Chili".
- The Name list does not block typo help: first names are so many that
  they would block ordinary typos in the other categories. "Pearl" is a
  first name, but in a Fruit round it is read as a typo of "Pear", and
  "Leon" is read as "Lemon".
- Leniency only forgives typos. It never makes an informal country name like
  "Holland" valid.
- If an answer is one typo away from two or more entries, it is too unclear
  to match and is invalid. The results show why, for example "too close to
  Lion and Loon".
- None of this applies to the Name category: names are never corrected
  and never "too close" (see "Name").

## Scoring

- A valid answer that no other player wrote: **10 points**.
- A perfect round (all four answers valid and unique) scores **40 points**,
  the most possible in one round.
- If two or more players write the same answer, **none of them** gets points
  for it.
- In lenient mode, misspellings are matched to the correct word before
  checking for duplicates (except in the Name category, see "Name"). "Pineapple" and "Pinapple" are the same answer, so
  neither scores.
- In strict mode, a misspelled answer is invalid and doesn't count when
  checking for duplicates. If one player writes "Pineapple" and another
  writes "Pinapple", "Pineapple" still scores.
- Answers are compared as described in "How answers are compared" (ignoring
  capital letters, extra spaces, accents, hyphens, apostrophes, full stops
  and a leading "The", and treating alternate forms of one entry as the same
  answer).
- Duplicates are checked within each category. "Rose" as a Name and "Rose"
  as a Flower do not cancel each other.
- A player may use the same word in two categories if it is valid in both,
  and it scores in both.
- Blank or invalid answers score 0.

**What players see**

- Every screen shows the 4 categories the host chose for this game (Animal
  included when chosen), never a fixed set.
- Round results explain each answer that didn't score: a duplicate names
  the other players who wrote it, a lenient correction names the word it
  was read as, and an invalid answer says why (wrong category, banned
  country name, wrong first letter, too close to two entries, a word from
  another list given as a name, or a name answer that doesn't look like a
  name). Exact
  wording is in `docs/DESIGN.md` "Wording".

## Winning

The player with the highest total after the last round wins.

**Tie-break:** if players are tied on total points, the player with the most
40-point rounds wins. If they are still tied, the player with the most
30-point rounds wins. If they are still tied, the player with the most
20-point rounds wins. If they are still tied after all three, they share
the place: tied players at the top are joint winners.

## Accounts and history

Players choose how to play when they open the app:

- **Sign in with email** (off for now: hidden until the game has its own
  domain and email provider, see `docs/PLAN.md` "Later: email sign-in")
- **Sign in with Google**
- **Play as guest:** no account. A guest can create and join rooms like
  anyone else, but nothing is saved after the game.

Signed-in players get a game history: every finished game is saved with its
date, the players, the final standings, their own score and their answers
for each round.

- A guest can sign in later. Games played as a guest before that are not
  added.
- Signed-in players can delete their account and history from inside the
  app.
- Signing in with email sends an email to that address with a sign-in
  link, a 6-digit code, or both (depending on the email template). The
  player opens the link on the same device, or types the code into the
  app. There are no passwords.
- The choice made on the Welcome screen is remembered on the device.
  Signing out or deleting the account shows the Welcome screen again.
- A player's account is fixed when they take a seat in a room: signing in
  or out happens outside rooms, and rejoining keeps the seat's account.
- One account can hold only one seat in a room. Joining the same room with
  the same account on a second device is refused.
- A finished game is saved for every signed-in player who has a seat when
  it ends, including players who were disconnected (missed rounds score
  0). An abandoned game is not saved for anyone.
- A player can read only their own saved games. Only the game server
  writes them.
- If a signed-in player's sign-in can't be checked when they create or
  join a room (the sign-in service is down, or their sign-in expired and
  couldn't be renewed), they still play: they are seated as a guest for
  that game and told it won't be saved. A sign-in that is simply wrong is
  refused.

## After the game

The final scoreboard has a **See your game graph** button. It opens a graph
of how that player did across the whole game:

- Points for each round (0 to 40), with each round's letter
- Running total after each round
- Their best round and how many perfect (40-point) rounds they had

Guests can see the graph too, but it is not saved.
