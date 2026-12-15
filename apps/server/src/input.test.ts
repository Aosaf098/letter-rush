import { describe, expect, it } from "vitest";
import {
  parseAnswers,
  parseNickname,
  parsePlayerId,
  parseRoomCode,
  parseRound,
  parseSettingsDraft,
} from "./input";

const FOUR = ["name", "country", "flower", "fruit"] as const;

describe("parsePlayerId", () => {
  it("accepts 8 to 64 letters, digits, - and _", () => {
    expect(parsePlayerId("abc-DEF_123")).toBe("abc-DEF_123");
    expect(parsePlayerId("a".repeat(64))).toBe("a".repeat(64));
  });

  it.each([undefined, 5, "short", "a".repeat(65), "has space1", "ümlaut123"])("rejects %s", (x) => {
    expect(parsePlayerId(x)).toBeNull();
  });
});

describe("parseNickname", () => {
  it("trims and collapses spaces", () => {
    expect(parseNickname("  Sam   Lee ")).toBe("Sam Lee");
  });

  it("allows 16 characters, counting accents as one", () => {
    expect(parseNickname("x".repeat(16))).toBe("x".repeat(16));
    expect(parseNickname("Zoë")).toBe("Zoë");
  });

  it("keeps a name that has visible letters around invisible ones", () => {
    expect(parseNickname("Ali\u200Bce")).toBe("Ali\u200Bce");
  });

  it.each(["\u200B", "\u200B\u200D\uFEFF", " \u2060 ", "\u202E\u202C", "\u3164", "\u00AD"])(
    "rejects %j: nothing visible left after removing invisible characters",
    (x) => {
      expect(parseNickname(x)).toBeNull();
    },
  );

  it.each([undefined, 42, "", "   ", "x".repeat(17), "bad\u0007name", "new\nline"])(
    "rejects %j",
    (x) => {
      expect(parseNickname(x)).toBeNull();
    },
  );
});

describe("parseRoomCode", () => {
  it("uppercases and drops spaces and dashes", () => {
    expect(parseRoomCode(" k7m-2q ")).toBe("K7M2Q");
  });

  it("allows a prefix (up to 8 characters)", () => {
    expect(parseRoomCode("EUK7M2Q")).toBe("EUK7M2Q");
  });

  it.each([undefined, 12345, "O0IL1", "K7M2", "K7M2QK7M2", "K7M2Q!"])("rejects %j", (x) => {
    expect(parseRoomCode(x)).toBeNull();
  });
});

describe("parseRound", () => {
  it("accepts positive whole numbers", () => {
    expect(parseRound(3)).toBe(3);
  });

  it.each(["3", 0, -1, 1.5, NaN, undefined])("rejects %j", (x) => {
    expect(parseRound(x)).toBeNull();
  });
});

describe("parseAnswers", () => {
  it("keeps only the chosen categories", () => {
    const raw = JSON.parse('{"__proto__": {"x": 1}, "animal": "Ant", "name": "Ann"}');
    const answers = parseAnswers(raw, FOUR);
    expect(answers).toEqual({ name: "Ann" });
    expect(Object.getPrototypeOf(answers)).toBe(Object.prototype);
  });

  it("allows blanks and missing categories", () => {
    expect(parseAnswers({ name: "", fruit: "Fig" }, FOUR)).toEqual({ name: "", fruit: "Fig" });
    expect(parseAnswers({}, FOUR)).toEqual({});
  });

  it.each([
    ["a non-string answer", { name: 5 }],
    ["an answer over 40 characters", { name: "x".repeat(41) }],
    ["an array", ["Ann"]],
    ["null", null],
    ["a string", "Ann"],
  ])("rejects %s", (_label, raw) => {
    expect(parseAnswers(raw, FOUR)).toBeNull();
  });

  it("accepts exactly 40 characters", () => {
    expect(parseAnswers({ name: "x".repeat(40) }, FOUR)).toEqual({ name: "x".repeat(40) });
  });
});

describe("parseSettingsDraft", () => {
  const good = { rounds: 10, timerSeconds: 60, mode: "lenient", categories: [...FOUR] };

  it("accepts a full valid draft", () => {
    expect(parseSettingsDraft(good)).toEqual(good);
  });

  it("accepts fewer than 4 categories while the host is choosing", () => {
    expect(parseSettingsDraft({ ...good, categories: ["name", "fruit", "animal"] })).toEqual({
      ...good,
      categories: ["name", "fruit", "animal"],
    });
  });

  it.each([
    ["rounds not offered", { ...good, rounds: 7 }],
    ["timer not offered", { ...good, timerSeconds: 30 }],
    ["unknown mode", { ...good, mode: "easy" }],
    ["repeated categories", { ...good, categories: ["name", "name", "fruit", "flower"] }],
    ["unknown category", { ...good, categories: ["name", "colour"] }],
    ["5 categories", { ...good, categories: ["name", "country", "flower", "fruit", "animal"] }],
    ["categories not an array", { ...good, categories: "name" }],
    ["missing field", { rounds: 10, timerSeconds: 60, mode: "lenient" }],
    ["not an object", null],
  ])("rejects %s", (_label, raw) => {
    expect(parseSettingsDraft(raw)).toBeNull();
  });
});
