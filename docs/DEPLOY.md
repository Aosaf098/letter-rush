# Deploying Letter Rush

Everything runs on free plans:

| Part | Where | Address |
| --- | --- | --- |
| Website (`apps/app`) | Vercel, Hobby plan | https://letter-rush-app.vercel.app |
| Game server (`apps/server`) | Render, Free plan | `https://<name>.onrender.com` (Render shows it) |
| Accounts and saved games | Supabase, Free plan | Supabase dashboard |
| Google sign-in | Google Cloud (no billing account) | Google Auth Platform |

Both Vercel and Render deploy on their own when `main` is pushed to GitHub.

## What the free plans mean for us

- **Render sleeps** after 15 minutes with no visits or game messages, and
  takes about a minute to wake. The app shows "Waking up the server" while
  it does.
- **Rooms live in the server's memory.** A sleep, a restart (Render may
  restart free servers at any time) or a deploy ends any game in progress.
  Deploy when nobody is playing.
- **Render free hours:** 750 a month, and one server running all month uses
  about 744, so one server fits. Don't add a second free service.
- **Supabase pauses** a free project after about a week with no activity.
  Sign-in and history then stop working (guests can still play). To
  restore it: Supabase dashboard → the project → **Restore project**. It is
  free and takes a few minutes.
- **Vercel Hobby** is for personal, non-commercial projects. No ads, no
  payments.

## First-time setup

Done once. If a site asks for a credit card, stop: none of this needs one.

### A. Vercel (website)

1. vercel.com → **Sign Up** → **Continue with GitHub** → **Hobby**.
2. **Add New → Project** → import `letter-rush`. Project name
   `letter-rush-app`, **Root Directory** `apps/app`. The build settings come
   from `apps/app/vercel.json`. Deploy.
3. **Settings → Environment Variables**, for Production:
   - `EXPO_PUBLIC_SERVER_URL` = the Render address (step B)
   - `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
     (copy from `apps/app/.env`)
   - `ENABLE_EXPERIMENTAL_COREPACK` = `1` (so Vercel uses the pnpm version
     in `package.json`)
   - Leave `EXPO_PUBLIC_EMAIL_SIGNIN` unset (email sign-in stays hidden).
4. **Deployments** → the latest one → **⋯ → Redeploy**. `EXPO_PUBLIC_`
   values are built into the site, so every change to them needs a redeploy.

### B. Render (game server)

1. render.com → **Get Started** → **GitHub**. Give it access to the
   `letter-rush` repository only.
2. **New → Blueprint** → choose `letter-rush`. Render reads `render.yaml`:
   one web service, `letter-rush-server`, plan **Free**.
3. Fill in the values it asks for:
   - `ALLOWED_ORIGINS` = `https://letter-rush-app.vercel.app`
   - `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (copy from
     `apps/server/.env`)
4. **Apply**. When the service says **Live**, open
   `https://<name>.onrender.com/health`: it should show `{"ok":true}`.
5. **Logs**: the startup lines should read
   `Allowed origins: https://letter-rush-app.vercel.app` and
   `Accounts: on`, with no `WARNING`.

### C. Supabase

**Authentication → URL Configuration**:

- **Site URL**: `https://letter-rush-app.vercel.app`
- **Redirect URLs**: add `https://letter-rush-app.vercel.app/**`. Keep
  `http://localhost:8081/**` and `exp://**` for development.

### D. Google

console.cloud.google.com → the project used for sign-in:

1. **APIs & Services → Credentials** → the Web OAuth client →
   **Authorized JavaScript origins**: add
   `https://letter-rush-app.vercel.app`. The redirect URI stays the
   Supabase one (`https://<project>.supabase.co/auth/v1/callback`). Save.
2. **Google Auth Platform → Branding**: home page
   `https://letter-rush-app.vercel.app/`, privacy policy
   `https://letter-rush-app.vercel.app/privacy`. If Google won't accept
   `vercel.app` as an authorized domain, leave these empty: they're
   optional for an app that only asks for name and email.
3. **Audience → Publish app** → Confirm. Letter Rush asks only for name and
   email, so Google doesn't review it. The consent screen names
   `supabase.co` rather than "Letter Rush" (showing the app's name needs
   Google's brand check, which needs a domain you own).

### E. Phone app (Expo Go) against the live server

In `apps/app/.env`, set `EXPO_PUBLIC_SERVER_URL` to the Render address and
`EXPO_PUBLIC_SITE_URL=https://letter-rush-app.vercel.app`, then
`pnpm --filter app start`.

## Deploy an update

1. Check everything locally:
   `pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`.
2. Commit on a branch and fast-forward `main` when ready.
3. Make sure nobody is playing (a deploy ends games in progress).
4. `git push origin main`.
5. Watch both builds:
   - Vercel → **Deployments**: the new one turns **Ready** (about 2
     minutes).
   - Render → the service → **Events**: "Deploy live" (about 3 to 5
     minutes). If the build fails, the old version keeps running.
6. Check: `https://<name>.onrender.com/health` shows `{"ok":true}`, then
   open the site and play a quick game with two browser windows (or four
   for a full game).

## Change a setting

- **Website** (`EXPO_PUBLIC_...`): Vercel → Settings → Environment
  Variables → edit → then **Redeploy** the latest deployment.
- **Server** (`ALLOWED_ORIGINS`, Supabase keys): Render → the service →
  **Environment** → edit → **Save, rebuild and deploy**.
- A new variable also goes in the matching `.env.example`, and on the
  server in `render.yaml` (`sync: false` for secrets).

## Roll back

- **Website**: Vercel → Deployments → an older good one → **⋯ → Promote to
  Production**. Instant.
- **Server**: Render → the service → **Events** → an older deploy →
  **Rollback**.
- Then fix the problem on `main`; the next push deploys normally.

## When something is wrong

- **The site loads but stays on "Waking up the server"** for over a
  minute: open the Render address `/health`. No answer: check Render's
  Logs. Answers fine: the website's `EXPO_PUBLIC_SERVER_URL` is wrong, or
  the site's address is missing from `ALLOWED_ORIGINS` (exactly, with
  `https://` and no trailing slash; the server refuses game connections
  from other sites and logs the list when it starts).
- **Google sign-in fails or returns to the wrong site**: check Supabase's
  Site URL and Redirect URLs (step C) and Google's JavaScript origins
  (step D).
- **Sign-in and history stopped working**: Supabase may have paused the
  project (see above).
- **Render's build fails at `corepack enable`**: in Render → the service →
  **Settings**, set Build Command to
  `npx --yes pnpm@12.29.0 install --frozen-lockfile --prod` (and the same
  in `render.yaml`). The Start Command stays as it is.
- **Vercel's build fails at install** with a pnpm or lockfile version
  error: check that `ENABLE_EXPERIMENTAL_COREPACK=1` is set (step A).
- **Load test**: see `apps/server/load/README.md`.
