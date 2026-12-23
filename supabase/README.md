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

## 2. Email sign-in (link now, code after custom SMTP)

Email sign-in is hidden in the app for now (`EXPO_PUBLIC_EMAIL_SIGNIN` in
`apps/app/.env.example`); it comes back with custom SMTP (`docs/PLAN.md`
"Later: email sign-in"). The rest of this section is for then.

The app accepts both ways to sign in by email:

- **The sign-in link** in Supabase's default email. Nothing to set up. The
  link only signs in on the device and browser where the email was asked
  for (website: the same browser; phone: opens Expo Go).
- **A 6-digit code** typed into the app. Supabase only lets new free
  projects edit email templates once a custom SMTP provider is connected,
  so the code arrives after Milestone 6's SMTP step.

When custom SMTP is connected (**Project Settings → Authentication → SMTP
Settings**, e.g. Resend):

1. **Authentication → Emails → Templates** (on some dashboards:
   **Authentication → Email Templates**).
2. Open **Magic Link**. Set the subject to `Your Letter Rush sign-in` and the
   body to (keeps the link, adds the code):

   ```html
   <h2>Sign in to Letter Rush</h2>
   <p>Type this code into Letter Rush:</p>
   <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
   <p>Or open this link on the same device: <a href="{{ .ConfirmationURL }}">Sign in</a></p>
   <p>It works once and expires soon. If you didn't ask for it, ignore this email.</p>
   ```

   Save.

3. Open **Confirm signup** (sent to a new email address the first time) and
   set the same subject and body. Save.
4. **Authentication → Sign In / Providers → Email**: keep **Email OTP
   Length** at 6 (the app expects 6 digits).

Until then the built-in sender only reaches members of your Supabase team,
a few emails an hour.

## 3. Site URL and redirect URLs

**Authentication → URL Configuration**:

- **Site URL**: `https://letter-rush-app.vercel.app` (the live website).
- **Redirect URLs** must include `https://letter-rush-app.vercel.app/**`
  (live website), `http://localhost:8081/**` (local website) and `exp://**`
  (Expo Go).

## 4. Keys

**Project Settings → Data API**: the Project URL.
**Project Settings → API Keys**: the publishable key (`sb_publishable_…`) and
a secret key (`sb_secret_…`; press "Create new secret key" if none is
listed, then reveal and copy it).

- `apps/server/.env`: `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.
- `apps/app/.env`: `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

Never put the secret key in `apps/app/.env` or any `EXPO_PUBLIC_` variable.
