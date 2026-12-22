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
  codeFromSearch,
  codeProblem,
  homeHeadline,
  nicknameProblem,
} from "./home-model";

export const KICK_TEXT = {
  closed: "This room has closed.",
  replaced: "You're playing this game on another screen.",
  gone: "That game has ended.",
} as const;

const offlineText = "Can't reach the game server. Check your connection and try again.";

/** Home's state and actions, shared by the phone and wide layouts. */
export function useHome() {
  const router = useRouter();
  const { connection, identity, state, kicked, clearKicked } = useGame();
  const auth = useAuth();
  const [nickname, setNickname] = useState("");
  const [code, setCode] = useState(() =>
    Platform.OS === "web" && typeof window !== "undefined"
      ? codeFromSearch(window.location.search)
      : "",
  );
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
