# Word list sources

Where each list in `data/` came from, and its licence. The game rules for
what belongs on each list are in `docs/SPEC.md` ("Answer validity").

| File             | Entries | Source                                                                                              | Licence                            |
| ---------------- | ------- | --------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `countries.json` | 198     | Compiled by hand: UN member states, Palestine, Holy See, England, Scotland, Wales, Northern Ireland | Facts; no licence needed           |
| `flowers.json`   | 177     | Compiled by hand for this project                                                                   | Project's own work                 |
| `fruits.json`    | 147     | Compiled by hand for this project                                                                   | Project's own work                 |
| `animals.json`   | 433     | Compiled by hand for this project                                                                   | Project's own work                 |
| `names.json`     | 10,938  | Wikidata, popular-names-by-country, `names-extra.json` (see below)                                  | CC0 1.0 and the project's own work |

## Countries

- The 193 UN member states, from the UN's member-state list
  (<https://www.un.org/en/about-us/member-states>), minus Israel; plus
  Palestine and the Holy See (UN observer states); plus England, Scotland,
  Wales and Northern Ireland. Names, accepted alternate forms and banned
  names follow `docs/SPEC.md`.
- Codes are ISO 3166-1 alpha-2, and ISO 3166-2 for the UK nations
  (`GB-ENG`, `GB-SCT`, `GB-WLS`, `GB-NIR`). `flag` is set where the flag
  differs from the code: Northern Ireland uses the UK flag (`GB`).
- Country names and codes are facts and are not covered by copyright.

## Flowers, fruits and animals

- Written by hand for Letter Rush: common English names an ordinary player
  would know, following the scope rules in `docs/SPEC.md`. Spellings were
  checked against general knowledge and Wikipedia article titles; no text
  was copied from any source.
- Emoji were assigned by hand following `docs/DESIGN.md` ("Answer
  pictures"). Emoji characters are part of the Unicode Standard.

## Names

Built by `scripts/fetch-names.ts` (run with
`pnpm --filter @letter-rush/wordlists fetch-names`). Last run: 2026-12-15.

1. **Wikidata** (<https://www.wikidata.org>), **CC0 1.0**. Items that are a
   male (Q12308941), female (Q11879590) or unisex (Q3409032) given name,
   kept when at least 40 people on Wikidata have that given name
   (property P735). The English label is used, or the multilingual
   ("mul") label when there is no English one. Counting people rather than
   Wikipedia pages keeps names from outside Europe.
2. **popular-names-by-country-dataset** by sigpwned
   (<https://github.com/sigpwned/popular-names-by-country-dataset>),
   **CC0 1.0**. File `common-forenames-by-country.csv`: the most popular
   first names in 106 countries, romanised.
3. **`data/names-extra.json`**, compiled by hand for this project: about 250
   common first names from regions both sources cover thinly (sub-Saharan
   Africa, Southeast Asia, Korea and the Pacific).

The script then cleans the names (`scripts/name-filter.ts`):

- Keeps names in Latin script (with any accents) only.
- Keeps names of 2 to 20 characters.
- Keeps names that start with a capital and have no two capitals in a row.
- Removes the names in `data/names-exclude.json` (junk found by review).
- Keeps one spelling per comparison key, choosing the one with the most
  people on Wikidata ("José" and "Jose" are one answer anyway).

To change the names list, edit `names-extra.json` or `names-exclude.json`
and rerun the script. Then run `pnpm --filter @letter-rush/wordlists check`
and `pnpm test`.

## Checking the lists

`pnpm --filter @letter-rush/wordlists check` reports:

- the entry count per category, and the count per letter in each category
- letters with no answers
- pairs of entries one typo apart
- errors: duplicates, bad entries or emoji, banned names that are also
  valid, country count and code problems, and category sets with fewer
  than 20 usable letters

`pnpm test` fails if there are any errors.
