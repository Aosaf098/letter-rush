/**
 * Not waiting on Supabase: a time limit for its calls, and a way to read the session
 * supabase-js keeps on the device. Pure, so they can be tested.
 */

/** Resolves with the promise's value, or "timeout" if it takes longer than `ms` or fails. */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | "timeout"> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve("timeout"), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve("timeout");
      },
    );
  });
}

export type StoredUser = { email?: string; user_metadata?: Record<string, unknown> };

/**
 * The session supabase-js saved on this device (`raw` is its stored JSON), even if
 * its token has expired. Used when Supabase can't be reached to refresh it.
 */
export function storedSession(
  raw: string | null,
): { accessToken: string; user: StoredUser } | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as {
      access_token?: unknown;
      user?: { email?: unknown; user_metadata?: unknown } | null;
    };
    if (typeof value.access_token !== "string" || !value.user) return null;
    const user: StoredUser = {};
    if (typeof value.user.email === "string") user.email = value.user.email;
    if (value.user.user_metadata && typeof value.user.user_metadata === "object") {
      user.user_metadata = value.user.user_metadata as Record<string, unknown>;
    }
    return { accessToken: value.access_token, user };
  } catch {
    return null;
  }
}
