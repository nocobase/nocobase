# @nocobase/app-plugin-template-print

## 3.0.0-beta.2

### Patch Changes

- 3323f60: Enable server plugins to inspect and render DOCX templates with built-in and custom formatters and use the service for example invoices.
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
  - @nocobase/app-server@5.0.0-beta.26

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.0.2-beta.4

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.

## 0.0.2-beta.3

### Patch Changes

- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.

## 0.0.2-beta.2

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.0.2-beta.1

### Patch Changes

- a6758ec: Point published package repository metadata to nocobase/nocobase while preserving each package's monorepo directory.

## 0.0.2-beta.0

### Patch Changes

- b569461: Add a Skill-only template printing plugin that guides NocoBase 3 application implementations, including dependency selection, authorized data loading, Office image processing, and PDF verification.

## 0.0.1

### Patch Changes

- Add an App-facing template printing Skill with implementation guidance, core rendering examples, and Office/PDF regression scenarios.
