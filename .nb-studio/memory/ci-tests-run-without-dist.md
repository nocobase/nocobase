---
name: CI tests run without built dist
description: "CI's Test job tests without building, so a stale local dist hides type-resolution failures; libraries run from source by Node keep .ts import paths."
type: feedback
modified: 2026-12-17
---

CI's Test job runs `pnpm install` and then each package's `test` with no build step, so no workspace package has a `dist`. A workspace `exports` entry whose `types` points at `dist` falls back to its `import` condition, which is the source. Consumer type checks such as `packages/plugins/app-plugin-file/tests/published-types.test.ts` then compile library sources with their own compiler options.

**Why:** A backup change passed that test locally only because an earlier build had left `packages/libs/backup/dist` in place, and failed in CI with TS5097 on the `.ts` import paths of `@nocobase/tar`. Rewriting those paths to `.js` broke the deployment build instead: `@nocobase/app-cli` runs `@nocobase/tar` from source under Node's type stripping, which does not map `.js` to `.ts`.

**How to apply:** Keep `.ts` import paths in libraries that Node runs from source, and let a consumer type check that links workspace packages enable `allowImportingTsExtensions`; published declarations may keep `.ts` paths, which TypeScript accepts in `.d.ts` files. Before trusting a local pass of such a test, delete the relevant `dist` directories and rerun it.
