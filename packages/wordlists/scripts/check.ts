/**
 * Prints the word-list check: errors, gaps, a per-letter coverage table and
 * near pairs. Exits 1 when there are errors.
 * Run: pnpm --filter @letter-rush/wordlists check
 */
import { CATEGORIES, ROUND_LETTERS } from "@letter-rush/game-core";
import { checkWordLists } from "../src/check";
import { wordlists } from "../src/index";

const report = checkWordLists(wordlists);
const pad = (text: string | number, width: number) => String(text).padStart(width);

console.log("Entries per category:");
for (const c of CATEGORIES) console.log(`  ${c.padEnd(8)} ${wordlists[c].entries.length}`);

console.log("\nForms per letter (alternates counted under their own letter):");
console.log(`  ${"".padEnd(3)}${CATEGORIES.map((c) => pad(c, 9)).join("")}`);
for (const letter of ROUND_LETTERS) {
  const row = CATEGORIES.map((c) => pad(report.coverage[c][letter] ?? 0, 9)).join("");
  console.log(`  ${letter.padEnd(3)}${row}`);
}

console.log("\nGaps (letters with no answers):");
for (const c of CATEGORIES) {
  console.log(`  ${c.padEnd(8)} ${report.gaps[c].join(", ") || "none"}`);
}

console.log(
  "\nNear pairs (same first letter, one typo apart: a lenient typo between them is ambiguous):",
);
for (const c of CATEGORIES) {
  const pairs = report.nearPairs[c];
  if (c === "name") continue;
  const shown = pairs.slice(0, 30).map(([a, b]) => `${a}/${b}`);
  console.log(`  ${c.padEnd(8)} ${pairs.length}${shown.length ? `: ${shown.join(", ")}` : ""}`);
}

if (report.errors.length > 0) {
  console.log(`\n${report.errors.length} error(s):`);
  for (const error of report.errors) console.log(`  - ${error}`);
  process.exitCode = 1;
} else {
  console.log("\nNo errors.");
}
