---
name: Format changed files with the repository's Prettier
description: npx prettier may resolve another Prettier than the workspace's and pass locally while CI's Changed files check fails; use pnpm format or pnpm exec prettier.
type: feedback
modified: 2026-12-14
---

`npx prettier --write` in this repository can run a Prettier version other than the workspace's pinned one, so files it wrote still failed the `Changed files` check, which runs `pnpm exec prettier --check` on the changed paths.

**Why:** Fifteen files formatted with `npx prettier` failed `Changed files` in CI.

**How to apply:** Run `pnpm format` (`scripts/format-changed.mjs`) or `pnpm exec prettier --write` on the paths changed against the base branch, then `pnpm exec prettier --check` on the same paths before pushing.
