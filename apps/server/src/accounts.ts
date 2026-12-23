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
