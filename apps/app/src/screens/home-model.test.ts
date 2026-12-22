import { describe, expect, it } from "vitest";
import {
  cleanCode,
  codeFromSearch,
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
