# Milestone 2: Word lists: design

Status: approved by user 2026-12-15, with changes: England, Scotland, Wales, Northern Ireland are countries (198); Great Britain = United Kingdom; DR Congo accepted; well-known dinosaurs count. Rule decisions approved 2026-12-15 ("all as suggested", plus
the letters-vs-rounds settings check, Turkey and Vatican City). Awaiting
approval of this design and the plan.

## Intent

Fill `packages/wordlists` with the real lists the game checks answers
against, so Milestone 3's server can call `prepareWordLists` on real data.
Players should find the lists fair: the answers they'd naturally write are
there, junk and obscure words are not, and country rules follow the spec
exactly. Success is the PLAN.md "done when" as amended by the spec: every
letter except Q, X, Z has answers in every category, except gaps the spec
allows, and every choice of 4 categories leaves at least 20
usable letters.

## Goals

- Countries: 198 (193 UN members − Israel + Palestine + Holy See +
  England, Scotland, Wales, Northern Ireland), short
  official English names, the agreed alternate forms, an ISO 3166 code
  per country (alpha-2, or GB-ENG / GB-SCT / GB-WLS / GB-NIR) and a flag
  code where it differs (Northern Ireland uses GB), a banned list.
- Flowers, fruits, animals: common English names with common alternates
  (Eggplant / Aubergine), emoji where one fits (docs/DESIGN.md).
- Names: about 8–10k first names from many cultures, from CC0 data, with a
  script that rebuilds the list.
- A check (module + CLI + test) that finds duplicates, bad entries, banned
  names that are also valid, and letters with no answers.
- `game-core`: skip letters a chosen category can't answer; reject settings
  with fewer usable letters than rounds.
- `packages/wordlists/SOURCES.md`.

## Non-goals

- Flag images (Milestone 4 picks the library; we only store the code).
- Translations or non-English word lists.
- Any UI. Emoji are stored, not shown.
- Splitting the names list out of the app bundle (Milestone 4 can add a
  subpath export if the web bundle size matters; ~100 KB today).

## Anti-goals

- Scientific names, obscure entries, breeds, varieties, made-up animals.
- Country forms that let a player score a letter the country doesn't
  naturally start with ("Republic of …", "United Republic of …").
- Name data with unclear provenance or a licence that restricts use
  (e.g. philipperemy/name-dataset, built from leaked Facebook data).
- Rule logic in `wordlists`. It holds data and data checks only; letter
  usability and settings checks live in `game-core`.

## Constraints

- `game-core` must not import `@letter-rush/wordlists`. `wordlists` may
  import `game-core` (types, `CATEGORIES`, `ROUND_LETTERS`,
  `normaliseAnswer`, `prepareWordLists`) for its types and check.
- Data must load through the existing `prepareWordLists` unchanged: it
  ignores unknown fields, so `emoji` and `code` ride along.
- No new runtime dependencies. `tsx` (already used by `apps/server`) is
  added as a dev dependency of `wordlists` to run its two scripts.
- Emoji: Emoji 15.0 or earlier, no ZWJ sequences.

## Approaches considered

**Where the data comes from**

1. **Hand-curated small lists + CC0 open data for names (chosen).**
   Countries are a fixed set of facts; flowers, fruits and animals need
   judgement about "common", which no dataset encodes. Names need volume
   and many cultures, which hand-writing can't give.
2. **Datasets for everything** (e.g. Wikidata taxa for animals). Large but
   full of obscure and scientific entries; filtering by "common" would be
   hand-curation anyway.
3. **US SSA baby names for first names.** Public domain and big, but
   US-centred and full of rare spellings. Rejected.

**How letter gaps are handled** (user picked): skip a letter in games whose
categories can't answer it, and fill other gaps with the
best-known real entry where one exists.

## Decisions

### Rule decisions (from the user, now in `docs/SPEC.md` / `DESIGN.md`)

- Countries: UN 193 + Palestine + Holy See − Israel. Short English names
  only; long formal names starting with a different word are not accepted;
  same-word formal names are alternates (United States of America, Russian
  Federation, Brunei Darussalam). Two-name countries: Czechia / Czech
  Republic, Viet Nam / Vietnam, Türkiye / Turkey, Cabo Verde / Cape Verde,
  Holy See / Vatican City. "St" for "Saint". No initials. Banned list
  includes old/informal names. England, Scotland, Wales, Northern Ireland
  are countries; Great Britain is a form of United Kingdom; DR Congo is a
  form of Democratic Republic of the Congo.
- Fruit includes vegetable-like fruits and nuts; no beans, peas, grains,
  roots, leaves; no varieties.
- Animals: all animal groups; general names and well-known kinds; no
  breeds; well-known extinct animals and dinosaurs yes (T-Rex is a form of
  Tyrannosaurus); mythical creatures no.
- Letters: skip letters a chosen category can't answer; reject settings
  with fewer usable letters than rounds; the lists keep ≥ 20 usable letters
  for every 4-category set.
- Emoji: own emoji or the clear kind's emoji, never a look-alike species;
  ≤ Emoji 15.0, no ZWJ.

### My calls (user may veto at plan review)

- "Congo" is the Republic of the Congo (C). "Republic of the Congo" is not
  accepted (different first word).
- Country entry names use the UN short name where it reads naturally, with
  the common short name as an alternate where they differ but share the
  first word (e.g. name "Viet Nam", alternate "Vietnam").
  "The" is left off stored names ("Gambia", "Bahamas"): normalisation
  ignores it anyway.
- Flowers have no stored 🌼; `emojiFor` applies the fallback, so the data
  stays honest about which flowers have their own emoji.
- Names are stored as plain strings (no emoji, no alternates) to keep the
  file small.
- Names filter: Latin-script letters, spaces, hyphens and apostrophes only;
  2–20 characters; deduplicated by `normaliseAnswer` key, keeping the
  most-linked spelling ("José" over "Jose" if it has more Wikipedia
  editions). A committed `names-exclude.json` removes junk found in review.

### Data shape

```ts
// packages/wordlists/src/index.ts
export type ListEntry =
  | string
  | { name: string; alternates?: readonly string[]; emoji?: string; code?: string; flag?: string };

export const wordlists: Record<Category, { entries: readonly ListEntry[]; banned?: readonly string[] }>;
export function emojiFor(category: Category, entryName: string): string | undefined; // flower → 🌼 fallback
export function flagCode(entryName: string): string | undefined; // flag ?? code: "Wales" → "GB-WLS", "Northern Ireland" → "GB"
```

`wordlists` is assignable to `game-core`'s `WordListInput`. JSON files:
`countries.json` `{ entries: [{ name, alternates?, code, flag? }], banned: [...] }`;
`flowers.json` / `fruits.json` / `animals.json` `{ entries: [{ name,
alternates?, emoji? }] }`; `names.json` `{ entries: [string] }`.

### game-core changes

- `usableLetters(lists, categories): string[]`: `ROUND_LETTERS` filtered to
  letters where every chosen category has at least one form whose key
  starts with that letter (alternates count: "Vatican City" gives
  Country a V).
- `pickLetter(used, random, letters = ROUND_LETTERS)`: picks from `letters`
  minus `used`. The server passes `usableLetters(...)`.
- `validateSettings(settings, lists)`: new problem `"not-enough-letters"`
  when the categories are otherwise valid and `usableLetters` is shorter
  than `rounds`. `lists` becomes a required parameter so the server can't
  forget the check.

### The check

`checkWordLists(input)` in `packages/wordlists/src/check.ts` is pure and
returns `{ errors, gaps, coverage, nearPairs }`:

- **errors** (fail the test and the CLI): anything `prepareWordLists` throws
  on (duplicate forms, a form that is also banned); bad characters, empty or
  padded names; emoji that is not exactly one pictographic grapheme, uses
  ZWJ, or appears on names or countries; country count ≠ 198; missing,
  malformed or repeated country codes, malformed flag codes; a 4-category set with < 20 usable
  letters.
- **gaps**: per category, letters (not Q, X, Z) with no answers. Reported,
  not errors (the spec allows them); the test pins the expected set so a
  new gap is noticed.
- **coverage**: count per category per letter (the report table).
- **nearPairs**: entries one typo apart within a non-name category, for
  human review (they make lenient answers ambiguous).

`pnpm --filter @letter-rush/wordlists check` prints all four;
`check.test.ts` asserts no errors on the real lists, so `pnpm test` catches
bad data.

## Left to the builder

- Exact list contents within the rules above.
- Which near-pairs to keep (both are real words → keep both).
- Wikidata query details and the sitelink cut-off that lands at ~8–10k.
