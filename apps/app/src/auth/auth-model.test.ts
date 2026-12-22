import { describe, expect, it } from "vitest";
import { supabaseConfigFrom } from "../config";
import {
  authErrorText,
  authStatus,
  authStorageKey,
  callbackErrorText,
  callbackParams,
  codeProblem,
  deleteErrorText,
  displayName,
  emailProblem,
  errorMarksField,
  prefillNickname,
} from "./auth-model";

describe("supabaseConfigFrom", () => {
  it("reads the URL (no trailing slash) and the publishable key", () => {
    expect(supabaseConfigFrom(" https://x.supabase.co/ ", " sb_publishable_abc ")).toEqual({
      url: "https://x.supabase.co",
      key: "sb_publishable_abc",
    });
  });

  it.each([
    [undefined, "sb_publishable_abc"],
    ["https://x.supabase.co", undefined],
    ["", ""],
  ])("accounts are off when either is missing (%s, %s)", (url, key) => {
    expect(supabaseConfigFrom(url, key)).toBeNull();
  });

  it("refuses a secret key, which must never be in the app", () => {
    expect(() => supabaseConfigFrom("https://x.supabase.co", "sb_secret_abc")).toThrow(
      /secret key/,
    );
  });
});

describe("authStatus", () => {
  it("guest-only when Supabase isn't set up", () => {
    expect(authStatus({ configured: false, hasSession: false, choice: null })).toBe("guest");
  });
  it("signed in whenever there is a session", () => {
    expect(authStatus({ configured: true, hasSession: true, choice: null })).toBe("signedIn");
  });
  it("Welcome when nothing was chosen on this device", () => {
    expect(authStatus({ configured: true, hasSession: false, choice: null })).toBe("welcome");
  });
  it("remembers Play as guest", () => {
    expect(authStatus({ configured: true, hasSession: false, choice: "guest" })).toBe("guest");
  });
});

describe("names", () => {
  it("prefers the Google first name", () => {
    expect(displayName({ email: "s@x.com", user_metadata: { given_name: "Samira" } })).toBe(
      "Samira",
    );
    expect(displayName({ user_metadata: { full_name: "Omar Khan" } })).toBe("Omar");
    expect(displayName({ user_metadata: { name: "Priya Shah" } })).toBe("Priya");
  });
  it("falls back to the part of the email before @", () => {
    expect(displayName({ email: "lina.k@x.com", user_metadata: {} })).toBe("lina.k");
  });
  it("nickname: the device's last one, else the display name cut to 16", () => {
    expect(prefillNickname("Sammy", "Samira")).toBe("Sammy");
    expect(prefillNickname(null, "Bartholomew-Alexander")).toBe("Bartholomew-Alex");
    expect(prefillNickname(null, "Bartholomew-Alexander")).toHaveLength(16);
  });
});

describe("email and code", () => {
  it("checks the email address", () => {
    expect(emailProblem(" sam@example.com ")).toBeNull();
    for (const bad of ["", "sam", "sam@", "@x.com", "sam@x"]) {
      expect(emailProblem(bad)).toBe("Enter an email address like sam@example.com.");
    }
  });
  it("a code is exactly 6 digits, spaces ignored", () => {
    expect(codeProblem("123 456")).toBeNull();
    expect(codeProblem(" 123456 ")).toBeNull();
    for (const bad of ["12345", "1234567", "12345a", ""]) {
      expect(codeProblem(bad)).toBe("Enter the 6-digit code from the email.");
    }
  });
});

describe("error lines", () => {
  it("wrong or expired code", () => {
    expect(authErrorText({ code: "otp_expired", status: 403 })).toBe(
      "That code isn't right or has expired. Check it, or send another email.",
    );
  });
  it("too many tries", () => {
    expect(authErrorText({ code: "over_email_send_rate_limit", status: 429 })).toBe(
      "Too many tries. Wait a minute and try again.",
    );
    expect(authErrorText({ status: 429 })).toBe("Too many tries. Wait a minute and try again.");
  });
  it("bad address", () => {
    expect(authErrorText({ code: "email_address_invalid", status: 400 })).toBe(
      "Enter an email address like sam@example.com.",
    );
  });
  it("offline or unknown", () => {
    const offline = "Can't reach the sign-in service. Check your connection and try again.";
    expect(authErrorText("offline")).toBe(offline);
    expect(authErrorText({ name: "AuthRetryableFetchError", status: 0 })).toBe(offline);
    expect(authErrorText({ status: 500 })).toBe("Something went wrong. Please try again.");
  });
  it("a link opened on another device", () => {
    const elsewhere =
      "This sign-in link only works on the device and browser where you asked for it. Go back there, or type the code instead.";
    expect(callbackErrorText({ code: "pkce_code_verifier_not_found" })).toBe(elsewhere);
    expect(callbackErrorText({ code: "bad_code_verifier" })).toBe(elsewhere);
    expect(callbackErrorText({ code: "flow_state_expired" })).toBe(
      "That sign-in link has expired. Send another email.",
    );
    expect(callbackErrorText("offline")).toBe(
      "Can't reach the sign-in service. Check your connection and try again.",
    );
  });
});

describe("authStorageKey", () => {
  it("one sign-in per dev player tab", () => {
    expect(authStorageKey()).toBe("lr:auth");
    expect(authStorageKey("2")).toBe("lr:p2:auth");
  });
});

describe("callbackParams", () => {
  it("reads the code from a web or Expo Go callback address", () => {
    expect(callbackParams("http://localhost:8081/auth/callback?code=abc123")).toEqual({
      code: "abc123",
    });
    expect(callbackParams("exp://192.168.1.20:8081/--/auth/callback?code=abc123")).toEqual({
      code: "abc123",
    });
  });
  it("reads an error from the query or the hash", () => {
    expect(
      callbackParams(
        "http://localhost:8081/auth/callback?error=access_denied&error_code=otp_expired",
      ),
    ).toEqual({ errorCode: "otp_expired" });
    expect(
      callbackParams("http://localhost:8081/auth/callback#error_code=flow_state_expired"),
    ).toEqual({
      errorCode: "flow_state_expired",
    });
    expect(callbackParams("http://localhost:8081/auth/callback?error=access_denied")).toEqual({
      errorCode: "access_denied",
    });
  });
  it("nothing useful: empty", () => {
    expect(callbackParams("http://localhost:8081/auth/callback")).toEqual({});
    expect(callbackParams("not a url")).toEqual({});
  });
});

describe("deleteErrorText", () => {
  it("explains each failure", () => {
    expect(deleteErrorText(401)).toBe("Your sign-in has expired. Sign in again, then try again.");
    expect(deleteErrorText(503)).toBe("Accounts aren't available right now. Try again later.");
    expect(deleteErrorText(500)).toBe("Something went wrong. Please try again.");
    expect(deleteErrorText("offline")).toBe(
      "Can't reach the game server. Check your connection and try again.",
    );
  });
});

describe("errorMarksField", () => {
  it("only a problem with what was typed turns the field red", () => {
    expect(errorMarksField(emailProblem("sam")!)).toBe(true);
    expect(errorMarksField(codeProblem("12")!)).toBe(true);
    expect(errorMarksField(authErrorText({ code: "otp_expired" }))).toBe(true);
    expect(errorMarksField(authErrorText({ code: "email_address_invalid" }))).toBe(true);
    expect(errorMarksField(authErrorText("offline"))).toBe(false);
    expect(errorMarksField(authErrorText({ status: 429 }))).toBe(false);
    expect(errorMarksField(authErrorText({ status: 500 }))).toBe(false);
  });
});
