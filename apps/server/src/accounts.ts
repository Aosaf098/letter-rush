import type { SupabaseClient } from "@supabase/supabase-js";

/** Turns a signed-in player's access token into their account ID, or null if it doesn't verify. */
export interface AccountVerifier {
  verify(token: string): Promise<{ userId: string } | null>;
}

/**
 * Checks Supabase access tokens. `getClaims` verifies the signature against the
 * project's public keys (or asks Supabase Auth for projects on a shared secret),
 * and checks that the token hasn't expired.
 */
export class SupabaseAccountVerifier implements AccountVerifier {
  constructor(private readonly client: SupabaseClient) {}

  async verify(token: string): Promise<{ userId: string } | null> {
    try {
      const { data, error } = await this.client.auth.getClaims(token);
      const claims = data?.claims;
      if (error || !claims || claims.role !== "authenticated" || typeof claims.sub !== "string") {
        return null;
      }
      return { userId: claims.sub };
    } catch {
      return null;
    }
  }
}
