import { io as connect } from "socket.io-client";
import { afterEach, describe, expect, it } from "vitest";
import { startTestServer } from "./test-clients";

/** Connects with the given Origin header (none for the phone app); resolves true when accepted. */
function connects(url: string, origin?: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(url, {
      transports: ["websocket"],
      forceNew: true,
      reconnection: false,
      extraHeaders: origin ? { origin } : {},
    });
    socket.once("connect", () => {
      socket.disconnect();
      resolve(true);
    });
    socket.once("connect_error", () => resolve(false));
  });
}

describe("game socket origin check", () => {
  let server: Awaited<ReturnType<typeof startTestServer>> | undefined;
  afterEach(async () => {
    await server?.close();
    server = undefined;
  });

  it("accepts the allowed website", async () => {
    server = await startTestServer();
    expect(await connects(server.url, "http://localhost:8081")).toBe(true);
  });

  it("refuses any other website, even over a plain WebSocket", async () => {
    server = await startTestServer();
    expect(await connects(server.url, "https://evil.example")).toBe(false);
  });

  it("accepts the phone app, which sends no Origin", async () => {
    server = await startTestServer();
    expect(await connects(server.url)).toBe(true);
  });
});
