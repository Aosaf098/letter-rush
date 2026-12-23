# Letter Rush

An online multiplayer word game for friends: one letter, four categories, and
only the answers nobody else thought of score.

**Play it now:** https://letter-rush-app.vercel.app

One codebase runs the website and the phone app (iPhone and Android). It is
based on the classic pen-and-paper game "Name, Country, Flowers and Fruits".

## Screenshots

These are the design screens the app is built from (`docs/design/`).

| Round (phone)                                                                        | Round results (phone)                                                                         | Round (laptop)                                                                         |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| <img src="docs/design/phone/04-round.png" width="220" alt="Round screen on a phone"> | <img src="docs/design/phone/05-round-results.png" width="220" alt="Round results on a phone"> | <img src="docs/design/laptop/04-round.png" width="420" alt="Round screen on a laptop"> |

## How to play

1. The host picks **4 of 5 categories** (Name, Country, Flower, Fruit,
   Animal), the number of rounds, the timer and the spelling mode.
2. Each round a random letter is picked (never Q, X or Z, and no letter twice
   in a game). Everyone writes one answer per category starting with it.
3. The first player to press **Done** starts a 10-second countdown for
   everyone else.
4. A valid answer that nobody else wrote scores **10 points** (40 is a perfect
   round). If two or more players write the same answer, **none of them**
   score it.
5. **Strict** mode needs exact spelling. **Lenient** mode forgives one typo
   ("Pinapple" is read as Pineapple, and then counts as a duplicate of it).
6. Most points wins. Ties go to the player with the most 40-point rounds,
   then 30, then 20.

Countries must be official names ("Netherlands", not "Holland"). The full
rules, with every edge case, are in [docs/SPEC.md](docs/SPEC.md).

## Features

- Rooms with short codes and a share link; 4 to 8 players per room
- Sign in with Google, or play as a guest
- Game history for signed-in players, and an end-of-game graph for everyone
- Light and dark mode (or follow the device)
- A phone layout and a wide laptop layout for every screen
- Keyboard play: Enter moves to the next answer, and Enter in the last box
  presses Done
- Automatic rejoin if your connection drops mid-game

## Tech stack

- **App:** [Expo](https://expo.dev) (React Native + Expo Router), one
  codebase for the website, iPhone and Android
- **Game server:** Node.js + [Socket.IO](https://socket.io). The server is in
  charge: it picks letters, runs the clock and scores every round
- **`game-core`:** the game rules in plain TypeScript, shared by the server
  and the app, fully tested with Vitest
- **Word lists:** built-in JSON lists for names, countries, flowers, fruits
  and animals
- **[Supabase](https://supabase.com):** Google sign-in and saved games
  (Postgres)
- **Hosting:** the website on Vercel, the game server on Render

```mermaid
flowchart LR
  Web["Website<br/>(Vercel)"] <-- Socket.IO --> Server["Game server<br/>(Render)"]
  Phone["Phone app<br/>(Expo Go)"] <-- Socket.IO --> Server
  Web -- sign in --> Auth["Supabase<br/>Auth + Postgres"]
  Phone -- sign in --> Auth
  Server -- check token, save game --> Auth
  Core["game-core +<br/>word lists"] -. used by .-> Server
  Core -. used by .-> Web
  Core -. used by .-> Phone
```

The app only signs in and reads its own history from Supabase; the server is
the only one that writes saved games.

## Project structure

```
apps/
  app/          Expo app: website, iPhone and Android
  server/       Socket.IO game server (rooms, rounds, scoring); load test in load/
packages/
  game-core/    Game rules: letters, answer checking, scoring, tie-breaks
  protocol/     Message types shared by the app and the server
  wordlists/    Word lists as JSON, plus scripts to build and check them
supabase/       Database migration and Supabase setup steps
docs/           Rules (SPEC), design guide and screens, build plan, deploy guide
render.yaml     Render setup for the game server
```

## Running it locally

You need **Node 24** (see `.nvmrc`) and **pnpm** (the version is pinned in
`package.json`; `corepack enable` picks it up). For the phone app, install
**Expo Go** on your phone.

```sh
pnpm install
```

**Set up the `.env` files.** Each app has a commented `.env.example` that
explains every variable. Copy them:

```sh
cp apps/server/.env.example apps/server/.env
cp apps/app/.env.example apps/app/.env
```

The defaults work as they are: the website talks to the server on
`localhost:3000`, and with the Supabase values left empty everyone plays as a
guest. To try sign-in and history, create a free Supabase project, follow
[supabase/README.md](supabase/README.md), and fill in the Supabase values.
The secret key goes only in `apps/server/.env`, never in the app.

**Run it** (in two terminals):

```sh
pnpm --filter server dev    # game server on http://localhost:3000 (check /health)
pnpm --filter app web       # website on http://localhost:8081
```

**Phone app:** run `pnpm --filter app start` and scan the QR code with Expo
Go. Set `EXPO_PUBLIC_SERVER_URL` in `apps/app/.env` to your computer's
local network address (for example `http://192.168.1.20:3000`), not
`localhost`, and keep the phone on the same Wi-Fi.

**Play as several people in one browser:** a game needs 4 players, so open
tabs with `?player=1` to `?player=8` on the end of the address, for example
`http://localhost:8081/?player=2`. Each number is a separate player. This
only works in development.

**Tests and checks:**

```sh
pnpm test         # Vitest: game-core, word lists, server and app logic
pnpm typecheck    # TypeScript in every package
pnpm lint
pnpm format:check
```

## Deploying

The website deploys to Vercel and the game server to Render, both on free
plans, each time `main` is pushed. Supabase and Google sign-in need a few
one-time settings. The full guide, including environment variables, the
free-plan limits and rollback, is in [docs/DEPLOY.md](docs/DEPLOY.md).

## Roadmap

From [docs/PLAN.md](docs/PLAN.md):

- **Email sign-in:** already built, hidden until the game has its own domain
  and email provider
- **Scale up:** move the room directory to Redis, run several game servers
  behind a load balancer, save games in batches, add servers automatically
- **Word lists:** move them into a database with an admin page, and an AI
  check for unknown names
- **Phone apps in the stores:** App Store and Google Play listings, with Sign
  in with Apple

## Credits

Word lists ([packages/wordlists/SOURCES.md](packages/wordlists/SOURCES.md)):

- **Names:** [Wikidata](https://www.wikidata.org) (CC0 1.0) and
  [popular-names-by-country-dataset](https://github.com/sigpwned/popular-names-by-country-dataset)
  by sigpwned (CC0 1.0), plus names added by hand for this project
- **Countries:** compiled by hand from the
  [UN member-state list](https://www.un.org/en/about-us/member-states); country
  names and codes are facts, so no licence is needed
- **Flowers, fruits and animals:** written by hand for this project
- **Emoji:** part of the Unicode Standard
