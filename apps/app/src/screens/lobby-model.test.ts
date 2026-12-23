import type { PublicPlayer } from "@letter-rush/protocol";
import { describe, expect, it } from "vitest";
import type { GameSettings } from "@letter-rush/game-core";
import {
  headerLine,
  shareMessage,
  unsavedNote,
  mergePendingSettings,
  pendingAfterFailure,
  seatSlots,
  settingsNote,
  settleSettings,
  shownSettings,
  startState,
  TIMER_OPTIONS,
  toggleCategory,
} from "./lobby-model";

const player = (n: number, extra: Partial<PublicPlayer> = {}): PublicPlayer => ({
  seatId: `s${n}`,
  nickname: ["Sam", "Lina", "Omar", "Priya", "Jonas"][n - 1] ?? `P${n}`,
  connected: true,
  isHost: n === 1,
  ...extra,
});

describe("lobby model", () => {
  it("shows 8 seats: players first, then open seats", () => {
    const slots = seatSlots([player(1), player(2)]);
    expect(slots).toHaveLength(8);
    expect(slots.slice(0, 2).map((s) => s?.nickname)).toEqual(["Sam", "Lina"]);
    expect(slots.slice(2).every((s) => s === null)).toBe(true);
  });

  it("header: count and host", () => {
    expect(headerLine([1, 2, 3, 4, 5].map((n) => player(n)))).toBe("5 of 8 · Sam is host");
  });

  it("categories: toggle, never more than 4, kept in the standard order", () => {
    expect(toggleCategory(["name", "country", "flower", "fruit"], "fruit")).toEqual([
      "name",
      "country",
      "flower",
    ]);
    expect(toggleCategory(["name", "country", "flower", "fruit"], "animal")).toEqual([
      "name",
      "country",
      "flower",
      "fruit",
    ]);
    expect(toggleCategory(["animal", "name", "fruit"], "country")).toEqual([
      "name",
      "country",
      "fruit",
      "animal",
    ]);
  });

  it("start: host only, 4 categories, 4 connected players", () => {
    const four = [1, 2, 3, 4].map((n) => player(n));
    const cats = ["name", "country", "fruit", "animal"] as const;
    expect(startState({ you: "s2", players: four, categories: cats })).toEqual({
      enabled: false,
      reason: "Waiting for Sam to start the game.",
    });
    expect(startState({ you: "s1", players: four, categories: ["name", "fruit"] })).toEqual({
      enabled: false,
      reason: "Pick 4 categories.",
    });
    expect(startState({ you: "s1", players: four.slice(0, 2), categories: cats })).toEqual({
      enabled: false,
      reason: "Waiting for 2 more players.",
    });
    expect(
      startState({
        you: "s1",
        players: [...four.slice(0, 3), player(4, { connected: false })],
        categories: cats,
      }),
    ).toEqual({
      enabled: false,
      reason: "Waiting for 1 more player.",
    });
    expect(startState({ you: "s1", players: four, categories: cats })).toEqual({ enabled: true });
  });

  it("timer labels", () => {
    expect(TIMER_OPTIONS.map((o) => o.label)).toEqual(["45 s", "1 min", "1 min 30 s"]);
  });
});

describe("lobby setting taps that arrive before the server answers", () => {
  const server: GameSettings = {
    rounds: 10,
    timerSeconds: 60,
    mode: "lenient",
    categories: ["name", "country", "flower", "fruit"],
  };

  it("a second tap builds on the first instead of undoing it", () => {
    const first = mergePendingSettings(server, null, { rounds: 15 });
    const second = mergePendingSettings(server, first, { mode: "strict" });
    expect(second).toEqual({ ...server, rounds: 15, mode: "strict" });
  });

  it("the screen shows the pending settings while they are on their way", () => {
    const pending = { ...server, rounds: 15 };
    expect(shownSettings(server, pending)).toBe(pending);
    expect(shownSettings(server, null)).toBe(server);
  });

  it("pending settings stay until the server's settings match them", () => {
    const pending = { ...server, rounds: 15, mode: "strict" as const };
    expect(settleSettings({ ...server, rounds: 15 }, pending)).toBe(pending);
    expect(settleSettings({ ...pending, categories: [...pending.categories] }, pending)).toBeNull();
    expect(settleSettings(server, null)).toBeNull();
  });

  it("category order differences still count as different", () => {
    const pending = {
      ...server,
      categories: ["name", "country", "fruit", "animal"] as GameSettings["categories"],
    };
    expect(settleSettings(server, pending)).toBe(pending);
  });
});

describe("settings note", () => {
  it("guests are told by name who can change the settings", () => {
    expect(settingsNote(false, "Sam")).toBe("Only Sam can change these.");
    expect(settingsNote(true, "Sam")).toBe("Only the host can change these.");
  });
});

describe("a rejected settings change", () => {
  const a = { rounds: 10, timerSeconds: 60, mode: "strict", categories: [] } as GameSettings;
  const b = { ...a, mode: "lenient" } as GameSettings;
  it("snaps back to the server's settings when it was the latest change", () => {
    expect(pendingAfterFailure(a, a)).toBeNull();
  });
  it("a late failure of an older change keeps the newer pending one", () => {
    expect(pendingAfterFailure(b, a)).toBe(b);
  });
});

describe("unsavedNote", () => {
  it("tells a player whose sign-in couldn't be checked that the game won't be saved", () => {
    expect(unsavedNote(true)).toBe(
      "Can't check your sign-in right now, so this game won't be saved.",
    );
    expect(unsavedNote(undefined)).toBeNull();
  });
});

describe("shareMessage", () => {
  it("adds a link that opens Home with the code filled in", () => {
    expect(shareMessage("K7M2Q", "https://letter-rush-app.vercel.app")).toBe(
      "Join my Letter Rush game. Room code: K7M2Q\nhttps://letter-rush-app.vercel.app/?code=K7M2Q",
    );
  });

  it("trims a trailing slash from the site address", () => {
    expect(shareMessage("K7M2Q", "https://letter-rush-app.vercel.app/")).toBe(
      "Join my Letter Rush game. Room code: K7M2Q\nhttps://letter-rush-app.vercel.app/?code=K7M2Q",
    );
  });

  it("is the code alone when there is no site address", () => {
    expect(shareMessage("K7M2Q", null)).toBe("Join my Letter Rush game. Room code: K7M2Q");
  });
});
