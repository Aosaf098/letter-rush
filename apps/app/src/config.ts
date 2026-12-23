/** Checks the server address. Pure, so it can be tested. */
export function serverUrlFrom(raw: string | undefined): string {
  const url = (raw ?? "").trim().replace(/\/+$/, "");
  if (url === "") {
    throw new Error(
      "EXPO_PUBLIC_SERVER_URL is not set. Copy apps/app/.env.example to apps/app/.env, " +
        "set the game server's address, and restart Expo.",
    );
  }
  return url;
}

/** The game server's address, built into the app from EXPO_PUBLIC_SERVER_URL. */
export function serverUrl(): string {
  // Expo replaces this exact expression at build time.
  return serverUrlFrom(process.env.EXPO_PUBLIC_SERVER_URL);
}

/** Supabase settings for sign-in and history; null runs the app guest-only. Pure, so it can be tested. */
export function supabaseConfigFrom(
  rawUrl: string | undefined,
  rawKey: string | undefined,
): { url: string; key: string } | null {
  const url = (rawUrl ?? "").trim().replace(/\/+$/, "");
  const key = (rawKey ?? "").trim();
  if (key.startsWith("sb_secret_")) {
    throw new Error(
      "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable key " +
        "(sb_publishable_...); the secret key belongs only in apps/server/.env.",
    );
  }
  return url !== "" && key !== "" ? { url, key } : null;
}

/** Built into the app from EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. */
export function supabaseConfig(): { url: string; key: string } | null {
  // Expo replaces these exact expressions at build time.
  return supabaseConfigFrom(
    process.env.EXPO_PUBLIC_SUPABASE_URL,
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

/** Email sign-in is shown only when set to "on". Pure, so it can be tested. */
export function emailSignInFrom(raw: string | undefined): boolean {
  return (raw ?? "").trim().toLowerCase() === "on";
}

/**
 * Whether the Welcome screen offers email sign-in. Off until a custom email
 * provider is set up for Supabase (docs/PLAN.md "Later: email sign-in").
 */
export function emailSignIn(): boolean {
  // Expo replaces this exact expression at build time.
  return emailSignInFrom(process.env.EXPO_PUBLIC_EMAIL_SIGNIN);
}

/**
 * The live website's address, for share links. Pure, so it can be tested.
 * `pageOrigin`: the page's own address on the web (null in the phone app);
 * `raw`: EXPO_PUBLIC_SITE_URL.
 */
export function siteUrlFrom(pageOrigin: string | null, raw: string | undefined): string | null {
  const url = (pageOrigin ?? raw ?? "").trim().replace(/\/+$/, "");
  return url === "" ? null : url;
}

/** The website's address for share links, or null when it isn't known. */
export function siteUrl(): string | null {
  // The phone app has a `window` but no `window.location`.
  const origin = typeof window !== "undefined" ? (window.location?.origin ?? null) : null;
  // Expo replaces this exact expression at build time.
  return siteUrlFrom(origin, process.env.EXPO_PUBLIC_SITE_URL);
}
