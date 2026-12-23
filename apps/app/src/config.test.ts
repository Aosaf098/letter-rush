import { describe, expect, it } from "vitest";
import { emailSignInFrom, siteUrlFrom } from "./config";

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

describe("siteUrlFrom", () => {
  it("prefers the page's own address on the web", () => {
    expect(siteUrlFrom("https://letter-rush-app.vercel.app", "https://other.example")).toBe(
      "https://letter-rush-app.vercel.app",
    );
  });

  it("uses EXPO_PUBLIC_SITE_URL in the phone app, without a trailing slash", () => {
    expect(siteUrlFrom(null, " https://letter-rush-app.vercel.app/ ")).toBe(
      "https://letter-rush-app.vercel.app",
    );
  });

  it("is null when neither is known", () => {
    expect(siteUrlFrom(null, undefined)).toBeNull();
    expect(siteUrlFrom(null, "")).toBeNull();
  });
});
