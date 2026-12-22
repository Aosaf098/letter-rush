import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useAuth } from "../auth/auth-context";
import { listGames, loadGame } from "./history-api";
import type { GameSummary, SavedGame } from "./history-model";

export type Load<T> =
  { kind: "loading" } | { kind: "error" } | { kind: "missing" } | { kind: "ready"; value: T };

/** History is for signed-in players: guests go to Welcome. True once signed in. */
export function useSignedInOnly(): boolean {
  const auth = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (auth.status === "guest" || auth.status === "welcome") router.replace("/welcome");
  }, [auth.status, router]);
  return auth.status === "signedIn";
}

/** Runs `fetch` (again on `retry`) and keeps its result; "loading" until it answers. */
function useLoad<T>(
  fetch: () => Promise<T | null | "offline">,
  key: string,
  enabled: boolean,
): { load: Load<T>; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const request = `${key}#${attempt}`;
  const [result, setResult] = useState<{ request: string; load: Load<T> } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void fetch().then((value) => {
      if (!live) return;
      const load: Load<T> =
        value === "offline"
          ? { kind: "error" }
          : value === null
            ? { kind: "missing" }
            : { kind: "ready", value };
      setResult({ request, load });
    });
    return () => {
      live = false;
    };
    // `fetch` changes every render; `request` names what it loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, enabled]);
  const load: Load<T> = result && result.request === request ? result.load : { kind: "loading" };
  return { load, retry: () => setAttempt((n) => n + 1) };
}

/** My saved games, newest first. */
export function useGameList(enabled: boolean) {
  return useLoad<GameSummary[]>(listGames, "list", enabled);
}

/** One saved game. `missing` when it isn't in my history. */
export function useSavedGame(id: string | undefined, enabled: boolean) {
  return useLoad<SavedGame>(
    () => (id ? loadGame(id) : Promise.resolve(null)),
    id ?? "",
    enabled && id !== undefined,
  );
}
