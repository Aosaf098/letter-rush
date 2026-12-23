import { afterEach, describe, expect, it } from "vitest";
import { pause, request, startTestServer } from "./test-clients";

describe("rate limit per connection", () => {
  let server: Awaited<ReturnType<typeof startTestServer>> | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
  });

  it("a fast typist (10 answer updates a second for 3 s) is never limited", async () => {
    server = await startTestServer();
    const c = await server.client();
    const acks = [];
    for (let i = 0; i < 30; i++) {
      acks.push(request(c, "round:answers", { round: 1, answers: { name: `A${i}` } }));
      await pause(100);
    }
    const errors = (await Promise.all(acks)).map((ack) => ack.error);
    expect(errors).not.toContain("rate-limited");
  });

  it("a burst past 20 events gets rate-limited acks", async () => {
    server = await startTestServer();
    const c = await server.client();
    const acks = await Promise.all(Array.from({ length: 60 }, () => request(c, "room:leave", {})));
    const limited = acks.filter((ack) => ack.error === "rate-limited").length;
    expect(acks.slice(0, 20).every((ack) => ack.error !== "rate-limited")).toBe(true);
    expect(limited).toBeGreaterThanOrEqual(35);
  });

  it("limits each connection on its own", async () => {
    server = await startTestServer();
    const flooder = await server.client();
    const other = await server.client();
    await Promise.all(Array.from({ length: 40 }, () => request(flooder, "room:leave", {})));
    expect((await request(other, "room:leave", {})).error).not.toBe("rate-limited");
  });

  it("disconnects a connection that keeps flooding past the limit", async () => {
    server = await startTestServer({
      rateLimit: { capacity: 2, perSecond: 1, disconnectAfterMs: 200 },
    });
    const c = await server.client();
    const gone = new Promise<void>((resolve) => c.once("disconnect", () => resolve()));
    const flood = setInterval(() => c.emit("room:leave", {}, () => {}), 10);
    await Promise.race([
      gone,
      pause(2000).then(() => Promise.reject(new Error("still connected"))),
    ]);
    clearInterval(flood);
  });
});
