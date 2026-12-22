import { useRouter } from "expo-router";
import { useEffect, useReducer, useState } from "react";
import { useAuth } from "../auth/auth-context";
import { codeProblem, emailProblem } from "../auth/auth-model";
import { useNow } from "../ui/useNow";
import { initialWelcome, resendLabel, resendWait, welcomeStep } from "./welcome-model";

/** Welcome's state and actions, shared by the phone and wide layouts. */
export function useWelcome() {
  const router = useRouter();
  const auth = useAuth();
  const [state, dispatch] = useReducer(welcomeStep, initialWelcome);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const now = useNow(1000);

  // Signed in (code, Google, or a link opened in another tab): go Home.
  useEffect(() => {
    if (auth.status === "signedIn") router.replace("/");
  }, [auth.status, router]);

  const run = async (action: () => Promise<string | null>) => {
    setBusy(true);
    setError(null);
    const problem = await action();
    setBusy(false);
    setError(problem);
    return problem === null;
  };

  const send = async (to: string) => {
    const sent = await run(() => auth.sendEmail(to));
    if (sent) {
      dispatch({ type: "sent", email: to.trim(), at: Date.now() });
      setCode("");
    }
  };

  const wait = state.step === "code" ? resendWait(state.sentAt, now) : 0;

  return {
    step: state.step,
    sentTo: state.step === "code" ? state.email : "",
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
    busy,
    resendText: resendLabel(wait),
    canResend: wait === 0 && !busy,
    google: () => void run(() => auth.signInWithGoogle()),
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
      else void run(() => auth.verifyCode(state.email, code));
    },
    playAsGuest: () => {
      void auth.playAsGuest().then(() => router.replace("/"));
    },
  };
}

export type WelcomeModel = ReturnType<typeof useWelcome>;
