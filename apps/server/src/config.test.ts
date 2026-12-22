import { describe, expect, it } from "vitest";
import { loadConfig } from "./config";

describe("loadConfig", () => {
  it("uses defaults when nothing is set", () => {
    expect(loadConfig({})).toEqual({
      port: 3000,
      allowedOrigins: ["http://localhost:8081"],
      supabase: null,
    });
  });

  it("reads PORT", () => {
    expect(loadConfig({ PORT: "4000" }).port).toBe(4000);
  });

  it("splits and trims ALLOWED_ORIGINS", () => {
    expect(loadConfig({ ALLOWED_ORIGINS: "https://a.com, https://b.com" }).allowedOrigins).toEqual([
      "https://a.com",
      "https://b.com",
    ]);
  });

  it("falls back to the default origin when ALLOWED_ORIGINS is empty", () => {
    expect(loadConfig({ ALLOWED_ORIGINS: "" }).allowedOrigins).toEqual(["http://localhost:8081"]);
  });

  it.each(["abc", "-1", "70000"])("rejects PORT=%s", (port) => {
    expect(() => loadConfig({ PORT: port })).toThrow(/PORT/);
  });

  it("reads the Supabase URL and secret key, trimming a trailing slash", () => {
    expect(
      loadConfig({
        SUPABASE_URL: " https://x.supabase.co/ ",
        SUPABASE_SECRET_KEY: " sb_secret_abc ",
      }).supabase,
    ).toEqual({ url: "https://x.supabase.co", secretKey: "sb_secret_abc" });
  });

  it.each([
    { SUPABASE_URL: "https://x.supabase.co" },
    { SUPABASE_SECRET_KEY: "sb_secret_abc" },
    { SUPABASE_URL: " ", SUPABASE_SECRET_KEY: "sb_secret_abc" },
    { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SECRET_KEY: "" },
  ])("turns accounts off when a Supabase setting is missing (%o)", (env) => {
    expect(loadConfig(env).supabase).toBeNull();
  });
});
