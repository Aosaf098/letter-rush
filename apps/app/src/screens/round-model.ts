import type { Category } from "@letter-rush/game-core";
import type { Answers, CurrentRound, PublicPlayer, RoundResults } from "@letter-rush/protocol";
import { wholeSeconds } from "../logic/clock";
import { CATEGORY_LABEL } from "../logic/wording";

/** One answer row per category the host chose, in the game's order. */
export function rowsFor(categories: readonly Category[]) {
  return categories.map((category) => ({ category, label: CATEGORY_LABEL[category] }));
}

/** When the round really ends: the countdown or the round timer, whichever is first. */
export function displayEnd(current: Pick<CurrentRound, "endsAt" | "countdown">): number {
  return current.countdown ? Math.min(current.endsAt, current.countdown.endsAt) : current.endsAt;
}

/** "Lina is done." / "You're done." + "The round ends in 7 seconds." */
export function bannerText(
  countdown: NonNullable<CurrentRound["countdown"]>,
  nameOf: (seatId: string) => string,
  you: string,
  msLeft: number,
): { who: string; rest: string } {
  const seconds = wholeSeconds(msLeft);
  return {
    who: countdown.bySeatId === you ? "You're done." : `${nameOf(countdown.bySeatId)} is done.`,
    rest: `The round ends in ${seconds} ${seconds === 1 ? "second" : "seconds"}.`,
  };
}

/** Share of the round timer left, 0 to 1, for the progress bar. */
export function progress(msLeft: number, timerSeconds: number): number {
  return Math.min(1, Math.max(0, msLeft / (timerSeconds * 1000)));
}

export function canPressDone(answers: Answers, categories: readonly Category[]): boolean {
  return categories.every((c) => (answers[c] ?? "").trim() !== "");
}

/**
 * Enter in answer box `index`: the next box, or Done from the last box when every
 * answer is filled in (otherwise the first empty box).
 */
export function enterAction(
  index: number,
  answers: Answers,
  categories: readonly Category[],
): { focus: number } | { done: true } {
  if (index < categories.length - 1) return { focus: index + 1 };
  const blank = categories.findIndex((c) => (answers[c] ?? "").trim() === "");
  return blank === -1 ? { done: true } : { focus: blank };
}

/** The box to focus when a round starts: the first, unless the answers are already locked. */
export function focusOnStart(
  current: Pick<CurrentRound, "youAreDone">,
  timeUp: boolean,
): number | null {
  return current.youAreDone || timeUp ? null : 0;
}

/** "Scores so far" on the wide round screen: totals after the last round, highest first. */
export function scoresSoFar(
  players: readonly PublicPlayer[],
  rounds: readonly RoundResults[],
  you: string,
): { seatId: string; nickname: string; total: number; isYou: boolean }[] {
  const totals = rounds.at(-1)?.totals ?? {};
  return players
    .map((p) => ({
      seatId: p.seatId,
      nickname: p.nickname,
      total: totals[p.seatId] ?? 0,
      isYou: p.seatId === you,
    }))
    .sort((a, b) => b.total - a.total);
}

/** Under a greyed-out Done: what's missing ("Fill in all 4 answers to finish."). */
export function doneHint(
  answers: Answers,
  categories: readonly Category[],
  locked: boolean,
): string | null {
  if (locked || canPressDone(answers, categories)) return null;
  return `Fill in all ${categories.length} answers to finish.`;
}

/** The wide round's "Press Enter …" hint: in the last box Enter presses Done. */
export function enterHint(focused: number | null, count: number): string {
  return focused === count - 1 ? "to finish" : "for the next box";
}

/** Phone keyboards: stay up between answer boxes; close after Enter in the last one (Done). */
export function submitBehaviorFor(index: number, count: number): "submit" | "blurAndSubmit" {
  return index === count - 1 ? "blurAndSubmit" : "submit";
}
