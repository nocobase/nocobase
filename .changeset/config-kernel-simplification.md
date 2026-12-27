---
'@nocobase/config': minor
'@nocobase/app-client': minor
'@nocobase/app-server': minor
'@nocobase/app-skills': patch
'@nocobase/app-plugin-config-example': minor
'@nocobase/app-plugin-auth-ldap': patch
'@nocobase/app-template-default': patch
---

Simplify server and client plugin configuration with zero-template declarations, field-aggregated server rules, typed client configuration reads, and a high-level settings route facade.

- Add `envNumber()` in `@nocobase/config` to parse finite floating-point and integer environment variables.
- Add `config` (with `replaces`) on `defineServerPlugin()` and `defineClientPlugin()` so plugins register configuration sections without `templates/` or `nocobase.appConfig`, while keeping existing host templates and `server/config/` overrides backward compatible.
- Support dual-mode host overrides on server sections: a lightweight `defineAppConfig(() => ({ ... }))` merges defaults while keeping plugin rules, and a full `defineAppConfig({ ... })` with rules replaces the plugin factory completely.
- Allow co-locating `default`, `writable`, `readonly`, `apply`, `public`, `secret`, and `env` inside `defineAppConfig({ fields })`, merge top-level and field-level `apply` policies into one map, and change the default `liveMode` from `'subscribe'` to `'read-on-use'`.
- Preserve startup subscription checks for i18n, concurrency, and LDAP. Isolate nested array defaults across factory calls and honor explicit field sensitivity in environment mappings.
- Add `sectionSettings()` in `@nocobase/app-server/config` as a read/write facade for scalar settings routes.
- Add `ClientAppConfig` module augmentation and typed `config.get()` overloads in `@nocobase/app-client`, and silence development warnings on `config.public.get(path, defaultValue)` when a default value is supplied.
- Update plugin policy checks, `app-skills`, and add `@nocobase/app-plugin-config-example` demonstrating the neutral `example` configuration contract end to end.
