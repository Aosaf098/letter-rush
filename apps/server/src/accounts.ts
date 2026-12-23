import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * What a sign-in token says about a new seat:
 * - `{ userId }`: a signed-in player; their game is saved.
 * - `"unsaved"`: the sign-in can't be checked right now (Supabase unreachable, or a
 *   token that expired because the app couldn't refresh it). The player is seated as
 *   a guest and told the game won't be saved (docs/SPEC.md "Accounts and history").
 * - `"invalid"`: a bad token; the seat is refused.
 */
export type AccountCheck = { userId: string } | "unsaved" | "invalid";

/** Turns a signed-in player's access token into their account. */
export interface AccountVerifier {
  verify(token: string): Promise<AccountCheck>;
}

/** True when the token's `exp` has passed. Reads the payload without trusting it. */
export function tokenExpired(token: string, now: number): boolean {
  try {
    const payload: unknown = JSON.parse(
      Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"),
    );
    const exp = (payload as { exp?: unknown } | null)?.exp;
    return typeof exp === "number" && exp * 1000 <= now;
  } catch {
    return false;
  }
}

const MAX_TOKEN_CHARS = 4096;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** Decodes one base64url JSON part of a token to an object, or null. */
function jsonPart(part: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Cheap check that a token looks like a Supabase access token (a JWT with
 * `alg`, `sub` and `exp`), so junk is refused without a call to Supabase.
 * Proves nothing about the signature: `getClaims` still checks that.
 */
export function tokenShapeOk(token: string): boolean {
  if (token.length > MAX_TOKEN_CHARS) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts.every((part) => BASE64URL.test(part))) return false;
  const header = jsonPart(parts[0] as string);
  const payload = jsonPart(parts[1] as string);
  return (
    typeof header?.alg === "string" &&
    typeof payload?.sub === "string" &&
    typeof payload.exp === "number"
  );
}

type ErrorLike = { name?: string; status?: number } | null | undefined;

/** Supabase couldn't be reached or failed, as opposed to rejecting the token. */
const unreachable = (error: ErrorLike) =>
  error?.name === "AuthRetryableFetchError" ||
  error?.name === "AuthUnknownError" ||
  error?.status === 0 ||
  (error?.status ?? 0) >= 500;

/**
 * Checks Supabase access tokens. `getClaims` verifies the signature against the
 * project's public keys (or asks Supabase Auth for projects on a shared secret).
 */
export class SupabaseAccountVerifier implements AccountVerifier {
  constructor(
    private readonly client: SupabaseClient,
    private readonly now: () => number = Date.now,
  ) {}

  async verify(token: string): Promise<AccountCheck> {
    if (!tokenShapeOk(token)) return "invalid";
    // Nothing is saved for it either way, so an expired token needs no network call.
    if (tokenExpired(token, this.now())) return "unsaved";
    try {
      const { data, error } = await this.client.auth.getClaims(token);
      if (error) return unreachable(error as ErrorLike) ? "unsaved" : "invalid";
      const claims = data?.claims;
      if (!claims || claims.role !== "authenticated" || typeof claims.sub !== "string") {
        return "invalid";
      }
      return { userId: claims.sub };
    } catch {
      // Network failure or the request timed out.
      return "unsaved";
    }
  }
}
