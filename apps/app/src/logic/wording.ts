import type { Category, ScoredAnswer } from "@letter-rush/game-core";
import type { StatusKind } from "../theme/tokens";

/** Wording rules: docs/DESIGN.md "Wording". */

export const CATEGORY_LABEL: Record<Category, string> = {
  name: "Name",
  country: "Country",
  flower: "Flower",
  fruit: "Fruit",
  animal: "Animal",
};

const NOT_A: Record<Category, string> = {
  name: "not a name",
  country: "not a country",
  flower: "not a flower",
  fruit: "not a fruit",
  animal: "not an animal",
};

/** "Lina", "Lina and Sam", "Lina, Sam and Omar". */
export function joinAnd(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export type AnswerNote = { status: StatusKind; pill: string; note?: string };

/** The status pill and the short note shown under an answer in round results. */
export function answerNote(
  answer: ScoredAnswer,
  category: Category,
  letter: string,
  nameOf: (seatId: string) => string,
): AnswerNote {
  const { check } = answer;
  if (check.status === "blank") return { status: "blank", pill: "Blank" };
  if (check.status === "valid") {
    if (answer.duplicate) {
      // docs/DESIGN.md: "Omar too", "Lina, Priya too".
      return {
        status: "duplicate",
        pill: "Duplicate",
        note: `${answer.sharedWith.map(nameOf).join(", ")} too`,
      };
    }
    return check.corrected
      ? { status: "scored", pill: "+10", note: `read as ${check.entry}` }
      : { status: "scored", pill: "+10" };
  }
  const { reason } = check;
  const note =
    reason.code === "wrong-letter"
      ? `doesn't start with ${letter.toUpperCase()}`
      : reason.code === "ambiguous"
        ? `too close to ${joinAnd(reason.candidates)}`
        : reason.code === "not-name-like"
          ? "doesn't look like a name"
          : NOT_A[category];
  return { status: "invalid", pill: "Invalid", note };
}
