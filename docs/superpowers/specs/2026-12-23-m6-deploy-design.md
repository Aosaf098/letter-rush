# Milestone 6: Deploy to the web (free): design

## Goal

Friends open a free `*.vercel.app` link, sign in with Google or play as guests,
and finish games against a free Render game server. The phone app (Expo Go)
joins the same live games. Nothing costs money.

## Hosting

| Part | Where | Plan | How it updates |
|---|---|---|---|
| Website (`apps/app`, `expo export -p web` → `dist/`) | Vercel | Hobby (free, non-commercial) | push to `main` |
| Game server (`apps/server`) | Render web service | Free | push to `main` (auto-deploy) |
| Accounts + saved games | Supabase (existing project) | Free | dashboard settings only |
| Google sign-in | Google Cloud OAuth client (existing) | free | consent screen published |

Why Render: of the hosts CLAUDE.md names, it is the only one with a lasting
free plan that supports WebSockets (Fly.io and Railway give new accounts
only paid plans or trial credit). Free limits
that matter to us: sleeps after 15 min with no HTTP requests or WebSocket
messages, about a minute to wake, 512 MB RAM / 0.1 CPU, 750 instance hours a
month (one always-on service is 744), and it may restart at any time. Rooms
live in memory, so a sleep, restart or deploy ends any game in progress; the
server only sleeps when nobody is playing, and the deploy guide says to push
when no one is playing.

Config as code: `render.yaml` (Blueprint) at the repo root and
`apps/app/vercel.json`. Secrets are set only in the hosts' dashboards.

## Decisions

1. **Server start after a production-only install:** move `tsx` from
   `devDependencies` to `dependencies` (smallest change; workspace packages
   are TypeScript source, which tsx runs as-is). No build step.
2. **Startup report:** `startupReport(config, env)` returns lines the server
   prints: the allowed origins (and "(default)" when it fell back to
   `http://localhost:8081`), and a `WARNING` when Supabase is off, worded
   differently when only one of the two keys is set.
3. **`*` in ALLOWED_ORIGINS:** see question Q1.
4. **Rate limit per connection:** a token bucket on each socket: 20 events
   burst, refilled at 10 per second. Normal play peaks at about 3 per second
   (answers are sent 300 ms after typing stops). Over the limit the event is
   not handled; events with an ack get `{ ok: false, error: "rate-limited" }`.
   A socket that keeps going for 10 s past the limit is disconnected.
5. **Junk tokens:** before any Supabase call, `tokenShapeOk(token)` checks: at
   most 4096 characters, three base64url parts, header JSON with a string
   `alg`, payload JSON with string `sub` and number `exp`. Anything else is
   `"invalid"` with no network call.
6. **Waking screen:** until the app's first successful connection in this
   session, any screen that needs the game server (Home, a room) shows a
   waking screen after 2 s of trying instead of a blank or Reconnecting.
   The app also calls `GET /health` once at launch so the server starts
   waking while the player is still on Welcome. After the first connection,
   drops use the existing Reconnecting screen. Layout: the Reconnecting
   screen's icon + title + body pattern, phone and wide. Wording: Q2.
7. **Email sign-in hidden:** `EXPO_PUBLIC_EMAIL_SIGNIN=on` shows it; unset
   hides the "Continue with email" button. Code stays, so turning it on
   later is a setting, not a rebuild of the feature. SPEC "Accounts and
   history" and DESIGN Welcome get a line saying email is off until custom
   SMTP; PLAN moves the SMTP item to "Later".
8. **Share message:** `shareMessage(code, siteUrl)` →
   `Join my Letter Rush game. Room code: K7M2Q\nhttps://<site>/?code=K7M2Q`
   (Home already prefills `?code=`). Site URL: the page's own origin on the
   web; `EXPO_PUBLIC_SITE_URL` in the phone app; with neither, the old text.
   Exact wording: Q3.
9. **Web page shell:** `apps/app/public/index.html` (Expo's single-page
   template) carries `<title>Letter Rush</title>`, a meta description,
   Open Graph + Twitter tags with an absolute `og:image` on the live address,
   `theme-color`, favicon and apple-touch-icon. Crawlers don't run
   JavaScript, so these must be in the HTML. Images: the logo tile (accent
   `#2F55D4` square, white bold "L", as in the wide top bar) at 48/180/512
   px, and a 1200×630 preview card in the design's colours; rendered with
   headless Chrome from an HTML file in the scratchpad (no new library).
10. **Privacy policy:** route `/privacy`, phone and wide layouts, linked from
    Welcome (small link under the buttons) and Settings. Also the Google
    consent screen's privacy URL. Content: what we store (Google name and
    email via Supabase, saved games, a random player ID on the device),
    who processes it (Supabase, Render, Vercel, Google), no ads or
    tracking, how to delete (in the app), contact (Q4).
11. **Load test:** a Node script using `socket.io-client` (already a server
    dev dependency, so no k6/Artillery): bots in rooms of 4 play real games
    on the shortest timer, ramping rooms in steps; reports ack latency p50/
    p95, errors and disconnects per step. Stops at the first step where p95
    > 500 ms or any error. Runs at most 10 minutes against the live server,
    guests only (no Supabase writes). The number goes in PLAN.md.
12. **Deploy guide:** `docs/DEPLOY.md`: first-time setup (the same list the
    user follows) and "deploying an update": run tests → commit → push main
    → watch Vercel and Render → check `/health` and a quick game; how to
    change an environment variable, roll back, and what to do when Supabase
    pauses a free project after a week of no use.

## Out of scope

Custom domain, custom SMTP / email sign-in, app store builds, more than one
server.

## User rulings (2026-12-23)

- Live site: `https://letter-rush-app.vercel.app`
- Q1: `*` in ALLOWED_ORIGINS makes the server refuse to start with
  "ALLOWED_ORIGINS can't be *: list your site addresses".
- Q2: waking screen: title "Waking up the server", body "This can take up to
  a minute…". After 90 s: "Can't reach the server. Check your connection and
  try again." with Try again.
- Q3: share text: "Join my Letter Rush game. Room code: K7M2Q" + newline +
  "https://letter-rush-app.vercel.app/?code=K7M2Q".
- Q4: privacy contact: aosafibad10@gmail.com
- Q5: preview tagline "One letter. Four answers. Be quick."; description "A
  quick word game for 4 to 8 friends. One letter, four categories, unique
  answers score."
