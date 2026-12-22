import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, processLock, type SupabaseClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import { supabaseConfig } from "../config";
import { currentDevPlayer } from "../device-identity";
import { authStorageKey } from "./auth-model";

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

/** A fresh access token while signed in (refreshed if needed), else null. */
export async function currentAccessToken(): Promise<string | null> {
  const client = supabase();
  if (!client) return null;
  try {
    const { data } = await client.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}
