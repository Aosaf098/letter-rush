import { describe, expect, it } from "vitest";
import { FIXTURE_INPUT } from "./testing/fixture-lists";
import { prepareWordLists } from "./wordlists";

const empty = {
  name: { entries: [] },
  country: { entries: [] },
  flower: { entries: [] },
  fruit: { entries: [] },
  animal: { entries: [] },
};

describe("prepareWordLists", () => {
  it("accepts plain and alternate-form entries", () => {
    expect(() => prepareWordLists(FIXTURE_INPUT)).not.toThrow();
  });
  it("rejects the same form twice in one category", () => {
    expect(() => prepareWordLists({ ...empty, flower: { entries: ["Rose", "rose "] } })).toThrow(
      /rose/i,
    );
    expect(() =>
      prepareWordLists({
        ...empty,
        country: {
          entries: ["Czechia", { name: "Czech Republic", alternates: ["Czechia"] }],
        },
      }),
    ).toThrow(/czechia/i);
  });
  it("allows the same word in different categories", () => {
    expect(() =>
      prepareWordLists({ ...empty, name: { entries: ["Rose"] }, flower: { entries: ["Rose"] } }),
    ).not.toThrow();
  });
  it("rejects a form that is also banned in its category", () => {
    expect(() =>
      prepareWordLists({ ...empty, country: { entries: ["Holland"], banned: ["Holland"] } }),
    ).toThrow(/holland/i);
  });
  it("rejects a banned name used as an alternate form (Holland is never an alternate)", () => {
    expect(() =>
      prepareWordLists({
        ...empty,
        country: {
          entries: [{ name: "Netherlands", alternates: ["Holland"] }],
          banned: ["Holland"],
        },
      }),
    ).toThrow(/holland/i);
  });
  it("rejects entries that normalise to nothing", () => {
    expect(() => prepareWordLists({ ...empty, fruit: { entries: ["..."] } })).toThrow(/empty/i);
  });
});
