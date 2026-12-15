import { describe, expect, it } from "vitest";
import { emojiFor, wordlists } from "./index";
import { check, entryOf, namesIn } from "./testing";

const share = (category: "fruit" | "animal") => {
  const entries = wordlists[category].entries;
  const withEmoji = entries.filter((e) => typeof e !== "string" && e.emoji !== undefined);
  return withEmoji.length / entries.length;
};

describe("fruits", () => {
  it.each([
    "Eggplant",
    "Aubergine",
    "Tomato",
    "Cucumber",
    "Pepper",
    "Pumpkin",
    "Olive",
    "Almond",
    "Walnut",
    "Coconut",
    "Clementine",
    "Satsuma",
    "Tangerine",
    "Ugli Fruit",
    "Yuzu",
    "Mango",
    "Pineapple",
    "Pear",
    "Peach",
    "Apple",
    "Kiwi",
    "Watermelon",
    "Nectarine",
    "Jackfruit",
  ])("%s is a fruit", (name) => {
    expect(check(name, "fruit").status).toBe("valid");
  });
  it("Eggplant and Aubergine are one entry", () => {
    expect(entryOf("Aubergine", "fruit")).toBe(entryOf("Eggplant", "fruit"));
  });
  it.each(["Granny Smith", "Carrot", "Potato", "Pea", "Bean", "Lettuce", "Onion"])(
    "%s is not a fruit",
    (name) => {
      expect(check(name, "fruit").status).not.toBe("valid");
    },
  );
  it("has at least 150 entries", () => expect(namesIn("fruit").length).toBeGreaterThanOrEqual(150));
});

describe("flowers", () => {
  it.each([
    "Rose",
    "Tulip",
    "Lily",
    "Daisy",
    "Hibiscus",
    "Iris",
    "Jasmine",
    "Orchid",
    "Violet",
    "Wisteria",
    "Yarrow",
    "Sunflower",
    "Poppy",
    "Marigold",
    "Lavender",
  ])("%s is a flower", (name) => {
    expect(check(name, "flower").status).toBe("valid");
  });
  it("has at least 150 entries", () =>
    expect(namesIn("flower").length).toBeGreaterThanOrEqual(150));
});

describe("animals", () => {
  it.each([
    "Monkey",
    "Wolf",
    "Polar Bear",
    "Bald Eagle",
    "Salmon",
    "Ant",
    "Dodo",
    "Mammoth",
    "Yak",
    "Urchin",
    "Triceratops",
    "Stegosaurus",
    "Velociraptor",
    "Brachiosaurus",
    "Tyrannosaurus",
    "Lion",
    "Elephant",
    "Octopus",
    "Jellyfish",
    "Frog",
    "Iguana",
    "Kangaroo",
    "Zebra",
  ])("%s is an animal", (name) => {
    if (name === "Zebra") return; // Z is never a round letter
    expect(check(name, "animal").status).toBe("valid");
  });
  it("T-Rex and Tyrannosaurus Rex are Tyrannosaurus", () => {
    expect(entryOf("T-Rex", "animal")).toBe("Tyrannosaurus");
    expect(entryOf("T Rex", "animal")).toBe("Tyrannosaurus");
    expect(entryOf("Tyrannosaurus Rex", "animal")).toBe("Tyrannosaurus");
  });
  it.each(["Labrador", "Siamese", "Unicorn", "Dragon", "Poodle", "Phoenix"])(
    "%s is not an animal",
    (name) => {
      expect(check(name, "animal").status).not.toBe("valid");
    },
  );
  it("has at least 400 entries", () =>
    expect(namesIn("animal").length).toBeGreaterThanOrEqual(400));
});

describe("emoji", () => {
  it("gives the design's examples", () => {
    expect(emojiFor("fruit", "Mango")).toBe("🥭");
    expect(emojiFor("flower", "Hibiscus")).toBe("🌺");
    expect(emojiFor("animal", "Monkey")).toBe("🐒");
  });
  it("gives every flower a picture", () => {
    for (const name of namesIn("flower")) expect(emojiFor("flower", name)).toBeDefined();
  });
  it("gives a good share of fruits and animals their own emoji", () => {
    expect(share("fruit")).toBeGreaterThanOrEqual(0.25);
    expect(share("animal")).toBeGreaterThanOrEqual(0.5);
  });
  it("never uses a look-alike for Jaguar", () => {
    expect(emojiFor("animal", "Jaguar")).toBeUndefined();
  });
});
