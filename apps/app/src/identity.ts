/**
 * Who this device is. The player ID is a secret: it takes a seat back, so it
 * is sent only to the server in create/join requests and never shown.
 * Pure (storage is passed in) so it can be tested; `device-identity.ts` wires
 * it to AsyncStorage.
 */

export type Store = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

export type Session = { code: string };

export type Identity = {
  playerId(): Promise<string>;
  nickname(): Promise<string | null>;
  setNickname(nickname: string): Promise<void>;
  /** The room this device is playing in, kept so it can rejoin after a disconnect. */
  session(): Promise<Session | null>;
  setSession(session: Session | null): Promise<void>;
};

export function createIdentity(
  store: Store,
  options: { newId: () => string; devPlayer?: string },
): Identity {
  const prefix = options.devPlayer ? `lr:p${options.devPlayer}:` : "lr:";
  const key = (name: string) => prefix + name;
  let cachedId: Promise<string> | undefined;

  return {
    playerId() {
      cachedId ??= (async () => {
        const existing = await store.get(key("playerId"));
        if (existing) return existing;
        const id = options.newId();
        await store.set(key("playerId"), id);
        return id;
      })();
      return cachedId;
    },
    nickname: () => store.get(key("nickname")),
    setNickname: (nickname) => store.set(key("nickname"), nickname),
    async session() {
      const raw = await store.get(key("session"));
      if (!raw) return null;
      try {
        const parsed: unknown = JSON.parse(raw);
        const code = (parsed as { code?: unknown } | null)?.code;
        return typeof code === "string" ? { code } : null;
      } catch {
        return null;
      }
    },
    setSession: (session) =>
      session ? store.set(key("session"), JSON.stringify(session)) : store.remove(key("session")),
  };
}

/**
 * Development only, on the web: "?player=2" makes this tab a separate player,
 * so one browser can play as several people. Ignored everywhere else.
 */
export function devPlayerFromUrl(
  search: string,
  env: { dev: boolean; web: boolean },
): string | undefined {
  if (!env.dev || !env.web) return undefined;
  const value = new URLSearchParams(search).get("player");
  return value !== null && /^[1-8]$/.test(value) ? value : undefined;
}

/** A store in memory (tests, and a fallback when storage is unavailable). */
export function memoryStore(): Store {
  const data = new Map<string, string>();
  return {
    get: async (k) => data.get(k) ?? null,
    set: async (k, v) => {
      data.set(k, v);
    },
    remove: async (k) => {
      data.delete(k);
    },
  };
}
