import { CATEGORIES, type Category } from "./categories";
import { collapseRepeats, normaliseAnswer } from "./normalise";

export type WordEntryInput = string | { name: string; alternates?: readonly string[] };

export type WordListInput = Record<
  Category,
  { entries: readonly WordEntryInput[]; banned?: readonly string[] }
>;

/** One accepted spelling of an entry: its name or an alternate. */
export type WordForm = {
  /** Comparison key of this form. */
  formKey: string;
  /** Display name of the entry this form belongs to. */
  entry: string;
  /** Comparison key of the entry's name (what duplicates group by). */
  entryKey: string;
  /** formKey with runs of one letter collapsed (lenient matching). */
  collapsedKey: string;
};

type CategoryIndex = {
  forms: Map<string, WordForm>;
  formsByLetter: Map<string, WordForm[]>;
  banned: Set<string>;
  collapsedBanned: Set<string>;
  /** Forms by collapsed key (more than one only if two entries collapse alike). */
  collapsedForms: Map<string, WordForm[]>;
};

declare const preparedBrand: unique symbol;

/** Word lists indexed for fast lookup. Build once with prepareWordLists. */
export type PreparedWordLists = {
  readonly [preparedBrand]: true;
};

type Internal = {
  byCategory: Record<Category, CategoryIndex>;
  allKeys: Set<string>;
  /** Entry and alternate keys of Country, Flower, Fruit and Animal (no banned names). */
  otherListKeys: Set<string>;
};

function internal(lists: PreparedWordLists): Internal {
  return lists as unknown as Internal;
}

function keyOf(word: string, category: Category): string {
  const key = normaliseAnswer(word);
  if (key === "") throw new Error(`Empty word list entry "${word}" in ${category}`);
  return key;
}

function describe(value: unknown): string {
  return typeof value === "string" ? `"${value}"` : (JSON.stringify(value) ?? String(value));
}

/** Checks the runtime shape of one category's input; the data may come from untyped JSON. */
function validateShape(category: Category, list: unknown): void {
  const bad = (what: string, value: unknown): never => {
    throw new Error(`Invalid word list in ${category}: ${what} ${describe(value)}`);
  };
  if (typeof list !== "object" || list === null) return bad("list is not an object:", list);
  const { entries, banned } = list as { entries?: unknown; banned?: unknown };
  if (!Array.isArray(entries)) return bad("entries is not an array:", entries);
  if (banned !== undefined) {
    if (!Array.isArray(banned)) return bad("banned is not an array:", banned);
    for (const word of banned)
      if (typeof word !== "string") bad("banned item is not a string:", word);
  }
  for (const entry of entries) {
    if (typeof entry === "string") continue;
    if (typeof entry !== "object" || entry === null) return bad("entry is not valid:", entry);
    const { name, alternates } = entry as { name?: unknown; alternates?: unknown };
    if (typeof name !== "string") bad("entry name is not a string:", entry);
    if (alternates === undefined) continue;
    if (!Array.isArray(alternates))
      bad(`alternates of ${describe(name)} is not an array:`, alternates);
    for (const alt of alternates as unknown[]) {
      if (typeof alt !== "string") bad(`alternate of ${describe(name)} is not a string:`, alt);
    }
  }
}

/** Builds the lookup index. Throws, naming the word and category, on bad data. */
export function prepareWordLists(input: WordListInput): PreparedWordLists {
  const allKeys = new Set<string>();
  const otherListKeys = new Set<string>();
  const byCategory = {} as Record<Category, CategoryIndex>;

  for (const category of CATEGORIES) {
    validateShape(category, input[category]);
    const { entries, banned = [] } = input[category];
    const index: CategoryIndex = {
      forms: new Map(),
      formsByLetter: new Map(),
      banned: new Set(banned.map((word) => keyOf(word, category))),
      collapsedBanned: new Set(banned.map((word) => collapseRepeats(keyOf(word, category)))),
      collapsedForms: new Map(),
    };

    for (const entry of entries) {
      const name = typeof entry === "string" ? entry : entry.name;
      const alternates = typeof entry === "string" ? [] : (entry.alternates ?? []);
      const entryKey = keyOf(name, category);
      for (const word of [name, ...alternates]) {
        const formKey = keyOf(word, category);
        if (index.forms.has(formKey)) {
          throw new Error(`Duplicate word "${word}" in ${category}`);
        }
        if (index.banned.has(formKey)) {
          throw new Error(`Word "${word}" in ${category} is also banned`);
        }
        const collapsedKey = collapseRepeats(formKey);
        const form: WordForm = { formKey, entry: name, entryKey, collapsedKey };
        const alike = index.collapsedForms.get(collapsedKey) ?? [];
        alike.push(form);
        index.collapsedForms.set(collapsedKey, alike);
        index.forms.set(formKey, form);
        const group = index.formsByLetter.get(formKey[0] as string) ?? [];
        group.push(form);
        index.formsByLetter.set(formKey[0] as string, group);
      }
    }

    // Names never block typo help (docs/SPEC.md, Lenient): only the other lists do.
    if (category !== "name") {
      for (const key of index.forms.keys()) {
        allKeys.add(key);
        otherListKeys.add(key);
      }
    }
    for (const key of index.banned) allKeys.add(key);
    byCategory[category] = index;
  }

  return { byCategory, allKeys, otherListKeys } as unknown as PreparedWordLists;
}

/** The form with this key in the category, if any. */
export function findForm(
  lists: PreparedWordLists,
  category: Category,
  key: string,
): WordForm | undefined {
  return internal(lists).byCategory[category].forms.get(key);
}

/** True when the key is banned in the category. */
export function isBanned(lists: PreparedWordLists, category: Category, key: string): boolean {
  return internal(lists).byCategory[category].banned.has(key);
}

/**
 * True when the key is an exact entry form on a list other than Name, or a
 * banned key in any category. Such an answer gets no typo help.
 */
export function blocksTypoHelp(lists: PreparedWordLists, key: string): boolean {
  return internal(lists).allKeys.has(key);
}

/** The category's forms whose key starts with the given (normalised) letter. */
export function formsStartingWith(
  lists: PreparedWordLists,
  category: Category,
  letterKey: string,
): readonly WordForm[] {
  return internal(lists).byCategory[category].formsByLetter.get(letterKey) ?? [];
}

/** True when the key is an entry or alternate on the Country, Flower, Fruit or Animal list. */
export function isOtherListEntry(lists: PreparedWordLists, key: string): boolean {
  return internal(lists).otherListKeys.has(key);
}

/** True when the collapsed key matches a banned name collapsed the same way ("hollland"). */
export function isBannedCollapsed(
  lists: PreparedWordLists,
  category: Category,
  collapsedKey: string,
): boolean {
  return internal(lists).byCategory[category].collapsedBanned.has(collapsedKey);
}

/** Forms whose collapsed key equals this one. */
export function formsCollapsedTo(
  lists: PreparedWordLists,
  category: Category,
  collapsedKey: string,
): readonly WordForm[] {
  return internal(lists).byCategory[category].collapsedForms.get(collapsedKey) ?? [];
}
