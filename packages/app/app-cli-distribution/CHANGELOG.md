# @nocobase/app-cli-distribution

## 3.0.0-beta.0

## 0.1.0-beta.5

### Minor Changes

- dd7aa0a: Add branded application CLI onboarding ("Use <App> in agent") for external coding agents through `@nocobase/app-plugin-agents`: support fallback distribution directories in `@nocobase/app-cli-distribution`, add a `userMenuItems` extension point in `@nocobase/app-client`, register the `agents.cli/use` permission, `GET /api/agents/cli/info` route, automatic universal CLI build hook (`afterServerBuild`) with layered `storage/runners/dist` -> `dist/runners` lookup and default `@nocobase/agent-runner` npm pin, account-menu onboarding dialog (agent prompt, manual setup, API key env vars, token regeneration, and admin empty-state guidance), single-source `nocobase.cli` branding and default bundled CLI Skill in `@nocobase/app-template-default`, conflict-free brand derivation in `@nocobase/create-app`, and updated application CLI guidance in `@nocobase/app-skills`.

### Patch Changes

- Updated dependencies [6dfdd78]
- Updated dependencies [9190175]
  - @nocobase/app-server@5.0.0-beta.21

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
