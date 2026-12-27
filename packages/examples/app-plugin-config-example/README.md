# `@nocobase/app-plugin-config-example`

End-to-end system configuration example plugin for NocoBase 3 using a neutral `example` section with zero custom business tables and zero host configuration templates.

## What It Demonstrates

1. **Field-aggregated server configuration (`server/config.ts`)**: `defineExampleConfig()` co-locates defaults, writability, apply modes, public visibility, secrets, and environment mappings under `fields`, pairs `dynamicEntries` (`providers.*`) with `local` and `http` `defineConfigVariant()` schemas, and uses the default `read-on-use` live mode.
2. **Zero-template dual-side plugin config (`server/plugin.ts`, `client/plugin.ts`)**: Declares `config: { example: exampleConfig }` on `defineServerPlugin()` and `config: { example: defaultExampleClientConfig }` on `defineClientPlugin()` without `nocobase.appConfig` or `templates/`. Applications only create `server/config/example.ts` or `client/config/example.ts` when overriding defaults or code hooks.
3. **High-level settings facade & named entries (`server/provider.ts`, `server/routes.ts`)**: Reads fresh configuration on demand (`read-on-use`), exposes `/example/settings`, `/example/providers/:name`, and `/example/preview` using `sectionSettings()`, `namedEntryConfig()`, and `findConfigReferences()`, and degrades cleanly to read-only when `config.store.type` is `none`.
4. **Type-safe client configuration (`client/config.ts`, `client/public-config.ts`, `client/service-provider.ts`)**: Augments `ClientAppConfig` and `PublicAppConfig`, merges plugin defaults below host `client/config/` and server `client.*` values, supports a customizable `formatTitle` code hook, and renders a System Settings page at `/settings/example`.
5. **Configuration store migration (`database/migrations/202702010001_migrate_example_store.ts`)**: Renames `example.limit` to `example.pageSize` and seeds `example.enabled` in `configEntries` without creating custom tables.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-config-example check
```
