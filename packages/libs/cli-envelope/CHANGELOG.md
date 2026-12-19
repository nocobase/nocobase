# @nocobase/cli-envelope

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.1

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.1.0-beta.0

### Minor Changes

- 9f75a27: A new package holding the JSON document every NocoBase command-line tool prints under `--json` — `{ schemaVersion: 1, ok, command, status, result | error, warnings }` — with `commandSuccessJson` and `commandFailureJson` to build it, `isCommandEnvelope` to recognise it, and `formatCommandLine` and `renderSuggestion` to write a suggestion's `{ command, args }` as one line a person can paste. `@nocobase/cli-envelope/node-guard` is the Node.js version check a tool's `bin/run.js` runs before loading anything else, as plain JavaScript with no imports: `isSupportedNodeVersion`, `unsupportedNodeVersionOutput`, which answers `--json` with the same document under `NODE_UNSUPPORTED` and names the command from the arguments before the first flag unless the tool names one, and `exitWhenFlushed`, which exits only once stdout and stderr have drained. `@nocobase/app-cli`, `@nocobase/app-installer`, `@nocobase/create-app` and `@nocobase/create-plugin` build their documents with it instead of each keeping a copy.

## 0.0.1

Initial version.
