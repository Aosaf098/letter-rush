import { describe, expect, it, vi } from "vitest";
import { InMemoryRoomDirectory } from "./room-directory";

const fakeRoom = () => ({ dispose: vi.fn() });

/** A random() that yields `values` in order, then repeats the last one. */
const sequence = (values: number[]) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] as number;
};

describe("InMemoryRoomDirectory", () => {
  it("creates 5-character codes from the room code alphabet", async () => {
    const dir = new InMemoryRoomDirectory();
    for (let i = 0; i < 50; i++) {
      const { code } = await dir.create(fakeRoom);
      expect(code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$/);
    }
    expect(dir.size).toBe(50);
  });

  it("creates unique codes even when random repeats", async () => {
    // First code: five zeros → "AAAAA". The second create first draws "AAAAA" again, then something else.
    const dir = new InMemoryRoomDirectory({
      random: sequence([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5]),
    });
    const a = await dir.create(fakeRoom);
    const b = await dir.create(fakeRoom);
    expect(a.code).toBe("AAAAA");
    expect(b.code).not.toBe(a.code);
  });

  it("passes the code to makeRoom and returns the room", async () => {
    const dir = new InMemoryRoomDirectory();
    const made: string[] = [];
    const { code, room } = await dir.create((c) => {
      made.push(c);
      return fakeRoom();
    });
    expect(made).toEqual([code]);
    expect(await dir.get(code)).toBe(room);
  });

  it("puts the prefix in front of the code", async () => {
    const dir = new InMemoryRoomDirectory({ prefix: "EU" });
    const { code, room } = await dir.create(fakeRoom);
    expect(code).toMatch(/^EU[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$/);
    expect(await dir.get(code)).toBe(room);
  });

  it("finds a room by a code typed in lower case with spaces or a dash", async () => {
    const dir = new InMemoryRoomDirectory();
    const { code, room } = await dir.create(fakeRoom);
    const typed = ` ${code.slice(0, 2).toLowerCase()}-${code.slice(2)} `;
    expect(await dir.get(typed)).toBe(room);
  });

  it("returns undefined for unknown or malformed codes", async () => {
    const dir = new InMemoryRoomDirectory();
    expect(await dir.get("ZZZZZ")).toBeUndefined();
    expect(await dir.get("!!")).toBeUndefined();
  });

  it("remove disposes the room once and forgets it", async () => {
    const dir = new InMemoryRoomDirectory();
    const { code, room } = await dir.create(fakeRoom);
    await dir.remove(code);
    await dir.remove(code);
    expect(room.dispose).toHaveBeenCalledTimes(1);
    expect(await dir.get(code)).toBeUndefined();
    expect(dir.size).toBe(0);
  });

  it("whereIs names this server for known codes", async () => {
    const dir = new InMemoryRoomDirectory({ serverId: "eu-1" });
    const { code } = await dir.create(fakeRoom);
    expect(await dir.whereIs(code)).toBe("eu-1");
    expect(await dir.whereIs("ZZZZZ")).toBeUndefined();
    expect(await new InMemoryRoomDirectory().whereIs("ZZZZZ")).toBeUndefined();
  });

  it("defaults the server ID to local", async () => {
    const dir = new InMemoryRoomDirectory();
    const { code } = await dir.create(fakeRoom);
    expect(await dir.whereIs(code)).toBe("local");
  });
});
