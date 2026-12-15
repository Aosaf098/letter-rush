# Milestone 0: Repo and tooling — design

Status: approved 2026-12-15; revised 2026-12-15 after CLAUDE.md/PLAN.md
update (app renamed to `apps/app`, web target, 5 categories, server config
from env).

## Intent

Set up an empty but fully wired monorepo so Milestones 1–4 can be built
test-first without touching tooling again. Success is the PLAN.md "done when":
`pnpm test` and `pnpm typecheck` pass, the server answers a health check, and
the Expo app opens in the browser and on a phone in Expo Go.

## Goals

- pnpm workspace with `apps/app`, `apps/server`, `packages/game-core`,
  `packages/wordlists`.
- TypeScript strict everywhere, Vitest, ESLint, Prettier.
- Shared packages importable by both server (Node) and app (Metro, native
  and web).
- Server starts locally, reads its config from environment variables, and
  answers `GET /health`.
- Commands section of `CLAUDE.md` filled in.

## Non-goals

- No game rules, word lists, rooms or screens beyond a placeholder.
- No `RoomDirectory` / `GameRecorder` yet (Milestone 3), no Supabase
  (Milestone 5).
- No design tokens, fonts or DESIGN.md styling on the placeholder screen
  (Milestone 4).
- No CI, no EAS config, no deployment.
- No app unit tests yet (deferred to Milestone 4).

## Anti-goals

- Any rule logic outside `game-core`.
- A build step for shared packages that has to be remembered before running
  the app or server.
- Libraries added without a stated reason.

## Constraints

- Node 24 LTS, pinned with `.nvmrc` (`24`) and `engines.node: ">=24 <25"`.
- pnpm installed globally (`npm i -g pnpm`), version pinned via the root
  `packageManager` field.
- Windows dev machine; scripts must work in PowerShell and Git Bash (no
  POSIX-only shell syntax in package scripts).
- Secrets stay out of the repo: `.env*` git-ignored, `.env.example` committed.

## Approaches considered

1. **Source-exported shared packages + hoisted pnpm (chosen).** `game-core`
   and `wordlists` point `exports` at `src/index.ts`; Metro and `tsx` consume
   TS directly. `.npmrc` `node-linker=hoisted` because Expo/Metro is most
   reliable with a flat `node_modules` in a monorepo.
2. **Built shared packages (tsc/tsup to `dist`).** Cleaner for publishing, but
   adds a watch/build step and stale-build bugs. Nothing is published, so
   no benefit.
3. **Isolated pnpm linker with Metro symlink support.** Stricter dependency
   hygiene, but more Metro configuration and more breakage risk on Windows.

## Decisions

- **Workspace layout:** `pnpm-workspace.yaml` lists `apps/*`, `packages/*`.
  Package names: `@letter-rush/game-core`, `@letter-rush/wordlists`,
  `server`, `app` (so `pnpm --filter server` / `--filter app` work as
  in CLAUDE.md).
- **TypeScript:** root `tsconfig.base.json` with `strict`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` off (Expo
  types fight it), `moduleResolution: "bundler"`. Each package extends it.
  The app extends `expo/tsconfig.base` and adds `strict`.
  `pnpm typecheck` = `pnpm -r typecheck`, each running `tsc --noEmit`.
- **Tests:** root `vitest.config.ts` with `test.projects` covering
  `packages/*` and `apps/server`. Each has one smoke test. `pnpm test` =
  `vitest run`.
- **Lint/format:** ESLint 9 flat config at root with `typescript-eslint`;
  the app uses `eslint-config-expo` (flat). Prettier with a small
  `.prettierrc`; `eslint-config-prettier` to avoid conflicts. Root scripts
  `lint`, `format`, `format:check`.
- **Server config:** `loadConfig(env)` in `src/config.ts` is a pure function
  from an env object to `{ port, allowedOrigins }`. `PORT` defaults to
  `3000`, and an invalid value throws. `ALLOWED_ORIGINS` is comma-separated
  and defaults to `http://localhost:8081` (Expo web dev). Native Expo Go
  clients send no browser Origin, so CORS only affects the website. Supabase
  keys get added in Milestone 5.
- **Server:** Node `http` server with Socket.IO attached.
  `createServer(config)` is exported from `src/server.ts`. It is testable,
  doesn't listen on import, and keeps no module-level state, which matches
  the scale-ready rules. `src/index.ts` calls `loadConfig(process.env)` and
  listens. `GET /health` returns `200 { "ok": true }`. Dev:
  `tsx watch src/index.ts`. Tests start the server on port 0.
- **App:** Expo (latest SDK) with Expo Router, targeting iOS, Android and
  web. The web deps (`react-dom`, `react-native-web`,
  `@expo/metro-runtime`) are installed with `expo install`, and
  `app.json` sets `web.output: "single"` (a static SPA for Vercel, Netlify
  or Cloudflare Pages; this can change in Milestone 6). It's minimal:
  `app/_layout.tsx` and `app/index.tsx` show "Letter Rush" plus the
  category list imported from `@letter-rush/game-core`. That proves the
  workspace link through Metro on both native and web. `metro.config.js`
  uses Expo's default config (SDK 52+ auto-detects monorepos). Scripts:
  `start` (Expo Go) and `web`.
- **game-core placeholder:** exports `CATEGORIES`
  (`["name", "country", "flower", "fruit", "animal"]`, all five the host
  can choose from) and `CATEGORIES_PER_GAME = 4`. Both are spec facts and
  will be kept in Milestone 1. Nothing assumes a fixed set of four.
  **wordlists placeholder:** exports an empty list for each of the five
  categories.
- **Git:** rename `master` → `main`, commit existing docs as the initial
  commit, then work on branch `m0-tooling`, committing after each green step.

## Left to the builder

- Exact dependency versions (latest stable at install time).
- Prettier style details beyond defaults.

## Verification

- `pnpm install`, `pnpm typecheck`, `pnpm test`, `pnpm lint` all pass.
- `pnpm --filter server dev` then `curl localhost:3000/health` → `{"ok":true}`.
- `pnpm --filter app exec expo export --platform web` succeeds (automated
  web build check).
- `pnpm --filter app web` opens the placeholder in a browser, and
  `pnpm --filter app start` shows a QR code the user scans with Expo Go
  (manual steps, user confirms both).
