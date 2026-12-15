# Milestone 2: Word lists Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Real word lists for all five categories in `packages/wordlists`, a check that keeps them clean, and `game-core` support for skipping letters a chosen category can't answer.

**Architecture:** Lists are JSON data in `packages/wordlists/data`, typed and re-exported by `src/index.ts` in the shape `game-core`'s `prepareWordLists` already accepts (extra `emoji` / `code` fields ride along). A pure `checkWordLists` validates the data and is run both by a Vitest test and a CLI. Names are fetched from CC0 sources by a rebuild script; everything else is hand-curated. `game-core` gains `usableLetters` and uses it in `pickLetter` and `validateSettings`.

**Tech Stack:** TypeScript strict, Vitest, `tsx` (dev only, already used by `apps/server`) for the two scripts. No runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-15-m2-wordlists-design.md` (design). Game rules: `docs/SPEC.md` (wins on any disagreement). Emoji rules: `docs/DESIGN.md` "Answer pictures".

## Global Constraints

- `game-core` never imports `@letter-rush/wordlists`. `wordlists` depends on `"@letter-rush/game-core": "workspace:*"`.
- Round letters: A–Z without Q, X, Z (`ROUND_LETTERS`). Rounds: 5, 10, 12, 15, 20.
- Countries: exactly 198. Codes match `/^[A-Z]{2}(-[A-Z]{3})?$/` and are unique; `flag` (same format) only where it differs from `code`. Every 4-category set keeps ≥ 20 usable letters.
- Emoji: exactly one pictographic grapheme, no U+200D (ZWJ), Emoji ≤ 15.0; only on flower, fruit, animal entries. Flower fallback 🌼 applied by `emojiFor`, never stored.
- No scientific names, breeds, varieties, mythical creatures, initials (well-known dinosaurs are the one scientific-name exception).
- Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check` before each commit. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never `git push`.

## Review Focus

1. **The big names list blocking spec examples.** Lenient spec examples (Pinapple, Brazill, Tulipp, Netherland) must still be corrected with the real lists, since an exact hit on any list blocks typo help. Test in Task 7.
2. **Folded duplicates in names** ("José" / "Jose", "Søren" / "Soren") would make `prepareWordLists` throw. The filter dedupes by `normaliseAnswer` key. Test in Task 6.
3. **Letters reachable only through an alternate** ("Vatican City" for Country V) or an accented first letter must count as usable. Test in Task 1.
4. **The worst category set in a 20-round game** must not run out of letters. Test every 4-of-5 set in Task 7.
5. **Congo vs DR Congo, and Israel across categories:** "Congo" valid (C), "DR Congo" valid (D entry), "DRC" invalid, "Israel" banned in Country but valid in Name. Test in Tasks 4 and 7.

## Rule coverage (SPEC.md → test)

| Rule | Test (task) |
|---|---|
| Letter skipped when a chosen category has no answers | T1 `usableLetters` "drops letters a category can't answer"; T7 pinned gaps match usable letters |
| `pickLetter` only picks usable letters | T1 "picks only from the given letters" |
| Settings rejected when usable letters < rounds | T1 `validateSettings` "not-enough-letters" |
| Every 4-category set has ≥ 20 usable letters | T3 check error; T7 real-list test over all 5 sets |
| 198 countries: UN − Israel + Palestine + Holy See + England, Scotland, Wales, Northern Ireland | T4 "has 198 countries", each named one valid |
| Great Britain = United Kingdom; DR Congo = Democratic Republic of the Congo | T4 "same entry" |
| Flags: own for England/Scotland/Wales, UK flag for Northern Ireland | T2 `flagCode`; T4 codes |
| Short names valid (Russia, South Korea, Syria, Laos, Bolivia, Tanzania, Iran) | T4 `it.each` |
| Different-first-word formal names invalid (Republic of Korea, United Republic of Tanzania) | T4 |
| Same-word formal names are forms (United States of America, Russian Federation, Brunei Darussalam) | T4 "map to their short entry" |
| Two-name countries are one answer (Czechia/Czech Republic, Viet Nam/Vietnam, Türkiye/Turkey, Cabo Verde/Cape Verde, Holy See/Vatican City) | T4 "same entry" |
| "St" for "Saint" | T4 "St Lucia is Saint Lucia" |
| Initials invalid (USA, UK, UAE, DRC) | T4 |
| Banned: Holland, Burma, Israel, Swaziland, Macedonia, East Timor, Ivory Coast, Zaire, Ceylon, Persia, Siam | T4 `it.each` "banned in both modes" |
| Banned names apply to Country only (Israel is a Name) | T7 |
| Eggplant (E) and Aubergine (A) valid | T5 |
| Fruit includes Tomato, Cucumber, Pepper, Pumpkin, Olive, Almond, Walnut, Coconut | T5 |
| No beans/peas/roots, no varieties (Granny Smith); Clementine/Satsuma/Tangerine valid | T5 |
| Animals: groups, general + well-known kinds (Wolf, Polar Bear, Bald Eagle, Salmon, Ant), extinct (Dodo, Mammoth) | T5 |
| No breeds (Labrador, Siamese), no Unicorn, Dragon | T5 |
| Well-known dinosaurs count; T-Rex is Tyrannosaurus | T5 |
| Names from many cultures; Jon and John separate; Israel, Pearl, Rose present | T6 data test; T7 |
| Pearl is a Name so not a typo of Pear | T7 (real lists) |
| Pineapple/Pinapple strict and lenient | T7 (real lists) |
| Holland/Netherlands both modes | T7 (real lists) |
| Emoji rules, 🌼 fallback | T2 `emojiFor`; T3 emoji errors; T5 "every flower has an emoji via emojiFor" |

---

### Task 1: game-core usable letters and settings check

**Files:**
- Modify: `packages/game-core/src/letters.ts`, `packages/game-core/src/settings.ts`, `packages/game-core/src/index.ts`
- Test: `packages/game-core/src/letters.test.ts`, `packages/game-core/src/settings.test.ts`

**Interfaces:**
- Consumes: `formsStartingWith(lists, category, letterKey)` from `wordlists.ts` (letterKey is lower-case).
- Produces: `usableLetters(lists: PreparedWordLists, categories: readonly Category[]): string[]` (upper-case, in `ROUND_LETTERS` order); `pickLetter(used, random, letters: readonly string[] = ROUND_LETTERS): string`; `validateSettings(settings: GameSettings, lists: PreparedWordLists): SettingsProblem[]` with new code `"not-enough-letters"`. All exported from `index.ts`.

- [ ] **Step 1: Write failing tests.** In the tests build lists with `prepareWordLists`: `full` gives every category one entry per round letter (e.g. `${L}abc`); `noW` is `full` with Country's W entry removed and an alternate-only V (`{ name: "Holy See", alternates: ["Vatican City"] }` replacing the V entry) and an accented E (`"Éclair"` replacing Fruit's E entry).

```ts
it("drops letters a category can't answer", () => {
  expect(usableLetters(noW, ["name", "country", "fruit", "animal"])).not.toContain("W");
  expect(usableLetters(noW, ["name", "flower", "fruit", "animal"])).toContain("W");
});
it("counts alternates and accented first letters", () => {
  expect(usableLetters(noW, ["name", "country", "fruit", "animal"])).toEqual(
    expect.arrayContaining(["V", "E"]));
});
it("picks only from the given letters", () => {
  expect(pickLetter(["A"], () => 0.99, ["A", "B", "C"])).toBe("C");
  expect(() => pickLetter(["A", "B"], () => 0, ["A", "B"])).toThrow();
});
// settings.test.ts: existing tests switch to validateSettings(s, full)
it("rejects more rounds than usable letters", () => {
  const twoLetters = /* lists where Country has only A and B */;
  expect(codes({ ...valid, rounds: 5 }, twoLetters)).toEqual(["not-enough-letters"]);
  expect(codes({ ...valid, rounds: 20 }, noW)).toEqual([]); // 22 usable
});
it("skips the letter check when categories are invalid", () => {
  expect(codes({ ...valid, categories: ["name", "name", "fruit", "animal"] }, twoLetters))
    .toEqual(["categories-repeated"]);
});
```

- [ ] **Step 2: Run** `pnpm vitest run packages/game-core/src/letters.test.ts packages/game-core/src/settings.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the three signatures above. `usableLetters` checks `formsStartingWith(lists, c, letter.toLowerCase()).length > 0` for every category. `validateSettings` adds `"not-enough-letters"` only when no `categories-*` problem was found and `rounds` is a valid option.
- [ ] **Step 4: Run** the files, then `pnpm test` and `pnpm typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(game-core): skip letters a chosen category can't answer`.

### Task 2: wordlists data shape and helpers

**Files:**
- Modify: `packages/wordlists/package.json` (dep `@letter-rush/game-core: workspace:*`, devDep `tsx` same range as `apps/server`, scripts `check`, `fetch-names`), `packages/wordlists/src/index.ts`, `packages/wordlists/src/index.test.ts`, all five `data/*.json` (to `{ "entries": [] }`, countries also `"banned": []`)
- Modify: `packages/wordlists/tsconfig.json` (include `scripts`)

**Interfaces:**
- Produces: `type ListEntry = string | { name: string; alternates?: readonly string[]; emoji?: string; code?: string; flag?: string }`; `type CategoryList = { entries: readonly ListEntry[]; banned?: readonly string[] }`; `wordlists: Record<Category, CategoryList>` (assignable to `WordListInput`); `emojiFor(category: Category, entryName: string): string | undefined`; `flagCode(entryName: string): string | undefined` (`flag ?? code`); `FLOWER_FALLBACK_EMOJI = "🌼"`.

- [ ] **Step 1: Write failing tests** in `index.test.ts`, using small inline lists via an internal `makeHelpers(lists)` factory (exported for tests from `src/helpers.ts`) so they don't depend on real data yet:

```ts
it("returns an entry's own emoji", () => expect(h.emojiFor("fruit", "Mango")).toBe("🥭"));
it("falls back to 🌼 for a flower without one", () => expect(h.emojiFor("flower", "Aster")).toBe("🌼"));
it("returns nothing for a fruit without one", () => expect(h.emojiFor("fruit", "Lime")).toBeUndefined());
it("returns nothing for names and countries", () => expect(h.emojiFor("name", "Rose")).toBeUndefined());
it("finds a flag code", () => expect(h.flagCode("Netherlands")).toBe("NL"));
it("prefers flag over code", () => expect(h.flagCode("Northern Ireland")).toBe("GB")); // inline { code: "GB-NIR", flag: "GB" }
it("wordlists is accepted by prepareWordLists", () => expect(() => prepareWordLists(wordlists)).not.toThrow());
```

- [ ] **Step 2: Run** `pnpm vitest run packages/wordlists`. Expected: FAIL.
- [ ] **Step 3: Implement** `src/helpers.ts` (`makeHelpers`, lookups by exact entry name via a `Map`) and `src/index.ts` (imports JSON, builds `wordlists`, exports helpers bound to it). `pnpm install` for the new deps.
- [ ] **Step 4: Run** `pnpm test`, `pnpm typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wordlists): entry shape with emoji and country codes`.

### Task 3: The check

**Files:**
- Create: `packages/wordlists/src/check.ts`, `packages/wordlists/src/check.test.ts`, `packages/wordlists/scripts/check.ts`

**Interfaces:**
- Consumes: `prepareWordLists`, `normaliseAnswer`, `usableLetters`, `ROUND_LETTERS`, `CATEGORIES` from game-core.
- Produces: `checkWordLists(input: Record<Category, CategoryList>, options?: { countryCount?: number; minUsableLetters?: number }): CheckReport` where `CheckReport = { errors: string[]; gaps: Record<Category, string[]>; coverage: Record<Category, Record<string, number>>; nearPairs: Record<Category, [string, string][]> }`. Defaults: `countryCount: 198`, `minUsableLetters: 20`. `nearPairs` for `name` is always `[]`.

- [ ] **Step 1: Write failing tests**, one per check, each on a tiny input built by a `base()` helper that is clean (passes with `countryCount: 1, minUsableLetters: 0`):
  - duplicate form ("Rose" twice; "Rose" / "rose ") → error naming "Rose"
  - banned form also valid ("Holland" in entries and banned) → error
  - bad characters ("Rose2", "Ro$e", "", " Rose", "Rose  Lily") → one error each
  - emoji: two emoji, "🍋‍🟩" (ZWJ), "A", an emoji on a country or name → errors
  - country count ≠ `countryCount` → error
  - country code missing, `"nl"`, `"NLD"`, repeated → errors; `"GB-WLS"` fine; flag `"gb"` → error
  - `minUsableLetters: 23` with a gap → error naming the category set
  - gaps: Country without W → `gaps.country` equals `["W"]`; Q/X/Z never reported
  - coverage counts alternates under their own letter ("Vatican City" → V)
  - nearPairs: "Lion"/"Loon" in animal reported; names never
- [ ] **Step 2: Run** `pnpm vitest run packages/wordlists/src/check.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `checkWordLists`.** Allowed name characters: `/^[\p{L}](?:[\p{L}'’. -]*[\p{L}.])?$/u`, no double spaces. Emoji: `Intl.Segmenter` grapheme count 1, matches `\p{Extended_Pictographic}`, no `‍`. Wrap `prepareWordLists` in try/catch and push its message. Usable-letter check runs over every 4-of-5 combination.
- [ ] **Step 4: Implement `scripts/check.ts`**: runs `checkWordLists(wordlists)`, prints errors, gaps, a coverage table (rows = letters, columns = categories), near-pair count per category with the first 30 pairs, and exits 1 on errors. Add `"check": "tsx scripts/check.ts"`.
- [ ] **Step 5: Add to `check.test.ts`**: `it("the real lists have no errors", () => expect(checkWordLists(wordlists).errors).toEqual([]))` — `it.skip` until Task 7 turns it on (empty lists can't meet 198 countries).
- [ ] **Step 6: Run** tests, typecheck, `pnpm --filter @letter-rush/wordlists check` (runs; reports empty lists). **Commit** `feat(wordlists): list check module and CLI`.

### Task 4: Countries

**Files:**
- Modify: `packages/wordlists/data/countries.json`
- Create: `packages/wordlists/src/countries.test.ts`

- [ ] **Step 1: Write failing tests** using `checkAnswer` on `prepareWordLists(wordlists)` (both modes where the spec says "every mode"):
  - "has 198 countries"; codes unique; includes `PS` (Palestine), `VA` (Holy See), `GB-ENG`, `GB-SCT`, `GB-WLS`, `GB-NIR`; excludes `IL`; `flagCode`: Wales → `GB-WLS`, Northern Ireland → `GB`, United Kingdom → `GB`
  - valid: Russia, South Korea, North Korea, Syria, Laos, Bolivia, Tanzania, Iran, Netherlands, The Netherlands, Myanmar, Palestine, Holy See, Gambia, The Gambia, Côte d'Ivoire, Guinea-Bissau, Congo, Democratic Republic of the Congo, Eswatini, North Macedonia, Timor-Leste, Sri Lanka, England, Scotland, Wales, Northern Ireland, United Kingdom
  - same entry: Czechia/Czech Republic, Viet Nam/Vietnam, Türkiye/Turkey, Cabo Verde/Cape Verde, Holy See/Vatican City, Saint Lucia/St Lucia, United States/United States of America, Russia/Russian Federation, Brunei/Brunei Darussalam, United Kingdom/Great Britain, Democratic Republic of the Congo/DR Congo
  - not valid (not-in-list): Republic of Korea, United Republic of Tanzania, Republic of the Congo, USA, UK, UAE, DRC
  - banned in strict and lenient: Holland, Burma, Israel, Swaziland, Macedonia, East Timor, Ivory Coast, Zaire, Ceylon, Persia, Siam
- [ ] **Step 2: Run** `pnpm vitest run packages/wordlists/src/countries.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write `countries.json`** from the UN member-state list (un.org/en/about-us/member-states) and ISO 3166-1 alpha-2 codes, following design "Data shape" and SPEC.md Country rules.
- [ ] **Step 4: Run** the file and `pnpm --filter @letter-rush/wordlists check`. Expected: tests PASS; check shows no errors other than the (still skipped) other-list coverage.
- [ ] **Step 5: Commit** `feat(wordlists): 198 countries with codes and banned names`.

### Task 5: Fruits, flowers and animals

**Files:**
- Modify: `packages/wordlists/data/fruits.json`, `flowers.json`, `animals.json`
- Create: `packages/wordlists/src/nature.test.ts`

- [ ] **Step 1: Write failing tests:**
  - fruit valid: Eggplant, Aubergine (one entry), Tomato, Cucumber, Pepper, Pumpkin, Olive, Almond, Walnut, Coconut, Clementine, Satsuma, Tangerine, Ugli Fruit, Yuzu, Mango; not valid: Granny Smith, Carrot, Potato, Pea, Bean, Lettuce
  - flower valid: Rose, Tulip, Lily, Daisy, Hibiscus, Iris, Jasmine, Orchid, Violet, Wisteria, Yarrow
  - animal valid: Monkey, Wolf, Polar Bear, Bald Eagle, Salmon, Ant, Dodo, Mammoth, Yak, Urchin, Triceratops, Stegosaurus, Velociraptor, Brachiosaurus, Tyrannosaurus (T-Rex and Tyrannosaurus Rex same entry); not valid: Labrador, Siamese, Unicorn, Dragon
  - emoji: Mango 🥭, Hibiscus 🌺, Monkey 🐒; `emojiFor("flower", e)` defined for every flower; at least 40% of fruits and 50% of animals have an emoji (guards against forgetting them)
  - sizes: fruits ≥ 150, flowers ≥ 150, animals ≥ 400
- [ ] **Step 2: Run** `pnpm vitest run packages/wordlists/src/nature.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write the three JSON files** (~250 / ~250 / ~600), following SPEC.md scope rules and DESIGN.md emoji rules. For letters with no common answer, add the best-known real entry (Flower U, Fruit I and V, Animal U) only if one exists; otherwise leave the gap.
- [ ] **Step 4: Run** the file and the check CLI; review its near-pairs and gaps, fix junk. Expected: PASS, no errors besides country-count/usable-letter checks that need names.
- [ ] **Step 5: Commit** `feat(wordlists): fruits, flowers and animals with emoji`.

### Task 6: Names

**Files:**
- Create: `packages/wordlists/scripts/name-filter.ts`, `packages/wordlists/scripts/name-filter.test.ts`, `packages/wordlists/scripts/fetch-names.ts`, `packages/wordlists/data/names-exclude.json`
- Modify: `packages/wordlists/data/names.json`

**Interfaces:**
- Produces: `cleanNames(raw: { name: string; weight: number }[], exclude: readonly string[]): string[]` (sorted A–Z by key).

- [ ] **Step 1: Write failing filter tests:** drops non-Latin ("Анна", "陈"), digits, parentheses ("Anna (name)"), single letters, > 20 chars, excluded names; keeps "Jean-Luc", "O'Neil", "Zoë"; folds "José" (weight 9) and "Jose" (weight 3) to one "José"; "Søren"/"Soren" to one; "Jon" and "John" both kept.
- [ ] **Step 2: Run** `pnpm vitest run packages/wordlists/scripts/name-filter.test.ts`. Expected: FAIL. **Implement** `cleanNames`. Run again: PASS.
- [ ] **Step 3: Write `fetch-names.ts`**: SPARQL to `https://query.wikidata.org/sparql` for items with P31 in {Q12308941, Q11879590, Q3409032}, their English label (else P1705 native label in Latin script) and `wikibase:sitelinks` ≥ N (weight = sitelinks); plus `common-forenames-by-country.json` from `sigpwned/popular-names-by-country-dataset` (romanized forms, weight = N so they always pass). User-Agent `letter-rush-wordlist-builder/0.1`. Pass through `cleanNames`, write `{ "entries": [...] }`. Pick N (start 3) so the result lands at 8–10k; record N and the fetch date in `SOURCES.md`.
- [ ] **Step 4: Run** `pnpm --filter @letter-rush/wordlists fetch-names`, read a random 200, add junk to `names-exclude.json`, rerun.
- [ ] **Step 5: Add data tests** to `src/names.test.ts`: 8,000–12,000 entries; contains Israel, Pearl, Rose, Jon, John, Mohammed, Aisha, Priya, Wei, Oluwaseun, Sofía, Björn, Hiroshi, Fatima, Kwame, Ana, Dmitri (adjust only for spelling variants the data really uses, and say so in the report); every entry passes the check's name regex. Run: PASS.
- [ ] **Step 6: Commit** `feat(wordlists): first names from Wikidata and popular-names (CC0)`.

### Task 7: Whole-list rules, SOURCES.md, milestone wrap-up

**Files:**
- Create: `packages/wordlists/src/rules.test.ts`, `packages/wordlists/SOURCES.md`
- Modify: `packages/wordlists/src/check.test.ts` (un-skip), `docs/PLAN.md`

- [ ] **Step 1: Write tests** on the real prepared lists:
  - every 4-of-5 category set: `usableLetters(...).length >= 20`, and `validateSettings({ rounds: 20, ... }, lists)` returns `[]`
  - for each pinned gap, that letter is missing from `usableLetters` for every set containing the category and present for the set without it
  - Israel: banned in Country, valid in Name; Pearl in a P Fruit round, lenient → not the Pear entry
  - Pinapple: strict invalid, lenient → Pineapple; Brazill → Brazil; Tulipp → Tulip; Netherland → Netherlands; Holland banned both modes
  - the gaps reported by `checkWordLists(wordlists).gaps` equal a pinned object (expected: no country gaps; any gaps found in Task 5 listed in the report)
- [ ] **Step 2: Run** `pnpm test`. Fix list data (not tests) until PASS. Un-skip "the real lists have no errors".
- [ ] **Step 3: Write `SOURCES.md`**: per list, source URL, licence (UN list: facts; ISO codes: facts; Wikidata: CC0; popular-names-by-country: CC0; flowers/fruits/animals: hand-curated for this project; emoji: Unicode, assigned by hand), fetch date, cut-off, how to rebuild.
- [ ] **Step 4: Tick** Milestone 2 in `docs/PLAN.md`.
- [ ] **Step 5: Verify:** `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm --filter @letter-rush/wordlists check`. All pass.
- [ ] **Step 6: Commit** `docs: word-list sources; tick M2`. Fast-forward `main` to `m2-wordlists`. Report to the user: coverage table, 10 random entries per list, gaps, any rulings made, "main is ready to push".
