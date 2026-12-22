# Supabase setup

Letter Rush uses Supabase for sign-in (email code and Google) and for saved
games. Do these steps once in the Supabase dashboard
(https://supabase.com/dashboard, open the project).

## 1. Create the saved-games table

1. Left menu: **SQL Editor**, then **New query**.
2. Paste the whole of `supabase/migrations/0001_game_history.sql`.
3. Press **Run**. It should say "Success. No rows returned".
4. Check: left menu **Table Editor** lists `game_history`, and on
   **Authentication → Policies** `game_history` shows RLS enabled with one
   policy, "read own games".

## 2. Email sign-in codes

The app signs in with a 6-digit code typed into the app, not a link.

1. **Authentication → Emails → Templates** (on some dashboards:
   **Authentication → Email Templates**).
2. Open **Magic Link**. Set the subject to `Your Letter Rush code` and the
   body to:

   ```html
   <h2>Your Letter Rush code</h2>
   <p>Type this code into Letter Rush to sign in:</p>
   <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
   <p>It works once and expires soon. If you didn't ask for it, ignore this email.</p>
   ```

   Save.

3. Open **Confirm signup** (sent to a new email address the first time) and
   set the same subject and body. Save.
4. **Authentication → Sign In / Providers → Email**: keep **Email OTP
   Length** at 6 (the app expects 6 digits). Save if you changed it.

The built-in email sender only reaches members of your Supabase team, a few
emails an hour. Milestone 6 sets up our own email provider for friends.

## 3. Redirect URLs (already done)

**Authentication → URL Configuration → Redirect URLs** must include
`http://localhost:8081/**` (website) and `exp://**` (Expo Go).

## 4. Keys

**Project Settings → Data API**: the Project URL.
**Project Settings → API Keys**: the publishable key (`sb_publishable_…`) and
a secret key (`sb_secret_…`; press "Create new secret key" if none is
listed, then reveal and copy it).

- `apps/server/.env`: `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.
- `apps/app/.env`: `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

Never put the secret key in `apps/app/.env` or any `EXPO_PUBLIC_` variable.
