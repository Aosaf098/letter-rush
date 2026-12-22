import { describe, expect, it } from "vitest";
import {
  initialWelcome,
  RESEND_SECONDS,
  resendLabel,
  resendWait,
  welcomeStep,
} from "./welcome-model";

describe("welcomeStep", () => {
  it("choose → email → code, keeping the address", () => {
    let s = welcomeStep(initialWelcome, { type: "useEmail" });
    expect(s).toEqual({ step: "email", email: "" });
    s = welcomeStep(s, { type: "sent", email: "sam@example.com", at: 5_000 });
    expect(s).toEqual({ step: "code", email: "sam@example.com", sentAt: 5_000 });
  });

  it("Use a different email goes back with the address kept", () => {
    const s = welcomeStep(
      { step: "code", email: "sam@example.com", sentAt: 1 },
      { type: "differentEmail" },
    );
    expect(s).toEqual({ step: "email", email: "sam@example.com" });
  });

  it("Back returns to the three buttons", () => {
    expect(welcomeStep({ step: "email", email: "x" }, { type: "back" })).toEqual(initialWelcome);
  });

  it("sending again restarts the wait", () => {
    const s = welcomeStep(
      { step: "code", email: "sam@example.com", sentAt: 1 },
      { type: "sent", email: "sam@example.com", at: 90_000 },
    );
    expect(s).toEqual({ step: "code", email: "sam@example.com", sentAt: 90_000 });
  });
});

describe("resend wait", () => {
  it("60 seconds between emails, rounded up", () => {
    expect(RESEND_SECONDS).toBe(60);
    expect(resendWait(0, 0)).toBe(60);
    expect(resendWait(0, 59_200)).toBe(1);
    expect(resendWait(0, 60_000)).toBe(0);
    expect(resendWait(0, 61_000)).toBe(0);
  });

  it("labels", () => {
    expect(resendLabel(42)).toBe("Send another email in 42 s");
    expect(resendLabel(0)).toBe("Send another email");
  });
});
