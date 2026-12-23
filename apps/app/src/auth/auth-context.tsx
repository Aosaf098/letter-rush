import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { serverUrl } from "../config";
import { currentDevPlayer, deviceStore } from "../device-identity";
import {
  authErrorText,
  authStatus,
  callbackErrorText,
  deleteErrorText,
  displayName,
  type AuthStatus,
  type WelcomeChoice,
} from "./auth-model";
import { authCallbackUrl, finishSignIn, signInWithGoogle } from "./callback";
import type { StoredUser } from "./stored-session";
import { currentAccessToken, quickSession, supabase } from "./supabase";

/** Every action resolves with an error sentence to show, or null when it worked. */
type Auth = {
  status: AuthStatus | "loading";
  /** Sign-in is set up (Supabase keys present). */
  configured: boolean;
  displayName: string;
  email: string;
  sendEmail(email: string): Promise<string | null>;
  verifyCode(email: string, code: string): Promise<string | null>;
  signInWithGoogle(): Promise<string | null>;
  /** The auth/callback route: swaps a Google or email-link code for a session. */
  finishSignIn(url: string): Promise<string | null>;
  playAsGuest(): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<string | null>;
  /** A fresh access token while signed in, else null. Sent with create and join. */
  accessToken(): Promise<string | null>;
};

const AuthContext = createContext<Auth | null>(null);

const choiceKey = () => {
  const dev = currentDevPlayer();
  return dev ? `lr:p${dev}:welcome` : "lr:welcome";
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => supabase(), []);
  const [user, setUser] = useState<StoredUser | null>(null);
  const [choice, setChoice] = useState<WelcomeChoice>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    const stored = deviceStore.get(choiceKey()).catch(() => null);
    // Never more than 3 s: with Supabase unreachable, the session kept on the device counts.
    const current = quickSession().catch(() => null);
    void Promise.all([stored, current]).then(([saved, s]) => {
      if (!live) return;
      setChoice(saved === "guest" ? "guest" : null);
      setUser(s?.user ?? null);
      setReady(true);
    });
    // The first state comes from quickSession; later sign-ins, refreshes and sign-outs from here.
    const sub = client?.auth.onAuthStateChange((event, s) => {
      if (event !== "INITIAL_SESSION") setUser(s?.user ?? null);
    });
    return () => {
      live = false;
      sub?.data.subscription.unsubscribe();
    };
  }, [client]);

  const value = useMemo<Auth>(() => {
    const remember = async (next: WelcomeChoice) => {
      setChoice(next);
      try {
        if (next) await deviceStore.set(choiceKey(), next);
        else await deviceStore.remove(choiceKey());
      } catch {
        // Storage unavailable: the choice lasts until the app closes.
      }
    };
    const accessToken = currentAccessToken;
    const signOut = async () => {
      await client?.auth.signOut({ scope: "local" }).catch(() => undefined);
      setUser(null);
      await remember(null);
    };
    return {
      status: ready
        ? authStatus({ configured: client !== null, hasSession: user !== null, choice })
        : "loading",
      configured: client !== null,
      displayName: user ? displayName(user) : "",
      email: user?.email ?? "",
      async sendEmail(email) {
        if (!client) return authErrorText("offline");
        const { error } = await client.auth
          .signInWithOtp({ email: email.trim(), options: { emailRedirectTo: authCallbackUrl() } })
          .catch(() => ({ error: "offline" as const }));
        return error ? authErrorText(error) : null;
      },
      async verifyCode(email, code) {
        if (!client) return authErrorText("offline");
        const { error } = await client.auth
          .verifyOtp({ email: email.trim(), token: code.replace(/\s+/g, ""), type: "email" })
          .catch(() => ({ error: "offline" as const }));
        return error ? authErrorText(error) : null;
      },
      async signInWithGoogle() {
        if (!client) return authErrorText("offline");
        const result = await signInWithGoogle(client).catch(() => "offline" as const);
        if (result === null || result === "cancelled") return null;
        return callbackErrorText(result);
      },
      async finishSignIn(url) {
        if (!client) return callbackErrorText("offline");
        const error = await finishSignIn(client, url);
        return error ? callbackErrorText(error) : null;
      },
      playAsGuest: () => remember("guest"),
      signOut,
      async deleteAccount() {
        const token = await accessToken();
        if (!token) return deleteErrorText(401);
        let status: number | "offline";
        try {
          const res = await fetch(`${serverUrl()}/account`, {
            method: "DELETE",
            headers: { authorization: `Bearer ${token}` },
          });
          status = res.status;
        } catch {
          status = "offline";
        }
        if (status !== 204) return deleteErrorText(status);
        await signOut();
        return null;
      },
      accessToken,
    };
  }, [client, user, choice, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider");
  return auth;
}
