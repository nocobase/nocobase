# Plugin Configuration

Use Server configuration for deployment values, typed Client factory options for composition choices, and settings resources and separate APIs for administrator-managed business data. A Client plugin declaration has no `config` contribution. The application owns composition and configuration files; a plugin exports its configuration factory and documents the section under which the application registers it.

## Define defaults, environment mappings and validation

The complete [reading-list configuration factory](../assets/testing-example/server/config.ts) exports `defineReadingListConfig()` and `ReadingListConfig`. Its `defineAppConfig()` declaration sets `pageSize: 20`, maps `READING_LIST_PAGE_SIZE` through `envInteger('pageSize')`, validates an integer from 1 through 100, and publishes only `pageSize` to the browser. `READING_LIST_INTEGRATION_KEY` maps to an optional string marked `secret: true`; it illustrates a private deployment value and is not needed by the reading-list service.

Keep paths in `env`, `public` and validation errors relative to the section: `pageSize`, not `readingList.pageSize`. The application supplies the `readingList` section name. Validation receives the merged value, which originates in user input even though the callback is typed. Report issues with `context.error()` or `context.warning()`; validate without network calls or writes, because validation also runs during reload and configuration checks. Never include secret values in issue messages.

Document section-relative dotted paths in the top-level `fields` option of `defineAppConfig`. For example, add `fields: { pageSize: { description: 'Items per page', examples: [10, 20] } }` alongside `defaults`. For a field with fixed choices, add an `enum` array. These are manifest hints. Keep validation in `validate` and secrets out of the metadata. After registration, inspect `sections.readingList.knownPaths` with `pnpm nocobase config manifest --section readingList`.

If a scalar looks like a secret because of its name or a parent name, declare the exact field with `secret: false`, as in `fields: { 'emailAndPassword.autoSignIn': { type: 'boolean', secret: false } }`. This lets administrators see the value and its full path. It grants no write access and adds nothing to the browser's public configuration. Explicit secret rules, including those from environment mappings, still take precedence. Credentials in connection strings remain protected.

Mark an optional environment mapping with `required: false` when it has no code default; otherwise the build's variables manifest can require deployment to supply it. `APP_CONFIG_NODE_ID` is optional because the configuration plugin generates an instance ID when it is unset. Leave it unset to use that generated ID.

Publish the factory through a documented package export, such as `@example/app-plugin-reading-list/config`. Its consumer is the application's Server composition; importing it must not start a service or read process-wide environment variables. The example [manifest](../assets/testing-example/package.json) shows the source export, while a release must also have the corresponding compiled export and declaration files described in [package contracts](plugin-foundation.md).

For application-owned Concurrency, Jobs and Queue sections, follow the [strict backend configuration and migration guide](backends-configuration.md). Named entries belong under `backends`; validation must inspect the merged user configuration, not only new factory defaults.

## Register the factory in the application

Declare `requiredConfigSections: ['readingList']` on `defineServerPlugin()` when the plugin needs its factory. A ServiceProvider class can also declare `static readonly requiredConfigSections = ['readingList']`. Run `pnpm nocobase config check --json` to find missing registrations before startup. A `config-section-missing` finding names the plugin and section. Register the factory in `server/config/index.ts` even if the deployment already supplies values for that section.

Add the section to the application's existing `defaultAppConfigs()` map and register the Server plugin separately. The complete fixture's [runtime](../assets/testing-example/tests/fixtures/app/server/runtime.ts) shows both steps together with authentication, authorization and database prerequisites. In a generated application, preserve its other sections and its normal configuration-file loading:

```ts
// App server/config/reading-list.ts
import { defineReadingListConfig } from '@example/app-plugin-reading-list/config';

export default defineReadingListConfig();
```

Merge `readingList` into the existing aggregator; this abbreviated map shows only the new entry:

```ts
import { defaultAppConfigs } from '@nocobase/app-server/config';

import readingList from './reading-list.js';

export default defaultAppConfigs({ readingList });
```

With the standard runtime, section defaults are the fallback, configuration-file values override defaults, and declared environment values override the file. For example, a file setting `readingList.pageSize` to `30` and `READING_LIST_PAGE_SIZE=10` resolve to `10`. A value of `0` fails startup validation. Environment mappings are explicit: a similarly named environment variable has no effect unless declared or loaded by another application configuration source.

The [Server provider](../assets/testing-example/server/provider.ts) reads `app.config.get<ReadingListConfig>('readingList')` when constructing its service. It does not store deployment state in the static plugin declaration. The example service captures `pageSize` at construction; a runtime configuration change requires recreating the application/service unless the plugin deliberately implements live reconfiguration.

## Publish a minimal browser contract

`public: ['pageSize']` means the Server runtime may serialize that field into public configuration. The `integrationKey` remains Server-only because it is absent from `public`; marking a variable `secret` is metadata, not a substitute for the public-field allowlist. Do not return the whole configuration section from an API.

The Client entry imports a module that augments `PublicAppConfig`, so downstream application code receives the contract through the public import:

```ts
// Plugin client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    readingList: { pageSize?: number };
  }
}

export function readingListPageSize(app: Pick<ClientApplication, 'config'>): number {
  return app.config.public.get('readingList.pageSize', 20);
}
```

Read Server-published fields through `app.config.public.get()`. `app.config.get()` reads Client-owned configuration and does not return them. Keep the public contract's fields optional because a Server may not publish a value. Public values are visible to the browser and cannot establish authorization; the [protected route](../assets/testing-example/server/routes.ts) checks the current authenticated user's permission independently.

## Verify the configuration boundary

The executable [Server configuration tests](../assets/testing-example/tests/server/config.test.ts) start the registered plugin, prove environment-over-file precedence, inspect the public projection for secret exclusion, and reject an invalid final value. The [Client configuration test](../assets/testing-example/tests/client/public-config.test.tsx) verifies the typed accessor against a runtime public payload. Run them with the [complete example's validation command](testing-example.md#run-the-example-checks).

Configuration and registration are separate contracts. A plugin being registered does not automatically install its exported configuration factory, and a valid configuration does not prove the plugin is enabled. Document both in the plugin's App-facing Skill; keep interactive administration in [settings resources and APIs](system-settings.md).

### Check CLI writes from the App root

Inspect the source and revisions with `pnpm nocobase config get logging.level --explain --json`. Both `set` and `unset` default to `--target auto`. Writable, unlocked paths go to the enabled store, other paths go to the deployment YAML, and a disabled store routes all paths to the file. Split mixed batches (`CONFIG_MIXED_TARGET`). Pin `--target store` to require a runtime override or reset, or `--target file` to edit the deployment baseline.

Preview one input format at a time. For secrets, `--from-env key=ENV_NAME` reads the variable's value once. Use `--json-value` for arrays or objects. Store object writes are limited to patterns listed under `dynamicEntries` in the configuration manifest. Declare the matching `variants` rule, writable leaf paths and wildcard secret paths together. Validate required fields in the section validator. Each named entry can be replaced or reset as a unit. Other maps require the file target. Supply a JSON batch as a dotted-path object or an array of `{ "path": "logging.level", "value": "debug" }` entries with either `--from-file` or `--stdin`.

```bash
pnpm nocobase config set logging.level=debug --target auto --dry-run --fail-on-shadowed
pnpm nocobase config set --from-env readingList.integrationKey=INTEGRATION_KEY --target file --dry-run
pnpm nocobase config set --json-value 'config.locked=["logging.level"]' --target file --dry-run
pnpm nocobase config set --from-file patch.json --dry-run
pnpm nocobase config set --stdin --dry-run < patch.json
```

Use `--fail-on-shadowed` with `set` or `unset` to exit 2 (`CONFIG_SHADOWED`) when a higher layer wins. Without `--dry-run`, the edit may already be saved. Check `config get --explain` and run `pnpm nocobase config check` after writing. For the full workflow, see `references/cli.md` in `nocobase-app-development`.

## Consume application-owned concurrency

The @nocobase/app-plugin-concurrency plugin owns its service contract, original Token, Provider, named configuration and pure configuration factory. Import its Server definition and Token from /server, and defineConcurrencyConfig from /config; register both explicitly in the application. Default includes the plugin with a process-local Mutex configuration. Follow its packaged nocobase-app-plugin-concurrency Skill for consumption, lifecycle, renewable lease durations (local Mutex validates but ignores ttl), no-argument runners and public instance extensions. These APIs do not belong to app-server. Follow [commercial dependency access](registration.md#required-commercial-dependencies) when the target App needs this backend. Commercial Redis integration belongs to @nocobase/app-plugin-concurrency-redis, which imports the OSS owner's Token rather than declaring another one.

## Runtime writes and effective configuration

Only the `client` and default language settings have a shared page, System settings › Interface and appearance from `@nocobase/app-plugin-config`. A plugin whose settings an administrator changes at runtime serves its own settings routes, page and permission, and calls `app.config.update()` from them. Map `toApiError(error)` into the route's `onError` and use `requestRestart()` for settings that wait for a restart. Follow `references/settings-routes.md` in the `nocobase-app-plugin-config` Skill.

Call `app.config.status()` to read the store revision. Pass that revision as `expectedRevision` to `app.config.update([{ op: 'set', path: 'logging.level', value: 'debug' }], { expectedRevision })`. The runtime accepts existing writable leaves. To support a first write without a default, list the exact scalar path in `writable`, declare its editor type in `fields` and validate the merged value. An unset item appears with a null value. Wildcards grant no right to create new entries. A deployment can further lock paths or own them through environment variables. Use `dryRun: true` to validate and see the proposed apply modes, and `{ op: 'unset', path }` to remove an override and reveal the deployment value or default. Refresh the revision before retrying a conflict. Configuration output uses `[redacted]` for secrets and treats that value as a request to leave a setting alone.

Read writable configuration in `boot()` or later. The database provider completes its startup migrations and the application loads the store before business providers boot. Reading a writable section in `register()` can capture the pre-store value and emits a startup warning. For live values, subscribe in `boot()` and unsubscribe in `shutdown()`. Consume the effective change delivered to the listener. A listener runs inside the serialized configuration queue, so calling `reload()`, `update()` or `attachStore()` from it is rejected and reported as a failed subscriber. A `read-on-use` setting reads from `get()` during the operation and needs a test showing an actual behavior change after `update()`. Restart is the default apply mode. `desired()` reports the redacted requested configuration and `status()` lists paths waiting for restart. `reload()` reports only the namespaces whose live values took effect.

Logging level updates change existing and future loggers. A Host policy with an explicit level takes precedence and the update reports `hostedPolicy` in `shadowed`. Concurrency's default backend can change for new lookups. Existing managers and locks keep their original backend, so switch the default only where callers can move between those lock domains. The Default template keeps concurrency backend options under deployment control.

The runtime's bootstrap `config` section selects `store.type` with `database` (default when `@nocobase/app-plugin-config` is registered and the application has a default database connection), any other store backend registered in `configStoreRegistryToken`, or `none`, and accepts a deployment-owned `locked` list, `notifier.adapter`, `sync.pollIntervalMs` (`APP_CONFIG_SYNC_POLL_MS`, 30000 by default, 0 turns it off) and `node.id` (`APP_CONFIG_NODE_ID`). The Default template registers `@nocobase/app-plugin-config`, which registers the `database` store in `configStoreRegistryToken`, stores values on the default connection, seals sensitive entries with the secrets service, serves the read-only `GET /api/config` and `GET /api/config/status`, and records each instance in its `configNodes` table. Another plugin can register an external configuration store backend in `register()` through `configStoreRegistryToken` (optionally pairing a `createNodeStatusReader` and setting `supportsSecrets: false` on stores that do not seal sensitive values), and the deployment selects it with `config.store.type`. `none` refuses writes with `storeDisabled`; selecting an unregistered store type explicitly falls back to disabled writes with a `CONFIG_STORE_DISABLED` warning listing registered stores. A store write that an environment variable shadows is saved and reported in `shadowed` with the variable, and `takesEffect: shadowed`. `app.config.items()` describes every leaf (source, `baseValue`, `status`, whether it is editable), and `revisions()` returns the store revision with hashes of the deployment and environment layers. Instances learn about another instance's write through `configNotifierToken`, whose adapter comes from `configNotifierRegistryToken`: the built-in `inProcess` adapter reaches one process only, so a cluster plugin registers an adapter that reaches every instance (`registry.register(name, factory, { sharing: 'shared' })`) and the deployment selects it with `config.notifier.adapter`; polling the store revision is the fallback. A Host or cluster plugin registers `restartOrchestratorToken` to let `app.config.requestRestart()` restart instances; without one it fails with `CONFIG_RESTART_UNAVAILABLE`. Before reading the store, startup checks only bootstrap settings; the complete configuration, including validators that read other sections, is checked after the store is read, so a valid saved value can correct an invalid deployment value. Changing `APP_CONFIG_STORE` after installation can make previously saved settings inactive while retaining their data. A later upgrade or store switch can reactivate them.

| Runtime provenance | Deployment or Pro equivalent |
| --- | --- |
| `defaults` | Code default |
| `deployment` with `sourceName` | A value from deployment configuration, such as `config.yml` or settings supplied by Main |
| `store` | An application-owned override |
| `env` with `variable` | A variable supplied by the deployment operator |
| `runtime` | A value one process replaced through `overrideRuntimeValues()`, such as the temporary backends of `nocobase openapi check` |

Deployment sources are read in order. The store overlays deployment sources and environment variables win over the store. Code that runs one process against other backends, such as an offline command, calls `app.config.overrideRuntimeValues(values)` before the application starts instead of writing the store: the replacements stay above every layer, survive reload, are validated with the rest of the configuration and are never persisted, and a store write they cover is reported in `shadowed` with `runtimeOverride`. `config get` prints the source, and `config check` reports ignored store entries and saved restart settings relative to the deployment configuration. While a CLI check can read a shared store, each running instance owns its effective values until it reloads or restarts.

The built-in `caching.providers.*` declaration describes the accepted fields of the `memory` driver. A declaration for that same variant must agree on fields and aliases or configuration validation reports a conflicting variant. Keep the built-in memory shape and use a distinct driver name and declaration for your custom provider.

## Show a section on the configuration page

`/settings/config` is a read-only view of every top-level section from `GET /api/config`. No menu links to it and other pages do not either. Both are open to every signed-in person, with no permission to grant, so declare a field they must not see as `secret`. Named entry groups (`meta.namedEntries`) get a card whose dialog shows an entry. A section nobody registers appears under Extensions by its key. Registering forms only changes how a section reads there; it is no substitute for the plugin's own settings page.

To add a category, translated titles, field controls or a custom panel, pass a `ConfigFormRegistrations` object to `defineConfigFormsProvider` from `@nocobase/app-client/config`. Its `categories`, `sections` and `variants` arrays are all optional. Give the provider a unique name and include it in the client plugin's `serviceProviders`.

```ts
import { defineConfigFormsProvider, type ConfigFormRegistrations } from '@nocobase/app-client/config';
import { defineClientPlugin } from '@nocobase/app-client/plugins';

const packageName = '@acme/app-plugin-reading-list';
const forms: ConfigFormRegistrations = {
  sections: [
    {
      section: 'readingList',
      category: 'business',
      title: { ns: packageName, key: 'config.title' },
      fields: { pageSize: { title: { ns: packageName, key: 'config.pageSize' } } },
      // Optional. Load a custom panel only when the section opens.
      lazy: () => import('./config-section.js'),
    },
  ],
};

export default defineClientPlugin({
  packageName,
  serviceProviders: [defineConfigFormsProvider(`${packageName}/config-forms`, forms)],
});
```

The provider registers the forms in `boot()`, after all providers have run `register()`, and removes them in `shutdown()`. If the declarations depend on the client application, pass `(app) => forms` in place of the object. The provider evaluates the callback at boot only when the configuration plugin has bound `configFormRegistryToken`. The client needs no import of `@nocobase/app-plugin-config`.

If an existing provider also registers other services, call `registerConfigForms(this.app.container, forms)` in its `boot()` and save the returned function on the provider. Call it in `shutdown()` and clear the reference. Cleanup is safe to repeat. Both helpers skip registration when the configuration plugin is absent.

The page passes `canEdit: false`, so a panel renders no editor. A custom panel receives the section's items and the page's building blocks in `props.ui` (`DefaultSection`, `NamedEntriesCard`, `EntryDialog`, `ItemList`, `ItemRow`). `<ui.DefaultSection />` renders this section, and `<ui.ItemList items={items} />` leaves out the leaves the entry cards show.

A panel that adds actions to the rows of a named entry card, such as a connection test or making an entry the default, passes `renderActions` to `<ui.NamedEntriesCard group={group} renderActions={(entry) => …} />`; each row's entry says whether it waits for a restart (`pending`), is being removed or is protected. Mail, file storage and notification register their sections this way in the open-source plugins.

Each entry in `variants` describes one variant of a named entry group, such as `{ path: 'mail.providers', variant: 'gmail', title: 'Gmail' }`. It can also provide `hint`, `icon`, `summarize`, `fields` and `lazy`. Registrations merge by priority, the application (`config({ categories, sections, variants })` in `client/plugins.ts`) over plugins over the built-in ones. Fields merge by key, and a second form at the same priority throws unless it passes `override: true`. A section the server marks `bootstrap` stays read-only under Startup infrastructure whatever is registered. Only its titles and descriptions apply.

A variant's `component` or `lazy` form receives `ConfigVariantFormProps`: besides `values`, `onChange` and the last check's `errors`, it gets `keepsSecret` (secret fields that keep their stored value when left blank, which the form writes back as `[redacted]`), `shadowed` (fields an environment variable overrides, with the variable's name) and `sealed` (whether a new secret can be saved; without secrets keys the store refuses it), so a custom form can match the built-in one.

## Rename or remove a writable field

Values an administrator saved at runtime live in the configuration store under their full path, such as `readingList.pageSize`. When a plugin renames or removes a field it declared writable, the saved value no longer matches a declared path: it stops applying and `config check` reports it as `CONFIG_STORE_ORPHAN`. A pull request that renames or removes a writable field must therefore include a store migration in the same pull request. Call `renameConfigStoreEntry(context, oldPath, newPath)` or `removeConfigStoreEntry(context, path)` from `@nocobase/app-plugin-config/server` in one of the plugin's own migrations, and declare `@nocobase/app-plugin-config` as a `peerDependency`. The helpers work on the store tables of the default connection without reading configuration declarations, so the migration stays self-contained:

```ts
// Plugin database/migrations/202701150001_rename_reading_list_page_size.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
} from '@nocobase/app-plugin-config/server';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202701150001_rename_reading_list_page_size',

  async up(context) {
    // `pageSize` became `defaultPageSize`; a value already saved under the new name wins.
    if (
      (await renameConfigStoreEntry(
        context,
        'readingList.pageSize',
        'readingList.defaultPageSize',
      )) === 'skipped'
    )
      await removeConfigStoreEntry(context, 'readingList.pageSize');
    // `legacyMode` was removed.
    await removeConfigStoreEntry(context, 'readingList.legacyMode');
  },

  async down(context) {
    await renameConfigStoreEntry(
      context,
      'readingList.defaultPageSize',
      'readingList.pageSize',
    );
  },
});

export default migration;
```

Use the full path the application registers the section under. `renameConfigStoreEntry` answers `renamed`, `missing` (nothing stored, or no store tables yet, as on a fresh installation) or `skipped`: by default it keeps a value already stored at the new path and leaves both entries; pass `{ overwrite: true }` to replace it. A sealed value is opened with the old path and sealed again for the new one, which needs the application's secrets keys; without them, or when those keys cannot open it, the migration fails and both entries stay as they were. Both helpers raise the store revision so running instances reload. Keep the default transaction for a migration that calls them, never `transaction: false`: a helper locks the store revision before it reads the entry, as a store write does, so the move and the revision change commit together and a running instance that saves the same entry meanwhile has its save moved or refused, never lost, while without a transaction an interrupted rename can leave the old entry behind and a rerun then answers `skipped`. The helpers cannot tell whether the new path is secret; when a plain value moves to a secret path, startup ignores it as `CONFIG_STORE_UNSEALABLE` (stored unencrypted) and the path falls back until it is set again, so rename a plain field only to another plain field. They apply to the `database` store tables; external store backends manage their own field migrations. Cover the migration with a test that stores a value under the old path, runs the migration and reads it under the new path.

A sealed value that the configured keys cannot open, for example after restoring the database into an environment with other secrets keys, or plain text stored at a secret path, does not stop the application: startup leaves that path at the value below the store, logs `CONFIG_STORE_UNSEALABLE` with the path and the reason only (`keyMismatch`, `corrupted` or `plaintext`), and `config check` lists it. Setting the path again or `config unset <path> --target store` replaces the entry without opening it.
