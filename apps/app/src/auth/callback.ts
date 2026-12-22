import type { SupabaseClient } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { callbackParams, type AuthErrorLike } from "./auth-model";

/** Where Google and email links send the player back: the auth/callback route. */
export function authCallbackUrl(): string {
  return Platform.OS === "web" && typeof window !== "undefined"
    ? `${window.location.origin}/auth/callback`
    : Linking.createURL("auth/callback");
}

const exchanges = new Map<string, Promise<AuthErrorLike | null>>();

/**
 * Swaps a callback's code for a session. Each code is swapped once: on Android
 * the same redirect can reach both the browser sheet and the callback route.
 */
export function finishSignIn(client: SupabaseClient, url: string): Promise<AuthErrorLike | null> {
  const { code, errorCode } = callbackParams(url);
  if (errorCode) return Promise.resolve({ code: errorCode });
  if (!code) return Promise.resolve({ code: "no_code" });
  let pending = exchanges.get(code);
  if (!pending) {
    pending = client.auth
      .exchangeCodeForSession(code)
      .then(({ error }) => error)
      .catch(() => "offline" as const);
    exchanges.set(code, pending);
  }
  return pending;
}

/**
 * Google sign-in. Web: the page goes to Google and comes back to auth/callback.
 * Phone: a browser sheet opens and returns here. Resolves null when signed in
 * (or the page is leaving), "cancelled" when the player closed the sheet.
 */
export async function signInWithGoogle(
  client: SupabaseClient,
): Promise<AuthErrorLike | "cancelled" | null> {
  const redirectTo = authCallbackUrl();
  if (Platform.OS === "web") {
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    return error;
  }
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) return error;
  if (!data.url) return "offline";
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== "success") return "cancelled";
  return finishSignIn(client, result.url);
}
