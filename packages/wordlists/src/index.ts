import animals from "../data/animals.json";
import countries from "../data/countries.json";
import flowers from "../data/flowers.json";
import fruits from "../data/fruits.json";
import names from "../data/names.json";
import { makeHelpers, type WordLists } from "./helpers";

export {
  FLOWER_FALLBACK_EMOJI,
  type CategoryList,
  type ListEntry,
  type ListHelpers,
  type WordLists,
} from "./helpers";

/** Built-in word lists, one per category. Pass to game-core's prepareWordLists. */
export const wordlists: WordLists = {
  name: names,
  country: countries,
  flower: flowers,
  fruit: fruits,
  animal: animals,
};

const helpers = makeHelpers(wordlists);

/** The answer picture for an entry (🌼 for a flower without its own), or undefined. */
export const emojiFor = helpers.emojiFor;

/** The flag-image code for a country entry ("NL", "GB-WLS"; Northern Ireland → "GB"). */
export const flagCode = helpers.flagCode;
