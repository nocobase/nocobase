# @nocobase/typescript7

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.0.2-beta.0

### Patch Changes

- e564cf0: Speed up application builds and type checks with native TypeScript and incremental checking. Keep the TypeScript 6 compiler API available and avoid loading server-only types through browser-facing demo, authentication, and file contracts.
- 404c4c1: Build and typecheck new applications and plugins with native TypeScript 7. The App CLI continues to support applications using TypeScript 6 and the optional compatibility compiler.

## 0.0.1

- Package the native TypeScript compiler for application builds and type checks.
