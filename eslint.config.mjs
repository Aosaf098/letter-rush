import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import expoConfig from "eslint-config-expo/flat.js";
import prettierConfig from "eslint-config-prettier";
import tseslint from "typescript-eslint";

const APP = "apps/app";

// eslint-config-expo is written for an app at the repo root. Scope every entry to apps/app.
const inApp = (pattern) => `${APP}/${pattern}`;
const isIgnoreOnly = (entry) =>
  Object.keys(entry).every((key) => key === "ignores" || key === "name");

const expoForApp = expoConfig.map((entry) =>
  // An entry with only `ignores` is a global ignore; adding `files` would disable it.
  isIgnoreOnly(entry)
    ? { ...entry, ignores: entry.ignores.map(inApp) }
    : {
        ...entry,
        files: entry.files ? entry.files.map(inApp) : [inApp("**/*.{js,jsx,ts,tsx,mjs,cjs}")],
      },
);

export default defineConfig([
  globalIgnores([
    "**/node_modules/",
    "**/.expo/",
    "**/dist/",
    "graphify-out/",
    ".superpowers/",
    "docs/",
  ]),
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  ...expoForApp,
  prettierConfig,
]);
