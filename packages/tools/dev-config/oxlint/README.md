# Oxlint presets

Install `@nocobase/dev-config`, `oxlint`, and `oxlint-tsgolint` as development dependencies alongside the project’s TypeScript and Prettier. Use the catalog versions in a NocoBase workspace. The preset uses native Oxlint React rules for both TypeScript 6 and 7, native TypeScript rules with tsgolint, and small policy rules scoped to client, CLI and test files. Oxlint runs the React Hooks checks with fixed React Compiler options and gating disabled.

The pinned Linux x64 GNU build of Oxlint requires AVX2 and BMI2. For Linux x64 virtual machines, use a CPU model that exposes both features. An older CPU model can terminate Oxlint with `SIGILL` before it reports any lint results.

Create an `oxlint.config.ts` at the package root.

```ts
import { createApplicationConfig } from '@nocobase/dev-config/oxlint';

export default createApplicationConfig({
  ignores: ['storage/**'],
  nodeTestFiles: ['tests/smoke/**/*.test.mjs'],
});
```

Use `oxlint --type-aware --deny-warnings` for `lint` and add `--fix` for `lint:fix`. Both commands accept file and directory arguments. For example, `pnpm lint client/routes.ts` checks one file in a generated application. Prettier still formats the source.

- `createApplicationConfig` scopes React and browser rules to application source, and applies the shadcn/ui exceptions.
- `createNodeLibraryConfig` enables Node globals. `createUniversalLibraryConfig` uses only ECMAScript globals.
- `createClientLibraryConfig` applies React and browser rules and uses Node globals for tooling. Include `...createShadcnRegistryConfig('website')` in `overrides` when that directory contains registry output.
- `rules` augments the shared rules and `overrides` applies file-specific options afterwards. The exported `react` and `node` overrides can be re-scoped to additional client or server entry points.
- `nodeTestFiles` extends the Node test paths, which include `tests/build/**/*.test.mjs` by default. They get Node globals and syntax lint with the Vitest rules disabled. Type-aware rules apply to TypeScript sources and keep the preset's test and tooling exceptions.

Existing ESLint directives for native rules, including `@typescript-eslint`, `react-hooks`, and `react-refresh`, are recognized. Use `nocobase/no-client-env`, `nocobase/no-direct-command-output` or `nocobase/no-partial-clock-fake` to name one of the scoped policy rules. `nocobase/no-partial-clock-fake` refuses, in Vitest test files, `vi.spyOn(Date, 'now')`, assigning `Date.now`, and replacing the global `Date` by assignment, `vi.stubGlobal()` or `Object.defineProperty()`: code that reads the other clock keeps the real time. Fake the whole clock with `vi.useFakeTimers({ toFake: ['Date'] })` and `vi.setSystemTime()` instead. Prettier enforces JavaScript and JSX quote style. Declare extra globals in the relevant configuration override.

Packages using the legacy `@nocobase/dev-config/eslint` export install ESLint and TypeScript 6. The Oxlint preset requires neither the ESLint package nor its plugins.
