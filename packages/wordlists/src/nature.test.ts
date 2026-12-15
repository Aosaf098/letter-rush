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
  it("has at least 140 entries", () => expect(namesIn("fruit").length).toBeGreaterThanOrEqual(140));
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
  ])("%s is an animal", (name) => {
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
    expect(share("fruit")).toBeGreaterThanOrEqual(0.2);
    expect(share("animal")).toBeGreaterThanOrEqual(0.5);
  });
  it("never uses a look-alike for Jaguar", () => {
    expect(emojiFor("animal", "Jaguar")).toBeUndefined();
  });
});

describe("content review fixes", () => {
  it.each([
    ["Daffodil", "Narcissus", "flower"],
    ["Reindeer", "Caribou", "animal"],
    ["Seahorse", "Sea Horse", "animal"],
  ] as const)("%s and %s are one entry", (a, b, category) => {
    expect(entryOf(a, category)).toBeDefined();
    expect(entryOf(b, category)).toBe(entryOf(a, category));
  });
  it("Possum (Australia) and Opossum (Americas) are different animals", () => {
    expect(entryOf("Possum", "animal")).toBe("Possum");
    expect(entryOf("Opossum", "animal")).toBe("Opossum");
  });
  it("Ape is an animal", () => expect(entryOf("Ape", "animal")).toBe("Ape"));
  it.each([
    "Prune",
    "Blood Orange",
    "Cherry Tomato",
    "Butternut Squash",
    "Acorn Squash",
    "Gherkin",
  ])("%s (dried fruit or variety) is not a fruit answer", (name) =>
    expect(check(name, "fruit").status).toBe("invalid"),
  );
  it.each([
    ["Albatross", "🐦"],
    ["Ostrich", "🐦"],
    ["Falcon", "🐦"],
    ["Beluga", "🐋"],
    ["Narwhal", "🐋"],
    ["Eel", "🐟"],
    ["Firefly", "🪲"],
  ])("%s has the emoji %s", (name, emoji) => expect(emojiFor("animal", name)).toBe(emoji));
});
