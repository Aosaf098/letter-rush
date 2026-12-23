import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useEffect, useReducer, useState } from "react";
import { useAuth } from "../auth/auth-context";
import { emailSignIn } from "../config";
import { codeProblem, emailProblem, errorMarksField } from "../auth/auth-model";
import { currentDevPlayer, deviceStore } from "../device-identity";
import { useNow } from "../ui/useNow";
import {
  initialWelcome,
  pendingEmail,
  resendLabel,
  resendWait,
  welcomeStep,
} from "./welcome-model";

type Busy = "send" | "verify" | "google" | null;

/** Where the code step is kept while the player is in their mail app (one per dev tab). */
const pendingKey = () => {
  const dev = currentDevPlayer();
  return dev ? `lr:p${dev}:pendingEmail` : "lr:pendingEmail";
};
const forgetPending = () => deviceStore.remove(pendingKey()).catch(() => undefined);

/** Welcome's state and actions, shared by the phone and wide layouts. */
export function useWelcome() {
  const router = useRouter();
  const auth = useAuth();
  const { deleted } = useLocalSearchParams<{ deleted?: string }>();
  const [state, dispatch] = useReducer(welcomeStep, initialWelcome);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const navigation = useNavigation();
  const now = useNow(1000);

  // Back from the mail app after a reload: carry on at the code step.
  useEffect(() => {
    if (!emailSignIn()) return;
    void deviceStore
      .get(pendingKey())
      .catch(() => null)
      .then((raw) => {
        const pending = pendingEmail(raw, Date.now());
        if (pending) dispatch({ type: "restore", pending });
      });
  }, []);

  // Signed in (code, Google, or a link opened in another tab): go Home.
  useEffect(() => {
    if (auth.status !== "signedIn") return;
    void forgetPending();
    router.replace("/");
  }, [auth.status, router]);

  const run = async (kind: Exclude<Busy, null>, action: () => Promise<string | null>) => {
    setBusy(kind);
    setError(null);
    const problem = await action();
    setBusy(null);
    setError(problem);
    return problem === null;
  };

  const send = async (to: string) => {
    const sent = await run("send", () => auth.sendEmail(to));
    if (!sent) return;
    const sentAt = Date.now();
    dispatch({ type: "sent", email: to.trim(), at: sentAt });
    setCode("");
    await deviceStore
      .set(pendingKey(), JSON.stringify({ email: to.trim(), sentAt }))
      .catch(() => undefined);
  };

  const wait = state.step === "code" ? resendWait(state.sentAt, now) : 0;

  return {
    step: state.step,
    openPrivacy: () => router.push("/privacy"),
    /** Off until custom email (SMTP) is set up: Google and guest only. */
    emailOn: emailSignIn(),
    sentTo: state.step === "code" ? state.email : "",
    /** Shown after "Delete account and history". */
    deletedNote: deleted === "1" ? "Your account and saved games were deleted." : null,
    /** Opened from a Sign in link (not the first open): offer a way back. */
    goBack: navigation.canGoBack() ? () => router.back() : null,
    email,
    setEmail: (text: string) => {
      setEmail(text);
      setError(null);
    },
    code,
    setCode: (text: string) => {
      setCode(text);
      setError(null);
    },
    error,
    /** Red field only for a problem with what was typed, not for service errors. */
    fieldInvalid: error !== null && errorMarksField(error),
    busy: busy !== null,
    sendLabel: busy === "send" ? "Sending…" : "Send email",
    signInLabel: busy === "verify" ? "Signing in…" : "Sign in",
    resendText: resendLabel(wait),
    canResend: wait === 0 && busy === null,
    google: () => void run("google", () => auth.signInWithGoogle()),
    useEmail: () => {
      setError(null);
      dispatch({ type: "useEmail" });
    },
    back: () => {
      setError(null);
      dispatch({ type: "back" });
    },
    differentEmail: () => {
      setError(null);
      if (state.step === "code") setEmail(state.email);
      void forgetPending();
      dispatch({ type: "differentEmail" });
    },
    sendEmail: () => {
      const problem = emailProblem(email);
      if (problem) setError(problem);
      else void send(email);
    },
    resend: () => {
      if (state.step === "code") void send(state.email);
    },
    signIn: () => {
      if (state.step !== "code") return;
      const problem = codeProblem(code);
      if (problem) setError(problem);
      else void run("verify", () => auth.verifyCode(state.email, code));
    },
    playAsGuest: () => {
      void forgetPending();
      void auth.playAsGuest().then(() => router.replace("/"));
    },
  };
}

export type WelcomeModel = ReturnType<typeof useWelcome>;
