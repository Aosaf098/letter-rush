/**
 * Rebuilds data/names.json from two CC0 sources (see SOURCES.md):
 *  - Wikidata given-name items (male, female, unisex) that at least
 *    MIN_PEOPLE people on Wikidata have as their given name (P735),
 *    labelled in English or "mul". Counting people, not Wikipedia pages,
 *    keeps names from outside Europe (Israel, Aisha, Lakshmi).
 *  - sigpwned/popular-names-by-country-dataset: the most popular first
 *    names in 106 countries, romanised.
 * Plus data/names-extra.json, common names from regions Wikidata covers
 * thinly (sub-Saharan Africa, Southeast Asia, Korea, the Pacific), compiled
 * by hand for this project. Then cleans them with cleanNames and
 * data/names-exclude.json.
 * Run: pnpm --filter @letter-rush/wordlists fetch-names
 */
import { readFileSync, writeFileSync } from "node:fs";
import { cleanNames } from "./name-filter";

const MIN_PEOPLE = 40;
const LABEL_BATCH = 400;
const USER_AGENT = "letter-rush-wordlist-builder/0.1 (word game name list)";
const NAME_TYPES = {
  male: "Q12308941",
  female: "Q11879590",
  unisex: "Q3409032",
};
const POPULAR_NAMES_CSV =
  "https://raw.githubusercontent.com/sigpwned/popular-names-by-country-dataset/main/common-forenames-by-country.csv";
const dataFile = (name: string) => new URL(`../data/${name}`, import.meta.url);

type RawName = { name: string; weight: number };

async function fetchText(url: string, accept: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { headers: { Accept: accept, "User-Agent": USER_AGENT } });
    if (response.ok) return response.text();
    if (attempt >= 4) throw new Error(`${url} failed: ${response.status}`);
    console.log(`  ${response.status}, retrying (${attempt})...`);
    await new Promise((resolve) => setTimeout(resolve, 5000 * attempt));
  }
}

async function sparql<T>(query: string): Promise<T[]> {
  const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`;
  const json = JSON.parse(await fetchText(url, "application/sparql-results+json")) as {
    results: { bindings: T[] };
  };
  return json.results.bindings;
}

type Value = { value: string };

async function wikidataNames(type: string): Promise<RawName[]> {
  const counts = await sparql<{ name: Value; c: Value }>(`SELECT ?name (COUNT(?p) AS ?c) WHERE {
    ?p wdt:P735 ?name . ?name wdt:P31 wd:${type} .
  } GROUP BY ?name HAVING(COUNT(?p) >= ${MIN_PEOPLE})`);
  const ids = counts.map((row) => row.name.value.split("/").at(-1) ?? "");
  const weight = new Map(counts.map((row, i) => [ids[i], Number(row.c.value)]));
  const names: RawName[] = [];
  for (let i = 0; i < ids.length; i += LABEL_BATCH) {
    const values = ids
      .slice(i, i + LABEL_BATCH)
      .map((id) => `wd:${id}`)
      .join(" ");
    const rows = await sparql<{ item: Value; itemLabel?: Value }>(`SELECT ?item ?itemLabel WHERE {
      VALUES ?item { ${values} }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". }
    }`);
    for (const row of rows) {
      const id = row.item.value.split("/").at(-1) ?? "";
      names.push({ name: row.itemLabel?.value ?? "", weight: weight.get(id) ?? 0 });
    }
  }
  return names;
}

async function popularNames(): Promise<RawName[]> {
  const lines = (await fetchText(POPULAR_NAMES_CSV, "text/csv")).split(/\r?\n/).slice(1);
  // Last column is the romanised name. Weight 0: a Wikidata spelling wins.
  return lines.filter(Boolean).map((line) => ({ name: line.split(",").at(-1) ?? "", weight: 0 }));
}

const raw: RawName[] = [];
for (const [label, type] of Object.entries(NAME_TYPES)) {
  const names = await wikidataNames(type);
  console.log(`Wikidata ${label}: ${names.length}`);
  raw.push(...names);
}
const popular = await popularNames();
console.log(`Popular names by country: ${popular.length}`);
raw.push(...popular);

const extra = JSON.parse(readFileSync(dataFile("names-extra.json"), "utf8")) as string[];
console.log(`Hand-added names: ${extra.length}`);
raw.push(...extra.map((name) => ({ name, weight: 0 })));

const exclude = JSON.parse(readFileSync(dataFile("names-exclude.json"), "utf8")) as string[];
const entries = cleanNames(raw, exclude);
writeFileSync(dataFile("names.json"), `${JSON.stringify({ entries }, null, 2)}\n`);
console.log(`Wrote ${entries.length} names.`);
