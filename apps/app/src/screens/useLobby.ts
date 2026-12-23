import type { GameSettings } from "@letter-rush/game-core";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Platform, Share } from "react-native";
import { siteUrl } from "../config";
import { errorText } from "../logic/errors";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { useFlash } from "../ui/useFlash";
import {
  unsavedNote,
  mergePendingSettings,
  pendingAfterFailure,
  settingsNote,
  settleSettings,
  shareMessage,
  shownSettings,
  startState,
} from "./lobby-model";

/** The lobby's state and actions, shared by the phone and wide layouts. */
export function useLobby(state: RoomState) {
  const router = useRouter();
  const { connection } = useGame();
  const { snapshot } = state;
  const { players, you, code } = snapshot;
  const isHost = players.find((p) => p.isHost)?.seatId === you;
  // Taps that arrive before the server answers build on each other (pending settings).
  // The state drives the screen; the ref lets a second quick tap see the first.
  const [pending, setPending] = useState<GameSettings | null>(null);
  const pendingRef = useRef<GameSettings | null>(null);
  const settings = shownSettings(snapshot.settings, settleSettings(snapshot.settings, pending));
  // Once the server's settings match, the pending copy is done (so it can't hide a later change).
  useEffect(() => {
    if (settleSettings(snapshot.settings, pendingRef.current) !== null) return;
    pendingRef.current = null;
    setPending(null);
  }, [snapshot.settings]);
  const start = startState({ you, players, categories: settings.categories });
  const [error, setError] = useState<string | null>(null);
  const [copied, flashCopied] = useFlash(2000);

  const change = async (next: Partial<GameSettings>) => {
    setError(null);
    const sent = mergePendingSettings(snapshot.settings, pendingRef.current, next);
    pendingRef.current = sent;
    setPending(sent);
    const ack = await connection.updateSettings(sent);
    if (!ack.ok) {
      // Snap back to the server's settings.
      pendingRef.current = pendingAfterFailure(pendingRef.current, sent);
      setPending(pendingRef.current);
      setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
    }
  };

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    flashCopied();
  };

  const share = async () => {
    const message = shareMessage(code, siteUrl());
    if (Platform.OS !== "web") {
      await Share.share({ message });
      return;
    }
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    if (nav?.share) {
      await nav.share({ text: message }).catch(() => {});
    } else {
      await Clipboard.setStringAsync(message);
      flashCopied();
    }
  };

  const startGame = async () => {
    setError(null);
    const ack = await connection.start();
    if (!ack.ok) setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
  };

  const leave = async () => {
    await connection.leave();
    router.replace("/");
  };

  return {
    /** Shown when this player's game won't be saved (sign-in couldn't be checked). */
    unsavedNote: unsavedNote(snapshot.unsaved),
    code,
    players,
    settings,
    isHost,
    start,
    error,
    copied,
    change,
    copy,
    share,
    startGame,
    leave,
    /** "Only Sam can change these." for guests. */
    settingsNote: settingsNote(isHost, players.find((p) => p.isHost)?.nickname ?? "the host"),
    openRules: () => router.push("/rules"),
  };
}

export type LobbyModel = ReturnType<typeof useLobby>;
