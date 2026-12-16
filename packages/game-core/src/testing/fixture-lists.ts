import { prepareWordLists, type WordListInput } from "../wordlists";

/** Small word lists for tests. Not real game data. */
export const FIXTURE_INPUT: WordListInput = {
  name: { entries: ["Jon", "John", "Rose", "Pearl", "Israel", "Mark", "Armstrong"] },
  country: {
    entries: [
      "Netherlands",
      "Myanmar",
      "Palestine",
      "Brazil",
      "Peru",
      "Poland",
      "Gambia",
      "Ecuador",
      "Iran",
      "Iraq",
      "New Zealand",
      "Côte d'Ivoire",
      "Guinea-Bissau",
      "Nicaragua",
      "Chile",
      { name: "Czechia", alternates: ["Czech Republic"] },
    ],
    banned: ["Holland", "Burma", "Israel"],
  },
  flower: { entries: ["Tulip", "Rose", "Lily", "Daisy"] },
  fruit: {
    entries: [
      "Pineapple",
      "Pear",
      "Peach",
      "Eggplant",
      "Aubergine",
      "Apple",
      "Mango",
      "Gooseberry",
      "Chili",
      "Fig",
    ],
  },
  animal: {
    entries: [
      "Monkey",
      "Lion",
      "Loon",
      "Mouse",
      "Panda",
      "Emu",
      "Cat",
      "Bee",
      { name: "Gray Wolf", alternates: ["Grey Wolf"] },
    ],
  },
};

export const FIXTURE_LISTS = prepareWordLists(FIXTURE_INPUT);
