import { describe, expect, it } from "vitest";
import { backToGame } from "./side-screen";

describe("Rules and Settings opened from the lobby", () => {
  it("go back to the room when the game starts", () => {
    expect(backToGame("lobby", "playing")).toBe(true);
  });
  it("stay open while the lobby is still waiting", () => {
    expect(backToGame("lobby", "lobby")).toBe(false);
  });
  it("stay open when opened from Home (no room) or outside the lobby", () => {
    expect(backToGame(null, null)).toBe(false);
    expect(backToGame(null, "playing")).toBe(false);
    expect(backToGame("finished", "lobby")).toBe(false);
  });
  it("stay open if the player lost the room (the room screen sends them home)", () => {
    expect(backToGame("lobby", null)).toBe(false);
  });
});
