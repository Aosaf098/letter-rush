# Load test

Bots play real games against a game server, in rooms of 4, and the test adds
rooms in steps until the server slows down. Bots play as guests, so nothing
is written to Supabase.

```sh
pnpm --filter server load-test -- --url https://letter-rush-server.onrender.com
```

Options (defaults in brackets):

- `--url` the game server [`http://localhost:3000`]
- `--step` rooms added each step [5]
- `--step-seconds` how long each step runs [60]
- `--max-rooms` stop after this many rooms [100]
- `--max-minutes` stop after this long [10]

Each bot types an answer every 2 seconds and presses Done after about 7
seconds, so a round lasts about 10 seconds: a busier game than real players
make. The host starts the next round, and after 5 rounds a new game.

Each step prints the rooms and players open, the rounds finished, the
number of replies, how long replies took (p50 and p95, in milliseconds),
errors and dropped connections. The test stops at the first step where p95
is over 500 ms, anything fails, or a limit is reached, and prints the
largest step that stayed fast.

On the free Render server:

- Wake it first (open `/health` in a browser and wait for `{"ok":true}`).
- Keep it short (the 10-minute limit is the default) and run it when
  nobody is playing: it shares the server with real games.
- Write the result in `docs/PLAN.md` (Milestone 6).
