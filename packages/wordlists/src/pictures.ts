import animals from "../data/animals.json";
import countries from "../data/countries.json";
import flowers from "../data/flowers.json";
import fruits from "../data/fruits.json";
import { makeHelpers } from "./helpers";

/**
 * Answer pictures only (emoji and flag codes), for the app. Loads the four
 * small lists and not the large names list, which the app doesn't need.
 */
const helpers = makeHelpers({
  name: { entries: [] },
  country: countries,
  flower: flowers,
  fruit: fruits,
  animal: animals,
});

/** The answer picture for an entry (🌼 for a flower without its own), or undefined. */
export const emojiFor = helpers.emojiFor;

/** The flag-image code for a country entry ("NL", "GB-WLS"; Northern Ireland → "GB"). */
export const flagCode = helpers.flagCode;
