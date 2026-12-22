/** The Welcome screen's steps (docs/DESIGN.md Screens 1). Pure, so it can be tested. */

export type WelcomeState =
  | { step: "choose" }
  | { step: "email"; email: string }
  | { step: "code"; email: string; sentAt: number };

export type WelcomeAction =
  | { type: "useEmail" }
  | { type: "back" }
  | { type: "sent"; email: string; at: number }
  | { type: "differentEmail" };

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
