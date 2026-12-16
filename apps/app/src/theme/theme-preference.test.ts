import { describe, expect, it } from "vitest";
import { memoryStore } from "../identity";
import {
  loadPreference,
  resolveScheme,
  savePreference,
  THEME_KEY,
  THEME_OPTIONS,
} from "./theme-preference";

describe("theme preference (docs/DESIGN.md Settings)", () => {
  it("offers Light / Dark / Use device setting, in that order", () => {
    expect(THEME_OPTIONS).toEqual([
      { value: "light", label: "Light" },
      { value: "dark", label: "Dark" },
      { value: "device", label: "Use device setting" },
    ]);
  });

  it("Light and Dark win over the device; device follows it (light when unknown)", () => {
    expect(resolveScheme("light", "dark")).toBe("light");
    expect(resolveScheme("dark", "light")).toBe("dark");
    expect(resolveScheme("device", "dark")).toBe("dark");
    expect(resolveScheme("device", "light")).toBe("light");
    expect(resolveScheme("device", null)).toBe("light");
    expect(resolveScheme("device", undefined)).toBe("light");
  });

  it("defaults to the device setting", async () => {
    expect(await loadPreference(memoryStore())).toBe("device");
  });

  it("is remembered on the device", async () => {
    const store = memoryStore();
    await savePreference(store, "dark");
    expect(await store.get(THEME_KEY)).toBe("dark");
    expect(await loadPreference(store)).toBe("dark");
  });

  it("a bad or unreadable stored value falls back to the device setting", async () => {
    const store = memoryStore();
    await store.set(THEME_KEY, "purple");
    expect(await loadPreference(store)).toBe("device");
    const broken = {
      ...memoryStore(),
      get: () => Promise.reject(new Error("storage blocked")),
    };
    expect(await loadPreference(broken)).toBe("device");
  });

  it("a failed save doesn't throw (the choice still applies until the app closes)", async () => {
    const broken = {
      ...memoryStore(),
      set: () => Promise.reject(new Error("storage full")),
    };
    await expect(savePreference(broken, "light")).resolves.toBeUndefined();
  });
});
