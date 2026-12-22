import { describe, expect, it } from "vitest";
import {
  initialWelcome,
  pendingEmail,
  PENDING_MINUTES,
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

describe("pending email (the code step survives a reload)", () => {
  const saved = JSON.stringify({ email: "sam@example.com", sentAt: 1_000 });
  it("comes back within 10 minutes", () => {
    expect(PENDING_MINUTES).toBe(10);
    expect(pendingEmail(saved, 1_000 + 9 * 60_000)).toEqual({
      step: "code",
      email: "sam@example.com",
      sentAt: 1_000,
    });
  });
  it("is dropped after 10 minutes, or when unreadable", () => {
    expect(pendingEmail(saved, 1_000 + 10 * 60_000 + 1)).toBeNull();
    expect(pendingEmail(null, 0)).toBeNull();
    expect(pendingEmail("not json", 0)).toBeNull();
    expect(pendingEmail(JSON.stringify({ email: 3, sentAt: 1 }), 2)).toBeNull();
  });
  it("restore puts the code step back", () => {
    const pending = { step: "code" as const, email: "sam@example.com", sentAt: 5 };
    expect(welcomeStep(initialWelcome, { type: "restore", pending })).toEqual(pending);
  });
});
