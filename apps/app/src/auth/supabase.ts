import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, processLock, type SupabaseClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import { supabaseConfig } from "../config";
import { currentDevPlayer } from "../device-identity";
import { authStorageKey } from "./auth-model";
import { storedSession, withTimeout, type StoredUser } from "./stored-session";

let client: SupabaseClient | null | undefined;

/**
 * The app's Supabase client (publishable key only), or null when sign-in isn't
 * set up. The session lives in AsyncStorage (localStorage on the web), one per
 * dev `?player=N` tab.
 */
export function supabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const config = supabaseConfig();
  if (!config) {
    if (__DEV__)
      console.warn("Sign-in is off: EXPO_PUBLIC_SUPABASE_URL or _PUBLISHABLE_KEY is not set.");
    client = null;
    return client;
  }
  const native = Platform.OS !== "web";
  client = createClient(config.url, config.key, {
    auth: {
      storage: AsyncStorage,
      storageKey: authStorageKey(currentDevPlayer()),
      autoRefreshToken: true,
      persistSession: true,
      // The auth/callback route swaps the code itself, for Google and email links alike.
      detectSessionInUrl: false,
      flowType: "pkce",
      ...(native && { lock: processLock }),
    },
  });
  if (native) {
    // Phones: refresh the session only while the app is in front.
    const c = client;
    AppState.addEventListener("change", (state) => {
      if (state === "active") void c.auth.startAutoRefresh();
      else void c.auth.stopAutoRefresh();
    });
  }
  return client;
}

/** Longest the app waits on Supabase before carrying on without it. */
const SUPABASE_WAIT_MS = 3_000;

async function readStored() {
  const raw = await AsyncStorage.getItem(authStorageKey(currentDevPlayer())).catch(() => null);
  return storedSession(raw);
}

/**
 * The signed-in player's token and user, refreshed if Supabase answers within 3 s.
 * Otherwise (Supabase unreachable) the session kept on the device, even if its token
 * has expired: the player stays signed in, and the server plays them unsaved.
 */
export async function quickSession(): Promise<{ accessToken: string; user: StoredUser } | null> {
  const client = supabase();
  if (!client) return null;
  const result = await withTimeout(client.auth.getSession(), SUPABASE_WAIT_MS);
  if (result === "timeout") return readStored();
  const session = result.data.session;
  if (session) return { accessToken: session.access_token, user: session.user };
  // A refresh that failed on the network leaves the stored session in place.
  return result.error ? readStored() : null;
}

/** An access token while signed in, else null. Never waits on Supabase for more than 3 s. */
export async function currentAccessToken(): Promise<string | null> {
  return (await quickSession())?.accessToken ?? null;
}
