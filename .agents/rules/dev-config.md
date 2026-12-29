# Shared Development Configuration and Package Publishing

Read this before creating a package, changing its tsconfig, ESLint, Prettier, Vitest or Vite configuration, changing dependencies, or preparing a package for publishing.

## Selecting and Using Shared Development Configuration

All new packages must use `@nocobase/dev-config` by default. Do not copy a complete tsconfig, ESLint, Prettier, Vitest, or Vite configuration from an existing package. See `packages/tools/dev-config/README.md` for the full English documentation; each configuration directory also has its own README.

### Selecting a TypeScript Preset

First determine the runtime environment, then whether the package emits declaration files:

| Scenario                                                          | `extends`                                           |
| ----------------------------------------------------------------- | --------------------------------------------------- |
| Minimal shared strict rules only                                  | `@nocobase/dev-config/tsconfig/base.json`           |
| Browser or React application with no emit                         | `@nocobase/dev-config/tsconfig/client.json`         |
| Browser or React library that emits `.d.ts`                       | `@nocobase/dev-config/tsconfig/client-library.json` |
| Node server application                                           | `@nocobase/dev-config/tsconfig/server.json`         |
| Node library that emits `.d.ts`                                   | `@nocobase/dev-config/tsconfig/server-library.json` |
| Node tooling such as Vite, Vitest, or build scripts, with no emit | `@nocobase/dev-config/tsconfig/node-tooling.json`   |

A hybrid Node/DOM package such as `app-host` should use `server-library` and add the DOM library locally. Keep the package-specific `include`, `exclude`, `paths`, `rootDir`, `outDir`, `tsBuildInfoFile`, and special `types` settings in the consuming package because they depend on its directory layout.

### Workspace TypeScript Build

`pnpm build` compiles framework packages through a single native TypeScript 7 build and then generates database manifests, bundles assets, and runs application and documentation builds. `pnpm quality:build` adds the extra test and tooling projects to that compiler invocation. `pnpm typecheck` can also run on a cold checkout. Its source projects emit the declarations required by their references before the no-emit checks run.

`pnpm build:references` regenerates the solution configurations and checks the graph. Package references come from workspace dependencies in `package.json` and compiler inputs come from each package's existing build and typecheck scripts and tsconfigs. Declare every imported workspace dependency and include all local files in the emitting config. The real build checks that composite projects have a complete input list. Build hooks that add package assets after compilation run from `pnpm build` or `pnpm quality:build`.

For a compiler-only incremental run, use `pnpm exec tsc -b tsconfig.workspace.json tsconfig.workspace-check.json --builders 4 --checkers 1` after generating the solutions. The build metadata lives in each package's `node_modules/.cache/nocobase-tsc`. CI can cache it alongside the corresponding `dist` outputs. To reuse a compatible cache across commits, keep the toolchain, dependency metadata, and build scope in the cache prefix, and set restored build info timestamps older than checkout inputs so TypeScript checks their content. `pnpm pack:check` rejects archives containing a build info file or generated project config. Per-package build and typecheck commands also serve vendored workspaces and generated apps.

### Oxlint, ESLint, Prettier, Vitest, and Vite

- Framework packages use a thin `oxlint.config.ts` with the Node or client library preset from `@nocobase/dev-config/oxlint`. Application templates use `createApplicationConfig`. Run `pnpm lint <paths>` or `pnpm lint:fix <paths>` for a scoped check. See the [Oxlint preset](../../packages/tools/dev-config/oxlint/README.md).
- For packages using ESLint, use a thin `eslint.config.js`. Node libraries call `createNodeLibraryConfig`, browser libraries call `createClientLibraryConfig`, and applications call `createApplicationConfig`.
- A package may add precise `ignores` or documented, narrowly scoped rule exceptions. Do not disable type-aware linting across an entire package merely to complete a migration.
- Inherit Prettier through `"prettier": "@nocobase/dev-config/prettier"` in `package.json`.
- Prefer `pnpm fix` after editing code. It runs the package’s linter with `--fix` before Prettier `--write`. `pnpm format:check` is a read-only incremental check.
- Node tests use `createNodeVitestConfig`. React/jsdom tests use `createReactVitestConfig`. The React preset already installs jest-dom matchers and Testing Library cleanup.
- Application Vite configurations use `createAppViteConfig`. Keep proxy settings and aliases local.
- Keep Playwright configuration package-local for now; there is no shared Playwright preset.

### Dependencies and Runtime

- Use `catalog:` entries from `pnpm-workspace.yaml` for shared critical dependencies such as TypeScript, ESLint, Prettier, Vitest, Vite, React, Tailwind, and Testing Library.
- Continue to use `workspace:` for internal NocoBase packages. A peer dependency may retain an explicit version range when it intentionally supports a wider range than the workspace version.
- After changing dependencies, run `CI=true pnpm install --no-frozen-lockfile` and commit the synchronized lockfile. CI uses a frozen lockfile.
- Node runtime, server, and tooling packages declare Node `>=24.0.0`. A browser-only runtime must not declare a Node runtime requirement merely because its development tooling uses Node.

### Package Publishing

Every package under `packages/` is published to npm, so none of them set `private: true`, with one exception: `@nocobase/app-plugin-user-sync-example` is private and never published. `scripts/pack-check.mjs` names that package by directory and name, checks it against every other rule, and leaves it out of what is packed and published. Root `pnpm pack:check` automatically discovers every package in that directory and rejects any other private package, incomplete publish metadata, missing or stale changelogs, invalid tarballs, unresolved workspace protocols, and broken export or declaration metadata.

A new package therefore starts at version `3.0.0-beta.0`, with a matching `## 3.0.0-beta.0` heading in its `CHANGELOG.md`, sets `publishConfig.access` to `"public"` — scoped packages default to restricted and would otherwise fail to publish — and declares `files`. Without `files` the package ships its sources, tests, and configs; libraries ship `dist` alone, while template packages that users are meant to read and edit ship their sources instead.

Every package under `packages/` is on the NocoBase 3 version line, 3.0.0 or above; a prerelease of 3.0.0 such as `3.0.0-beta.1` counts. `pnpm versions:check` (`scripts/check-package-versions.mjs`) enforces it in `pnpm check`, the PR check and V3 Release, where every job that versions Pro also runs it on Pro's public packages, and prints the fix for a package below it. `3.0.0-beta.0` is never published: a beta release turns it into `3.0.0-beta.1`, the line the workspace is on, and a stable release into `3.0.0`. `pnpm plugin:create` already starts a plugin there. A package below 3.0.0, such as one created at `0.0.1` before this rule, moves to `3.0.0-beta.0` with that heading and a `patch` changeset for itself and every package that lists it in `dependencies` or `peerDependencies`, as #12279 did for the whole workspace.

Every package keeps a `CHANGELOG.md` in the repository but does not list it in `files`. `pack:check` reads the repository file — it must exist, start with `# <package name>` and include the current version — and the GitHub Release links each package's changelog there. Nothing reads a changelog from an installed package, and the file grows with every release, so publishing it only makes every tarball larger. `pack:check` rejects a package whose `files` lists `CHANGELOG.md`.

"Libraries ship `dist` alone" is stricter than it sounds, and `pack:check` now enforces it: a package that publishes `dist` must not also publish `database` or `server`. A plugin with `nocobase.ejectable` in its manifest may publish `server` beside `dist`, for `nocobase plugin eject` to copy, but never `database`; see [Ejectable units](plugin-development.md#ejectable-units). Plugins now declare an explicit `baseDir` for `database/migrations` and `database/seeds`. Earlier runtimes tried the package directory before `dist`, so publishing both handed installed applications TypeScript sources — and Node refuses to strip types from a file under `node_modules`. `@nocobase/app-plugin-ai-employee` shipped this way and failed every application start with `Stripping types is currently unsupported for files under node_modules`, while every development checkout kept working, because a workspace link resolves the same sources outside `node_modules`. Templates are unaffected: they publish their sources instead of a `dist`, so there is nothing to shadow.

Check npm before settling on a package name. A name the v2 line still publishes under is off limits — `@nocobase/database` is releasing `3.0.0-alpha` versions as this is written, so `@nocobase/db` is the v3 database package.

A name whose v2 releases have stopped may be reused, provided every version v3 publishes sorts above the last one published under the old name. `@nocobase/app-server` is the case to reason from: the abandoned package ends at `0.11.1-alpha.5`, so the v3 package starts at `1.0.0-beta.0` rather than continuing the `0.1.0-beta` line it had while it was called `@nocobase/app-server-kit`. Note that `0.1.0` sorts below `0.11.1`, which is exactly the mistake this rule exists to catch. Confirm the old package is genuinely dormant before taking its name; a name still in use cannot be claimed this way at any version.
