import { describe, expect, it } from "vitest";
import {
  cleanCode,
  codeFromSearch,
  sharedCode,
  codeProblem,
  homeHeadline,
  nicknameProblem,
} from "./home-model";

describe("home model", () => {
  it("nickname: 1 to 16 visible characters", () => {
    expect(nicknameProblem("Sam")).toBeNull();
    expect(nicknameProblem("  Sam  Lee ")).toBeNull();
    expect(nicknameProblem("x".repeat(16))).toBeNull();
    expect(nicknameProblem("")).toBe("Enter a nickname.");
    expect(nicknameProblem("   ")).toBe("Enter a nickname.");
    expect(nicknameProblem("​‍")).toBe("Enter a nickname.");
    expect(nicknameProblem("x".repeat(17))).toBe("Use 16 characters or fewer.");
  });

  it("room code: cleaned to capitals, 5 to 8 characters from the code alphabet", () => {
    expect(cleanCode(" k7m-2q ")).toBe("K7M2Q");
    expect(codeProblem("K7M2Q")).toBeNull();
    expect(codeProblem("")).toBe("Enter the room code.");
    expect(codeProblem("K7M")).toBe("Room codes have 5 characters, like K7M2Q.");
    expect(codeProblem("O0IL1")).toBe("Room codes have 5 characters, like K7M2Q.");
  });

  it("reads a shared code from the address", () => {
    expect(codeFromSearch("?code=k7m2q")).toBe("K7M2Q");
    expect(codeFromSearch("?player=2")).toBe("");
  });
});

describe("homeHeadline", () => {
  it("greets by the saved nickname, else the account's name", () => {
    expect(homeHeadline("Sam", "Samira")).toBe("Ready for a round, Sam?");
    expect(homeHeadline(null, "Samira")).toBe("Ready for a round, Samira?");
    expect(homeHeadline(null, "")).toBe("Ready for a round?");
  });
});

describe("sharedCode", () => {
  function memory(initial: string | null = null) {
    let value = initial;
    return {
      get: () => value,
      set: (v: string) => void (value = v),
      clear: () => void (value = null),
      peek: () => value,
    };
  }

  it("takes the code from the link and keeps it while Welcome is shown", () => {
    const store = memory();
    expect(sharedCode("?code=k7m2q", store, { keep: true })).toBe("K7M2Q");
    expect(store.peek()).toBe("K7M2Q");
  });

  it("brings the kept code back after Welcome or Google sign-in, then forgets it", () => {
    const store = memory("K7M2Q");
    expect(sharedCode("", store, { keep: false })).toBe("K7M2Q");
    expect(store.peek()).toBeNull();
    expect(sharedCode("", store, { keep: false })).toBe("");
  });

  it("a code in the link wins over a kept one", () => {
    expect(sharedCode("?code=ABCDE", memory("K7M2Q"), { keep: false })).toBe("ABCDE");
  });
});
