# @nocobase/app-plugin-config-example

## 3.0.0-beta.2

### Patch Changes

- 0760761: The settings page is built from the standard page, tab and form components, with a label on every field.
- 7e7f5c4: Return only the provider origin in example settings so that URL credentials remain private.
- Updated dependencies [0760761]
- Updated dependencies [4b3b8b2]
- Updated dependencies [0760761]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-plugin-authentication@3.0.0-beta.7
  - @nocobase/app-client@4.0.0-beta.30
  - @nocobase/app-plugin-config@3.0.0-beta.6
  - @nocobase/app-plugin-authorization@3.0.0-beta.6

## 3.0.0-beta.1

### Minor Changes

- 820f016: Simplify server and client plugin configuration with zero-template declarations, field-aggregated server rules, typed client configuration reads, and a high-level settings route facade.

  - Add `envNumber()` in `@nocobase/config` to parse finite floating-point and integer environment variables.
  - Add `config` (with `replaces`) on `defineServerPlugin()` and `defineClientPlugin()` so plugins register configuration sections without `templates/` or `nocobase.appConfig`, while keeping existing host templates and `server/config/` overrides backward compatible.
  - Support dual-mode host overrides on server sections: a lightweight `defineAppConfig(() => ({ ... }))` merges defaults while keeping plugin rules, and a full `defineAppConfig({ ... })` with rules replaces the plugin factory completely.
  - Allow co-locating `default`, `writable`, `readonly`, `apply`, `public`, `secret`, and `env` inside `defineAppConfig({ fields })`, merge top-level and field-level `apply` policies into one map, and change the default `liveMode` from `'subscribe'` to `'read-on-use'`.
  - Preserve startup subscription checks for i18n, concurrency, and LDAP. Isolate nested array defaults across factory calls and honor explicit field sensitivity in environment mappings.
  - Add `sectionSettings()` in `@nocobase/app-server/config` as a read/write facade for scalar settings routes.
  - Add `ClientAppConfig` module augmentation and typed `config.get()` overloads in `@nocobase/app-client`, and silence development warnings on `config.public.get(path, defaultValue)` when a default value is supplied.
  - Update plugin policy checks, `app-skills`, and add `@nocobase/app-plugin-config-example` demonstrating the neutral `example` configuration contract end to end.

### Patch Changes

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- Updated dependencies [0b6afc3]
- Updated dependencies [95224fb]
- Updated dependencies [820f016]
- Updated dependencies [65b6632]
- Updated dependencies [6ee5d95]
- Updated dependencies [e1c7a62]
- Updated dependencies [e9fb740]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [ceeebd2]
- Updated dependencies [fc6a48b]
- Updated dependencies [fe92a09]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/app-plugin-config@3.0.0-beta.6
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3

## 3.0.0-beta.0

- Initial end-to-end configuration example plugin demonstrating zero-template server and client plugin configuration, field-aggregated `defineAppConfig`, `sectionSettings`, named provider variants, `ClientAppConfig` typing, and configuration store migrations.
