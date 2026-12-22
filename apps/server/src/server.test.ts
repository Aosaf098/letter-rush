import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createServer } from "./server";

describe("createServer", () => {
  let close: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await close?.();
    close = undefined;
  });

  async function start(): Promise<string> {
    const { httpServer, io } = createServer({
      port: 0,
      allowedOrigins: ["http://localhost:8081"],
      supabase: null,
    });
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    close = () => new Promise<void>((resolve) => io.close(() => resolve()));
    const { port } = httpServer.address() as AddressInfo;
    return `http://localhost:${port}`;
  }

  it("answers GET /health with 200 { ok: true } as JSON", async () => {
    const base = await start();
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual({ ok: true });
  });

  it("returns 404 for unknown paths", async () => {
    const base = await start();
    const res = await fetch(`${base}/nope`);
    expect(res.status).toBe(404);
  });
});
