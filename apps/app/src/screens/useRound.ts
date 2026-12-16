import type { TextInput } from "react-native";
import type { Answers } from "@letter-rush/protocol";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { timeLeftMs } from "../logic/clock";
import { errorText } from "../logic/errors";
import { useGame } from "../state/game-context";
import type { RoomState } from "../state/room-state";
import { useNow } from "../ui/useNow";
import {
  bannerText,
  displayEnd,
  doneHint,
  enterAction,
  enterHint,
  focusOnStart,
  progress,
  rowsFor,
  scoresSoFar,
} from "./round-model";

/**
 * The round's state and actions, shared by the phone and wide layouts. Typed answers live
 * here, so resizing the window across 900 px mid-round keeps them.
 */
export function useRound(state: RoomState) {
  const { connection } = useGame();
  const { snapshot, offset } = state;
  const current = snapshot.current!;
  const { settings, players, you } = snapshot;
  const nameOf = (seatId: string) =>
    players.find((p) => p.seatId === seatId)?.nickname ?? "Someone";
  const now = useNow();
  const end = displayEnd(current);
  const left = timeLeftMs(end, offset, now);
  const timeUp = left <= 0;
  const locked = current.youAreDone || timeUp;

  const [answers, setAnswers] = useState<Answers>(current.yourAnswers);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Time's up on the server clock: send what's waiting straight away.
  useEffect(() => {
    if (timeUp) connection.flush();
  }, [timeUp, connection]);

  const type = (category: keyof Answers, text: string) => {
    const next = { ...answers, [category]: text };
    setAnswers(next);
    connection.sendAnswers(current.round, next);
  };

  // Keyboard: the first box is focused when the round starts (this screen mounts once per
  // round); Enter moves to the next box and presses Done from the last one.
  const [focused, setFocused] = useState<number | null>(null);
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);
  useEffect(() => {
    const first = focusOnStart(current, timeUp);
    if (first !== null) inputs.current[first]?.focus();
    // Only when the round starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const enter = (index: number) => {
    const action = enterAction(index, answers, settings.categories);
    if ("focus" in action) inputs.current[action.focus]?.focus();
    else if (!locked && !sending) void done();
  };

  const done = async () => {
    setSending(true);
    setError(null);
    const ack = await connection.done(current.round, answers);
    setSending(false);
    if (!ack.ok) setError(ack.error === "offline" ? "You're offline." : errorText(ack.error));
  };

  const banner = current.countdown ? bannerText(current.countdown, nameOf, you, left) : null;
  const doneLabel = current.youAreDone ? "Waiting for the others" : timeUp ? "Time's up" : "Done";

  return {
    current,
    settings,
    rows: rowsFor(settings.categories),
    answers,
    type,
    done,
    enter,
    /** Ref setter for answer box `index` (keyboard focus). */
    /** onFocus / onBlur for answer box `index` (the Enter hint follows the focused box). */
    onFocus: (index: number) => () => setFocused(index),
    onBlur: () => setFocused(null),
    enterHint: enterHint(focused, settings.categories.length),
    doneHint: doneHint(answers, settings.categories, locked),
    inputRef: (index: number) => (el: ComponentRef<typeof TextInput> | null) => {
      inputs.current[index] = el;
    },
    left,
    timeUp,
    locked,
    sending,
    error,
    banner,
    doneLabel,
    progress: progress(left, settings.timerSeconds),
    scores: scoresSoFar(players, snapshot.rounds, you),
    code: snapshot.code,
  };
}

export type RoundModel = ReturnType<typeof useRound>;
