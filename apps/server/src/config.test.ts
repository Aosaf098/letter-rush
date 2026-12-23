import { describe, expect, it } from "vitest";
import { loadConfig, startupReport } from "./config";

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

describe("ALLOWED_ORIGINS *", () => {
  it("refuses to start when ALLOWED_ORIGINS is *", () => {
    expect(() => loadConfig({ ALLOWED_ORIGINS: "*" })).toThrow(
      "ALLOWED_ORIGINS can't be *: list your site addresses",
    );
  });

  it("refuses * inside a list too", () => {
    expect(() => loadConfig({ ALLOWED_ORIGINS: "https://a.com, *" })).toThrow(
      "ALLOWED_ORIGINS can't be *",
    );
  });
});

describe("startupReport", () => {
  const report = (env: Record<string, string | undefined>) => startupReport(loadConfig(env), env);
  const keys = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SECRET_KEY: "sb_secret_x" };

  it("lists the allowed origins", () => {
    const { info } = report({
      ALLOWED_ORIGINS: "https://a.vercel.app, http://localhost:8081",
      ...keys,
    });
    expect(info).toContain("Allowed origins: https://a.vercel.app, http://localhost:8081");
  });

  it("says when the allowed origins fell back to the default", () => {
    for (const ALLOWED_ORIGINS of [undefined, "", " , "]) {
      expect(report({ ALLOWED_ORIGINS, ...keys }).info).toContain(
        "Allowed origins: http://localhost:8081 (default, ALLOWED_ORIGINS not set)",
      );
    }
  });

  it("warns when accounts are off because both Supabase settings are missing", () => {
    const { warnings } = report({});
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/^WARNING: accounts are off/);
    expect(warnings[0]).toContain("SUPABASE_URL and SUPABASE_SECRET_KEY are not set");
  });

  it("names the one missing Supabase setting", () => {
    expect(report({ SUPABASE_URL: keys.SUPABASE_URL }).warnings[0]).toContain(
      "SUPABASE_SECRET_KEY is not set",
    );
    expect(report({ SUPABASE_SECRET_KEY: keys.SUPABASE_SECRET_KEY }).warnings[0]).toContain(
      "SUPABASE_URL is not set",
    );
  });

  it("reports accounts on with no warnings when both are set", () => {
    const { info, warnings } = report(keys);
    expect(info).toContain("Accounts: on");
    expect(warnings).toEqual([]);
  });
});
