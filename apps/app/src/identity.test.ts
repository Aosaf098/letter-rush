import { describe, expect, it } from "vitest";
import { serverUrlFrom } from "./config";
import { createIdentity, devPlayerFromUrl, memoryStore } from "./identity";

let counter = 0;
const newId = () => `id-${++counter}-abcdefgh`;

describe("identity", () => {
  it("creates a player ID once and keeps it", async () => {
    const store = memoryStore();
    const first = await createIdentity(store, { newId }).playerId();
    const again = await createIdentity(store, { newId }).playerId();
    expect(first).toMatch(/^id-\d+-abcdefgh$/);
    expect(again).toBe(first);
  });

  it("gives each dev player its own ID, nickname and session", async () => {
    const store = memoryStore();
    const one = createIdentity(store, { newId });
    const two = createIdentity(store, { newId, devPlayer: "2" });
    expect(await one.playerId()).not.toBe(await two.playerId());
    await one.setNickname("Sam");
    await two.setSession({ code: "K7M2Q" });
    expect(await two.nickname()).toBeNull();
    expect(await one.session()).toBeNull();
    expect(await two.session()).toEqual({ code: "K7M2Q" });
  });

  it("stores the nickname and session, and clears the session", async () => {
    const id = createIdentity(memoryStore(), { newId });
    await id.setNickname("Lina");
    await id.setSession({ code: "ABCDE" });
    expect(await id.nickname()).toBe("Lina");
    expect(await id.session()).toEqual({ code: "ABCDE" });
    await id.setSession(null);
    expect(await id.session()).toBeNull();
  });

  it("ignores a stored session that isn't valid JSON", async () => {
    const store = memoryStore();
    await store.set("lr:session", "{oops");
    expect(await createIdentity(store, { newId }).session()).toBeNull();
  });
});

describe("devPlayerFromUrl", () => {
  it("reads ?player=N on the web in development", () => {
    expect(devPlayerFromUrl("?player=3", { dev: true, web: true })).toBe("3");
    expect(devPlayerFromUrl("?code=K7M2Q&player=8", { dev: true, web: true })).toBe("8");
  });

  it.each([
    ["production", "?player=2", { dev: false, web: true }],
    ["the phone app", "?player=2", { dev: true, web: false }],
    ["no parameter", "", { dev: true, web: true }],
    ["player 0", "?player=0", { dev: true, web: true }],
    ["player 9", "?player=9", { dev: true, web: true }],
    ["not a number", "?player=x", { dev: true, web: true }],
  ])("ignores it in %s", (_label, search, env) => {
    expect(devPlayerFromUrl(search, env)).toBeUndefined();
  });
});

describe("serverUrlFrom", () => {
  it("returns the address without a trailing slash", () => {
    expect(serverUrlFrom("http://192.168.1.20:3000/")).toBe("http://192.168.1.20:3000");
  });

  it("explains what to set when it is missing", () => {
    expect(() => serverUrlFrom(undefined)).toThrow(/EXPO_PUBLIC_SERVER_URL/);
    expect(() => serverUrlFrom(" ")).toThrow(/EXPO_PUBLIC_SERVER_URL/);
  });
});
