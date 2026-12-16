import { useState } from "react";
import { errorText } from "../logic/errors";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { useNow } from "../ui/useNow";
import { answerRows, footer, standingsRows } from "./results-model";

/** Round results' state and actions, shared by the phone and wide layouts. */
export function useRoundResults(state: RoomState) {
  const { connection } = useGame();
  const { snapshot, offset } = state;
  const now = useNow(1000);
  const { players, you, settings } = snapshot;
  const results = snapshot.rounds[snapshot.rounds.length - 1]!;
  const [selected, setSelected] = useState(you);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameOf = (seatId: string) => players.find((p) => p.seatId === seatId)?.nickname ?? "Player";

  const mine = results.scores.find((s) => s.seatId === you);
  const rows = answerRows(results, selected, settings.categories, nameOf);
  const standings = standingsRows(results, players, you);
  const whose = selected === you ? "Your answers" : `${nameOf(selected)}'s answers`;
  const host = players.find((p) => p.isHost);
  const action = footer(results, host?.seatId === you, host?.nickname ?? "the host", now + offset);

  // One tap at a time; the round number stops a stale tap from skipping a round.
  const next = async () => {
    setSending(true);
    setError(null);
    const ack = await connection.nextRound(results.round);
    setSending(false);
    if (!ack.ok) setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
  };

  return {
    code: snapshot.code,
    rounds: settings.rounds,
    you,
    results,
    mine,
    rows,
    standings,
    whose,
    selected,
    setSelected,
    nameOf,
    action,
    next,
    sending,
    error,
  };
}

export type RoundResultsModel = ReturnType<typeof useRoundResults>;
