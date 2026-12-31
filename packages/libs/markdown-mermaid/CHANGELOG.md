# @nocobase/markdown-mermaid

## 3.0.0-beta.2

### Patch Changes

- 2bab457: Use DOMPurify 3.5.0 when building Mermaid diagrams in the workspace.

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.3

### Patch Changes

- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.

## 0.1.0-beta.2

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.1.0-beta.1

### Patch Changes

- a6758ec: Point published package repository metadata to nocobase/nocobase while preserving each package's monorepo directory.

## 0.1.0-beta.0

### Minor Changes

- 37c8d20: Add `@nocobase/markdown-mermaid`: Mermaid diagrams for fenced `mermaid` code blocks rendered with React Markdown. Mermaid is loaded lazily on the first diagram, runs with strict security, and follows the page's light or dark theme; a block that fails to parse falls back to its source.

## 0.0.1

Initial version.
