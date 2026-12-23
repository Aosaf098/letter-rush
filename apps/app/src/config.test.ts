import { describe, expect, it } from "vitest";
import { emailSignInFrom } from "./config";

describe("emailSignInFrom", () => {
  it("is off unless EXPO_PUBLIC_EMAIL_SIGNIN is on", () => {
    expect(emailSignInFrom(undefined)).toBe(false);
    expect(emailSignInFrom("")).toBe(false);
    expect(emailSignInFrom("off")).toBe(false);
    expect(emailSignInFrom("yes")).toBe(false);
  });

  it("is on for on (any case, trimmed)", () => {
    expect(emailSignInFrom("on")).toBe(true);
    expect(emailSignInFrom(" ON ")).toBe(true);
  });
});
