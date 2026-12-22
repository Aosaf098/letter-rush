import type { Category } from "@letter-rush/game-core";
import type { PublicPlayer, PublicStanding, RoundResults } from "@letter-rush/protocol";
import { perfectRoundsText } from "../logic/standings";
import { answerNote, CATEGORY_LABEL, type AnswerNote } from "../logic/wording";

const nickname = (players: readonly PublicPlayer[], seatId: string) =>
  players.find((p) => p.seatId === seatId)?.nickname ?? "Player";

const withYou = (name: string, you: boolean) => (you ? `${name} (you)` : name);

export type AnswerRow = AnswerNote & {
  category: Category;
  label: string;
  /** As typed. */
  text: string;
  /** The matched list entry, for the picture (valid answers only). */
  entry: string | undefined;
};

/** One player's answers for a round, in the game's category order. Null if they missed it. */
export function answerRows(
  results: RoundResults,
  seatId: string,
  categories: readonly Category[],
  nameOf: (seatId: string) => string,
): AnswerRow[] | null {
  const score = results.scores.find((s) => s.seatId === seatId);
  if (!score || score.missed) return null;
  return categories.map((category) => {
    const answer = score.answers[category] ?? {
      text: "",
      check: { status: "blank" as const },
      points: 0,
      duplicate: false,
      sharedWith: [],
    };
    return {
      category,
      label: CATEGORY_LABEL[category],
      text: answer.text.trim(),
      entry: answer.check.status === "valid" ? answer.check.entry : undefined,
      ...answerNote(answer, category, results.letter, nameOf),
    };
  });
}

export type StandingRow = {
  seatId: string;
  place: number;
  name: string;
  round: string;
  total: number;
  you: boolean;
};

/** Standings after a round: by game total; equal totals share a place. */
export function standingsRows(
  results: RoundResults,
  players: readonly PublicPlayer[],
  you: string,
): StandingRow[] {
  const total = (seatId: string) => results.totals[seatId] ?? 0;
  const rows = results.scores.map((score) => ({
    seatId: score.seatId,
    place: 1 + results.scores.filter((o) => total(o.seatId) > total(score.seatId)).length,
    name: withYou(nickname(players, score.seatId), score.seatId === you),
    round: score.missed ? "Missed" : `+${score.total}`,
    total: total(score.seatId),
    you: score.seatId === you,
  }));
  return rows.sort((a, b) => a.place - b.place);
}

export type Footer = { kind: "button"; label: string } | { kind: "wait"; text: string };

/**
 * The host starts each round (docs/SPEC.md "Round flow"): the host gets "Start next round"
 * (after the last round "Show final scores"); everyone else waits for them by name, until
 * the host fallback (`openToAllAt`, server time) gives everyone the button.
 */
export function footer(
  results: RoundResults,
  isHost: boolean,
  hostName: string,
  serverNow: number,
): Footer {
  if (isHost || serverNow >= results.openToAllAt) {
    return { kind: "button", label: results.last ? "Show final scores" : "Start next round" };
  }
  const what = results.last ? "show the final scores" : "start the next round";
  return { kind: "wait", text: `Waiting for ${hostName} to ${what}.` };
}

export type FinalRow = {
  seatId: string;
  place: number;
  name: string;
  /** "1 perfect round", or null when there were none (no caption). */
  perfect: string | null;
  total: number;
  you: boolean;
};

export function finalRows(
  standings: readonly PublicStanding[],
  players: readonly PublicPlayer[],
  you: string,
): FinalRow[] {
  return standings.map((s) => ({
    seatId: s.seatId,
    place: s.place,
    name: withYou(nickname(players, s.seatId), s.seatId === you),
    perfect: s.rounds40 > 0 ? perfectRoundsText(s.rounds40) : null,
    total: s.total,
    you: s.seatId === you,
  }));
}

/** Wide round results: "You scored 20 this round · 50 in total". */
export function scoreLine(
  mine: { total: number; missed: boolean } | undefined,
  total: number,
): string {
  const round = mine?.missed
    ? "You missed this round"
    : `You scored ${mine?.total ?? 0} this round`;
  return `${round} · ${total} in total`;
}
