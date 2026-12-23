import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { useAuth } from "../auth/auth-context";
import { prefillNickname } from "../auth/auth-model";
import { errorText } from "../logic/errors";
import { useGame } from "../state/game-context";
import {
  cleanCode,
  cleanNickname,
  codeProblem,
  homeHeadline,
  nicknameProblem,
  sharedCode,
  type CodeStore,
} from "./home-model";

export const KICK_TEXT = {
  closed: "This room has closed.",
  replaced: "You're playing this game on another screen.",
  gone: "That game has ended.",
} as const;

/** A shared link's room code, kept for this browser tab (web only). */
const SHARED_CODE_KEY = "lr:sharedCode";
const tabCodeStore: CodeStore = {
  get: () => {
    try {
      return window.sessionStorage.getItem(SHARED_CODE_KEY);
    } catch {
      return null;
    }
  },
  set: (code) => {
    try {
      window.sessionStorage.setItem(SHARED_CODE_KEY, code);
    } catch {
      // Storage blocked: the code just won't survive Welcome.
    }
  },
  clear: () => {
    try {
      window.sessionStorage.removeItem(SHARED_CODE_KEY);
    } catch {
      // Nothing kept.
    }
  },
};

const offlineText = "Can't reach the game server. Check your connection and try again.";

/** Home's state and actions, shared by the phone and wide layouts. */
export function useHome() {
  const router = useRouter();
  const { connection, identity, state, kicked, clearKicked } = useGame();
  const auth = useAuth();
  const [nickname, setNickname] = useState("");
  // Kept until Home is really shown, so it survives Welcome and Google sign-in.
  const [code, setCode] = useState(() =>
    Platform.OS === "web" && typeof window !== "undefined"
      ? sharedCode(window.location.search, tabCodeStore, { keep: true })
      : "",
  );
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    if (auth.status === "guest" || auth.status === "signedIn") tabCodeStore.clear();
  }, [auth.status]);
  const [nickError, setNickError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** The nickname saved on this device, for the wide headline ("Ready for a round, Sam?"). */
  const [savedName, setSavedName] = useState<string | null>(null);
  useEffect(() => {
    void identity.nickname().then((saved) => {
      setSavedName(saved ?? null);
      // Pre-fill: the last nickname on this device, else the signed-in player's name.
      const fill = prefillNickname(saved ?? null, auth.displayName);
      if (fill) setNickname((current) => current || fill);
    });
  }, [identity, auth.displayName]);

  // Back in a room (created, joined or rejoined): go to it.
  useEffect(() => {
    if (state) router.replace(`/room/${state.snapshot.code}`);
  }, [state, router]);

  // Nothing chosen on this device yet (or just signed out): Welcome first.
  useEffect(() => {
    if (auth.status === "welcome" && !state) router.replace("/welcome");
  }, [auth.status, state, router]);

  const checkNickname = () => {
    const problem = nicknameProblem(nickname);
    setNickError(problem);
    return problem === null;
  };

  const create = async () => {
    clearKicked();
    setCodeError(null);
    if (!checkNickname()) return;
    setBusy(true);
    const ack = await connection.create(cleanNickname(nickname));
    setBusy(false);
    if (!ack.ok) setNickError(ack.error === "offline" ? offlineText : errorText(ack.error));
  };

  const join = async () => {
    clearKicked();
    const nickOk = checkNickname();
    const problem = codeProblem(code);
    setCodeError(problem);
    if (!nickOk || problem) return;
    setBusy(true);
    const ack = await connection.join(cleanCode(code), cleanNickname(nickname));
    setBusy(false);
    if (ack.ok) return;
    if (ack.error === "nickname-taken") setNickError(errorText(ack.error));
    else setCodeError(ack.error === "offline" ? offlineText : errorText(ack.error));
  };

  return {
    /** Home is drawn only once the sign-in state is known and no Welcome is due. */
    ready: auth.status === "guest" || auth.status === "signedIn",
    nickname,
    setNickname: (text: string) => {
      setNickname(text);
      setNickError(null);
    },
    code,
    setCode: (text: string) => {
      setCode(text);
      setCodeError(null);
    },
    nickError,
    codeError,
    busy,
    kicked,
    headline: homeHeadline(savedName, auth.displayName),
    /** The signed-in player's name for the avatar, or null for guests. */
    accountName: auth.status === "signedIn" ? auth.displayName : null,
    create,
    join,
    openRules: () => router.push("/rules"),
    openHistory: () => router.push("/history"),
    openSignIn: () => router.push("/welcome"),
  };
}

export type HomeModel = ReturnType<typeof useHome>;
