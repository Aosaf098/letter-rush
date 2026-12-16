import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { useGame } from "../state/game-context";
import { backToGame } from "./side-screen";

/** Closes this screen and returns to the room when the game starts (see backToGame). */
export function useBackToGameOnStart(): void {
  const router = useRouter();
  const { state } = useGame();
  const phase = state?.snapshot.phase ?? null;
  const code = state?.snapshot.code;
  const openedIn = useRef(phase);
  useEffect(() => {
    if (!backToGame(openedIn.current, phase)) return;
    openedIn.current = phase;
    if (router.canGoBack()) router.back();
    else if (code) router.replace(`/room/${code}`);
  }, [phase, code, router]);
}
