---
name: Default template config init changes its dependencies
description: Running `pnpm nocobase config init --dialect sqlite` inside the repository's Default template moves @nocobase/db-sqlite into production dependencies and leaves a config.yml that switches off the reference build; never commit that change.
type: feedback
modified: 2026-12-12
---

To start `packages/templates/app-template-default` locally, `pnpm nocobase config init --dialect sqlite` writes an ignored `config.yml` and also moves `@nocobase/db-sqlite` from `devDependencies` to `dependencies` in the template's `package.json` and the lockfile. While that `config.yml` exists, `pnpm build` runs the application CLI instead of the SQLite reference build and fails with `DATABASE_DRIVER_DEPENDENCY` once the driver is back in `devDependencies`.

**Why:** A commit carrying the moved driver failed review: `tests/scripts/template-framework-alignment.test.mjs` requires Default's production driver list to stay empty, and `scripts/build.mjs` only takes the reference build path without a local configuration.

**How to apply:** After `config init`, restore the template's `package.json` and `pnpm-lock.yaml` before committing and stage files by path, not with `git add -A`. Move `config.yml` aside (outside the repository) before running `pnpm build` for the reference build.
