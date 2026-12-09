# @nocobase/app-cli-distribution

## 0.1.0-beta.4

### Minor Changes

- 10b7ca8: Allow applications to mount the CLI distribution manifest, platform resolution, and archive download endpoints individually with their existing authorization and response formats.

### Patch Changes

- Updated dependencies [c48fc3c]
  - @nocobase/app-server@5.0.0-beta.17

## 0.1.0-beta.3

### Minor Changes

- 049ce37: Support configurable CLI distribution paths and package installed Node.js CLI products with `nocobase cli build --package`.

### Patch Changes

- Updated dependencies [049ce37]
- Updated dependencies [246e624]
- Updated dependencies [d42346c]
- Updated dependencies [b2eb716]
  - @nocobase/agent-protocol@0.1.0-beta.27
  - @nocobase/app-cli-client@0.1.0-beta.31
  - @nocobase/app-server@5.0.0-beta.16

## 0.1.0-beta.2

### Patch Changes

- 88bb385: Follow same-origin redirects when resolving and downloading CLI and runner packages with an installation token.
- Updated dependencies [188e419]
  - @nocobase/agent-protocol@0.1.0-beta.22
  - @nocobase/app-cli-client@0.1.0-beta.25

## 0.1.0-beta.1

### Patch Changes

- 3112daa: Add a separate public CLI installation entry without token or Runner extensions. Preserve the original protected installer and Agents script byte for byte; existing profile-based CLI updates can consume public artifact endpoints unchanged.
- Updated dependencies [3112daa]
- Updated dependencies [3112daa]
- Updated dependencies [3112daa]
  - @nocobase/app-cli-client@0.1.0-beta.22
  - @nocobase/app-server@5.0.0-beta.6

## 0.1.0-beta.0

### Minor Changes

- fb306c9: Expose composable server-side CLI distribution without registering Agents, while preserving existing Agents download credentials and installation protocols.

### Patch Changes

- @nocobase/app-server@5.0.0-beta.5

## 0.0.1

- Initial package for composable server-side CLI distribution.
