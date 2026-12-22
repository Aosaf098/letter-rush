/** The Welcome screen's steps (docs/DESIGN.md Screens 1). Pure, so it can be tested. */

export type WelcomeState =
  | { step: "choose" }
  | { step: "email"; email: string }
  | { step: "code"; email: string; sentAt: number };

export type WelcomeAction =
  | { type: "useEmail" }
  | { type: "back" }
  | { type: "sent"; email: string; at: number }
  | { type: "differentEmail" }
  | { type: "restore"; pending: Extract<WelcomeState, { step: "code" }> };

export const initialWelcome: WelcomeState = { step: "choose" };

export function welcomeStep(state: WelcomeState, action: WelcomeAction): WelcomeState {
  switch (action.type) {
    case "useEmail":
      return { step: "email", email: "" };
    case "back":
      return initialWelcome;
    case "sent":
      return { step: "code", email: action.email, sentAt: action.at };
    case "differentEmail":
      return { step: "email", email: state.step === "choose" ? "" : state.email };
    case "restore":
      return action.pending;
  }
}

/** Seconds between sign-in emails. */
export const RESEND_SECONDS = 60;

/** Whole seconds left before another email can be sent. */
export function resendWait(sentAt: number, now: number): number {
  return Math.max(0, Math.ceil((sentAt + RESEND_SECONDS * 1000 - now) / 1000));
}

export function resendLabel(secondsLeft: number): string {
  return secondsLeft > 0 ? `Send another email in ${secondsLeft} s` : "Send another email";
}

/** How long a sent email's code step is remembered on the device. */
export const PENDING_MINUTES = 10;

/**
 * The code step saved before the player left for their mail app, if it is under
 * 10 minutes old. `raw` is the stored JSON `{ email, sentAt }`.
 */
export function pendingEmail(
  raw: string | null,
  now: number,
): Extract<WelcomeState, { step: "code" }> | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { email?: unknown; sentAt?: unknown };
    if (typeof value.email !== "string" || typeof value.sentAt !== "number") return null;
    if (now - value.sentAt > PENDING_MINUTES * 60_000) return null;
    return { step: "code", email: value.email, sentAt: value.sentAt };
  } catch {
    return null;
  }
}
