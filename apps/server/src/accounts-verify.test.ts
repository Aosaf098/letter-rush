import { describe, expect, it, vi } from "vitest";
import { SupabaseAccountVerifier, tokenExpired, tokenShapeOk } from "./accounts";

/** A JWT-shaped token with the given payload (signature is not checked here). */
const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const HEADER = b64({ alg: "ES256", typ: "JWT" });
const jwt = (payload: object) => [HEADER, b64(payload), "sig"].join(".");
const NOW = 1_800_000_000_000;
const live = jwt({ sub: "u1", exp: NOW / 1000 + 3600, role: "authenticated" });
const expired = jwt({ sub: "u1", exp: NOW / 1000 - 60, role: "authenticated" });

function verifier(getClaims: (token: string) => Promise<unknown>) {
  return new SupabaseAccountVerifier({ auth: { getClaims } } as never, () => NOW);
}

describe("tokenExpired", () => {
  it("reads exp without trusting the token", () => {
    expect(tokenExpired(live, NOW)).toBe(false);
    expect(tokenExpired(expired, NOW)).toBe(true);
    expect(tokenExpired("not.a.jwt", NOW)).toBe(false);
    expect(tokenExpired("junk", NOW)).toBe(false);
  });
});

describe("tokenShapeOk", () => {
  it("accepts a well-formed token", () => {
    expect(tokenShapeOk(live)).toBe(true);
  });

  it.each([
    ["no dots", "abc"],
    ["two parts", "a.b"],
    ["parts that aren't JSON", "a.b.c"],
    ["four parts", `${live}.x`],
    ["characters outside base64url", `${HEADER}.${b64({ sub: "u", exp: 1 })}.s+g`],
    ["an empty signature", `${HEADER}.${b64({ sub: "u", exp: 1 })}.`],
    ["a header without alg", ["e30", b64({ sub: "u", exp: 1 }), "sig"].join(".")],
    ["a payload without sub", jwt({ exp: 1 })],
    ["a payload with a string exp", jwt({ sub: "u", exp: "1" })],
    ["a payload that is an array", [HEADER, b64([1]), "sig"].join(".")],
    ["over 4096 characters", jwt({ sub: "u", exp: 1, pad: "x".repeat(5000) })],
  ])("rejects %s", (_name, token) => {
    expect(tokenShapeOk(token)).toBe(false);
  });
});

describe("SupabaseAccountVerifier", () => {
  it.each(["abc", "a.b", "a.b.c", jwt({ exp: 1 }), "x".repeat(5000)])(
    "a junk token (%#) is refused without asking Supabase",
    async (token) => {
      const getClaims = vi.fn();
      expect(await verifier(getClaims).verify(token)).toBe("invalid");
      expect(getClaims).not.toHaveBeenCalled();
    },
  );

  it("a good token gives the account", async () => {
    const v = verifier(async () => ({
      data: { claims: { sub: "u1", role: "authenticated" } },
      error: null,
    }));
    expect(await v.verify(live)).toEqual({ userId: "u1" });
  });

  it("an expired token can't be checked: play unsaved, without asking Supabase", async () => {
    const getClaims = vi.fn();
    expect(await verifier(getClaims).verify(expired)).toBe("unsaved");
    expect(getClaims).not.toHaveBeenCalled();
  });

  it.each([
    { name: "AuthRetryableFetchError", status: 0 },
    { name: "AuthApiError", status: 503 },
    { name: "AuthUnknownError", status: undefined },
  ])("Supabase unreachable (%o): play unsaved", async (error) => {
    expect(await verifier(async () => ({ data: null, error })).verify(live)).toBe("unsaved");
  });

  it("a thrown error (timeout) also means unsaved", async () => {
    const v = verifier(async () => {
      throw new Error("aborted");
    });
    expect(await v.verify(live)).toBe("unsaved");
  });

  it("a bad token is refused", async () => {
    const bad = verifier(async () => ({
      data: null,
      error: { name: "AuthInvalidJwtError", status: 400, message: "Invalid JWT signature" },
    }));
    expect(await bad.verify(live)).toBe("invalid");
    const anon = verifier(async () => ({
      data: { claims: { sub: "x", role: "anon" } },
      error: null,
    }));
    expect(await anon.verify(live)).toBe("invalid");
  });
});
