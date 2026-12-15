import animals from "../data/animals.json";
import countries from "../data/countries.json";
import flowers from "../data/flowers.json";
import fruits from "../data/fruits.json";
import names from "../data/names.json";

/** Built-in word lists, one per category. Entry shape (word + emoji) is decided in Milestone 2. */
export const wordlists: {
  readonly name: readonly string[];
  readonly country: readonly string[];
  readonly flower: readonly string[];
  readonly fruit: readonly string[];
  readonly animal: readonly string[];
} = {
  name: names,
  country: countries,
  flower: flowers,
  fruit: fruits,
  animal: animals,
};
