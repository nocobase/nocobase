---
name: CI tests run without built dist
description: CI's Test job installs and tests without building, so a stale local dist hides type-resolution failures; library sources must import siblings with .js, not .ts.
type: feedback
modified: 2026-12-17
---

CI's Test job runs `pnpm install` and then each package's `test` with no build step, so no workspace package has a `dist`. A workspace `exports` entry whose `types` points at `dist` falls back to its `import` condition, which is the source. Consumer type checks such as `packages/plugins/app-plugin-file/tests/published-types.test.ts` then compile library sources with their own options, without `allowImportingTsExtensions`, and fail with TS5097 on any relative import ending in `.ts`.

**Why:** A backup change passed that test locally because an earlier build had left `packages/libs/backup/dist` in place, and failed in CI. The `.ts` specifiers in `@nocobase/tar` were also copied verbatim into its published declarations.

**How to apply:** Write relative imports in library sources with `.js` extensions, like `@nocobase/db` and `@nocobase/backup`, and keep the workspace `types` entry on the sources. Before trusting a local pass of a consumer type test, move the relevant `dist` directories aside and rerun it.
