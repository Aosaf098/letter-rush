import { describe, expect, it } from "vitest";
import { loadConfig } from "./config";

describe("loadConfig", () => {
  it("uses defaults when nothing is set", () => {
    expect(loadConfig({})).toEqual({ port: 3000, allowedOrigins: ["http://localhost:8081"] });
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
});
