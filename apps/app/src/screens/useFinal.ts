import { useRouter } from "expo-router";
import { useState } from "react";
import { errorText } from "../logic/errors";
import { tieBreakNote, winnerLine } from "../logic/standings";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { finalRows } from "./results-model";

/** The final scoreboard's state and actions, shared by the phone and wide layouts. */
export function useFinal(state: RoomState) {
  const router = useRouter();
  const { connection } = useGame();
  const { snapshot } = state;
  const { players, you, code } = snapshot;
  const standings = snapshot.standings ?? [];
  const nameOf = (seatId: string) => players.find((p) => p.seatId === seatId)?.nickname ?? "Player";
  const winner = standings[0];
  const note = tieBreakNote(standings, nameOf);
  const [error, setError] = useState<string | null>(null);

  const playAgain = async () => {
    setError(null);
    const ack = await connection.playAgain();
    if (!ack.ok) setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
  };

  const home = async () => {
    await connection.leave();
    router.replace("/");
  };

  return {
    code,
    title: winnerLine(standings, nameOf),
    winner,
    roundsPlayed: snapshot.rounds.length,
    note,
    rows: finalRows(standings, players, you),
    nameOf,
    error,
    playAgain,
    home,
    openGraph: () => router.push(`/room/${code}/graph`),
  };
}

export type FinalModel = ReturnType<typeof useFinal>;
