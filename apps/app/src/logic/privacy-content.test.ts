import { describe, expect, it } from "vitest";
import { PRIVACY, PRIVACY_CONTACT, PRIVACY_UPDATED } from "./privacy-content";

const text = PRIVACY.flatMap((s) => [s.title, ...s.lines]).join("\n");

describe("privacy policy", () => {
  it("names the contact address and the date", () => {
    expect(PRIVACY_CONTACT).toBe("aosafibad10@gmail.com");
    expect(text).toContain(PRIVACY_CONTACT);
    expect(PRIVACY_UPDATED).toBe("23 December 2026");
  });

  it("says what is stored, who processes it, and how to delete it", () => {
    for (const word of [
      "guest",
      "Google",
      "Supabase",
      "Render",
      "Vercel",
      "Delete account and history",
    ]) {
      expect(text).toContain(word);
    }
  });

  it("keeps the house style: no exclamation marks", () => {
    expect(text).not.toContain("!");
  });
});
