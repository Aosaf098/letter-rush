import type { Session } from "@supabase/supabase-js";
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
import { supabase } from "./supabase";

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
  const [session, setSession] = useState<Session | null>(null);
  const [choice, setChoice] = useState<WelcomeChoice>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    const stored = deviceStore.get(choiceKey()).catch(() => null);
    const current = client
      ? client.auth
          .getSession()
          .then(({ data }) => data.session)
          .catch(() => null)
      : Promise.resolve(null);
    void Promise.all([stored, current]).then(([saved, s]) => {
      if (!live) return;
      setChoice(saved === "guest" ? "guest" : null);
      setSession(s);
      setReady(true);
    });
    const sub = client?.auth.onAuthStateChange((_event, s) => setSession(s));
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
    const accessToken = async () => {
      if (!client) return null;
      const { data } = await client.auth.getSession().catch(() => ({ data: { session: null } }));
      return data.session?.access_token ?? null;
    };
    const signOut = async () => {
      await client?.auth.signOut({ scope: "local" }).catch(() => undefined);
      setSession(null);
      await remember(null);
    };
    const user = session?.user;
    return {
      status: ready
        ? authStatus({ configured: client !== null, hasSession: session !== null, choice })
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
  }, [client, session, choice, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider");
  return auth;
}
