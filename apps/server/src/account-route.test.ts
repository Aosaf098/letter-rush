import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ServerDeps } from "./deps";
import { fakeVerifier } from "./room/test-helpers";
import { createServer } from "./server";

const ORIGIN = "http://localhost:8081";

describe("DELETE /account", () => {
  let close: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await close?.();
    vi.restoreAllMocks();
  });

  async function start(deps: Partial<ServerDeps>) {
    const server = createServer({ port: 0, allowedOrigins: [ORIGIN], supabase: null }, deps);
    await new Promise<void>((resolve) => server.httpServer.listen(0, resolve));
    close = () => new Promise<void>((resolve) => server.io.close(() => resolve()));
    const { port } = server.httpServer.address() as AddressInfo;
    return `http://localhost:${port}`;
  }

  function admin() {
    const calls: string[] = [];
    return {
      calls,
      accountAdmin: {
        deleteHistory: async (id: string) => void calls.push(`history ${id}`),
        deleteUser: async (id: string) => void calls.push(`user ${id}`),
      },
    };
  }

  const verifier = fakeVerifier({ "tok-a": "u-a" });

  it("deletes the player's history, then their account", async () => {
    const { calls, accountAdmin } = admin();
    const url = await start({ verifier, accountAdmin });
    const res = await fetch(`${url}/account`, {
      method: "DELETE",
      headers: { authorization: "Bearer tok-a", origin: ORIGIN },
    });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe(ORIGIN);
    expect(calls).toEqual(["history u-a", "user u-a"]);
  });

  it.each([{}, { authorization: "Bearer nope" }, { authorization: "tok-a" }])(
    "refuses a missing or bad token (%o)",
    async (headers) => {
      const { calls, accountAdmin } = admin();
      const url = await start({ verifier, accountAdmin });
      const res = await fetch(`${url}/account`, { method: "DELETE", headers });
      expect(res.status).toBe(401);
      expect(calls).toEqual([]);
    },
  );

  it("answers 503 when the sign-in can't be checked", async () => {
    const { calls, accountAdmin } = admin();
    const url = await start({ verifier: fakeVerifier({ "tok-down": null }), accountAdmin });
    const res = await fetch(`${url}/account`, {
      method: "DELETE",
      headers: { authorization: "Bearer tok-down" },
    });
    expect(res.status).toBe(503);
    expect(calls).toEqual([]);
  });

  it("answers 503 when accounts are off", async () => {
    const url = await start({});
    const res = await fetch(`${url}/account`, {
      method: "DELETE",
      headers: { authorization: "Bearer tok-a" },
    });
    expect(res.status).toBe(503);
  });

  it("answers 500 when deleting fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const url = await start({
      verifier,
      accountAdmin: {
        deleteHistory: async () => {
          throw new Error("db down");
        },
        deleteUser: async () => {},
      },
    });
    const res = await fetch(`${url}/account`, {
      method: "DELETE",
      headers: { authorization: "Bearer tok-a" },
    });
    expect(res.status).toBe(500);
  });

  it("answers the browser's preflight for allowed sites only", async () => {
    const url = await start({ verifier, accountAdmin: admin().accountAdmin });
    const allowed = await fetch(`${url}/account`, {
      method: "OPTIONS",
      headers: { origin: ORIGIN, "access-control-request-method": "DELETE" },
    });
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get("access-control-allow-origin")).toBe(ORIGIN);
    expect(allowed.headers.get("access-control-allow-methods")).toContain("DELETE");
    expect(allowed.headers.get("access-control-allow-headers")?.toLowerCase()).toContain(
      "authorization",
    );
    const other = await fetch(`${url}/account`, {
      method: "OPTIONS",
      headers: { origin: "https://evil.example", "access-control-request-method": "DELETE" },
    });
    expect(other.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("leaves /health as it was", async () => {
    const url = await start({});
    const res = await fetch(`${url}/health`);
    expect(await res.json()).toEqual({ ok: true });
  });
});
