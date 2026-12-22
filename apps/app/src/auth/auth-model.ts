/** Sign-in rules and wording. Pure, so they can be tested. */

export type AuthStatus = "welcome" | "guest" | "signedIn";
/** What was picked on the Welcome screen, remembered on the device. */
export type WelcomeChoice = "guest" | null;

/** Which screen state the app is in (docs/SPEC.md "Accounts and history"). */
export function authStatus(input: {
  configured: boolean;
  hasSession: boolean;
  choice: WelcomeChoice;
}): AuthStatus {
  if (!input.configured) return "guest";
  if (input.hasSession) return "signedIn";
  return input.choice === "guest" ? "guest" : "welcome";
}

type UserLike = { email?: string | undefined; user_metadata?: Record<string, unknown> };

const firstWord = (value: unknown): string =>
  typeof value === "string" ? (value.trim().split(/\s+/)[0] ?? "") : "";

/** The Google first name, else the part of the email before "@". */
export function displayName(user: UserLike): string {
  const meta = user.user_metadata ?? {};
  return (
    firstWord(meta.given_name) ||
    firstWord(meta.full_name) ||
    firstWord(meta.name) ||
    (user.email ?? "").split("@")[0] ||
    ""
  );
}

const MAX_NICKNAME = 16;

/** The nickname last used on this device, else the display name (cut to 16 characters). */
export function prefillNickname(saved: string | null, display: string): string {
  return saved || [...display].slice(0, MAX_NICKNAME).join("");
}

const EMAIL_TEXT = "Enter an email address like sam@example.com.";

export function emailProblem(text: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim()) ? null : EMAIL_TEXT;
}

/** A sign-in code: exactly 6 digits; spaces are ignored. */
export function codeProblem(text: string): string | null {
  return /^\d{6}$/.test(text.replace(/\s+/g, "")) ? null : "Enter the 6-digit code from the email.";
}

/** A Supabase AuthError (or the parts of one we read), or "offline". */
export type AuthErrorLike =
  { code?: string | undefined; status?: number | undefined; name?: string | undefined } | "offline";

const OFFLINE = "Can't reach the sign-in service. Check your connection and try again.";
const isOffline = (e: Exclude<AuthErrorLike, "offline">) =>
  e.name === "AuthRetryableFetchError" || e.status === 0;

/** A plain sentence for a Supabase Auth error while sending or checking a code. */
export function authErrorText(error: AuthErrorLike): string {
  if (error === "offline" || isOffline(error)) return OFFLINE;
  // Supabase answers otp_expired for a wrong code as well as an expired one.
  if (error.code === "otp_expired") {
    return "That code isn't right or has expired. Check it, or send another email.";
  }
  if (error.code === "email_address_invalid") return EMAIL_TEXT;
  if (error.status === 429 || error.code?.startsWith("over_")) {
    return "Too many tries. Wait a minute and try again.";
  }
  return "Something went wrong. Please try again.";
}

/** A plain sentence for an error when a Google or email link comes back to the app. */
export function callbackErrorText(error: AuthErrorLike): string {
  if (error === "offline" || isOffline(error)) return OFFLINE;
  if (error.code === "pkce_code_verifier_not_found" || error.code === "bad_code_verifier") {
    return "This sign-in link only works on the device and browser where you asked for it. Go back there, or type the code instead.";
  }
  if (error.code === "flow_state_expired" || error.code === "otp_expired") {
    return "That sign-in link has expired. Send another email.";
  }
  return authErrorText(error);
}

/** Where the session is kept: one per dev `?player=N` tab, so test tabs can differ. */
export function authStorageKey(devPlayer?: string): string {
  return devPlayer ? `lr:p${devPlayer}:auth` : "lr:auth";
}

/** The code, or the error, that Supabase sends back to the callback address (query or hash). */
export function callbackParams(url: string): { code?: string; errorCode?: string } {
  const query = /\?([^#]*)/.exec(url)?.[1] ?? "";
  const hash = /#(.*)$/.exec(url)?.[1] ?? "";
  const params = new URLSearchParams(query);
  for (const [k, v] of new URLSearchParams(hash)) if (!params.has(k)) params.set(k, v);
  const errorCode = params.get("error_code") || params.get("error");
  if (errorCode) return { errorCode };
  const code = params.get("code");
  return code ? { code } : {};
}

/** A plain sentence for a failed "Delete account and history". */
export function deleteErrorText(status: number | "offline"): string {
  if (status === "offline")
    return "Can't reach the game server. Check your connection and try again.";
  if (status === 401) return "Your sign-in has expired. Sign in again, then try again.";
  if (status === 503) return "Accounts aren't available right now. Try again later.";
  return "Something went wrong. Please try again.";
}

const FIELD_ERRORS = new Set([
  EMAIL_TEXT,
  "Enter the 6-digit code from the email.",
  "That code isn't right or has expired. Check it, or send another email.",
]);

/** True when the error is about what was typed, so the field turns red; not for service errors. */
export function errorMarksField(text: string): boolean {
  return FIELD_ERRORS.has(text);
}
