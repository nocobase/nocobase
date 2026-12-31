# Plugin Development in the Source Repository

Read the shared `packages/app/app-skills/skills/nocobase-app-plugin-development/SKILL.md` for plugin architecture and implementation. `scripts/sync-skills.mjs` links that complete source into this checkout's Agent directories instead of the global migration bridge. This file adds only source-repository conventions; an independent App does not need this checkout.

## Create and register

Identify this environment by `packages/tools/create-plugin/`, `packages/app/app-client/`, `packages/app/app-server/` and `pnpm-workspace.yaml`. Plugins live in `packages/plugins/` or `packages/examples/`. From the repository root:

```bash
pnpm plugin:create audit-log --with server.routes --dry-run --json
pnpm plugin:create audit-log --with server.routes
pnpm nocobase plugin register audit-log --workspace-root . --app app-template-default --dry-run --json
pnpm nocobase plugin register audit-log --workspace-root . --app app-template-default --json
```

Select the intended App explicitly; `app-template-default` is only the default. Review actual exports, existing composition entries and Client options. Use `--no-install` only when installation is coordinated separately. Skills synchronization does not prove runtime behavior.

## Ejectable units

Follow the shared [ejectable units guide](../../packages/app/app-skills/skills/nocobase-app-plugin-development/references/ejectable-units.md) for plugins under `packages/plugins/`. Use `packages/plugins/app-plugin-users` as the reference. List each plugin-owned API operation by `operationId` and each plugin-owned route page by route name in `nocobase.ejectable`. A plugin that contributes panels or controls without a route page only lists the units it owns. Framework-generated routes and protocol dispatchers keep their existing registration and access rules.

Keep one API operation per file and its authentication and authorization in that file. Test every listed route in isolation, including the expected anonymous response for operations that intentionally allow access before sign-in. Verify the manifest with `validateEjectableManifest()` and use `nocobase plugin eject` in a Default application to check that a copied endpoint and, when the plugin owns a page, a copied page take over at their original URLs.

Publish the listed units and their required `client/` and `server/` source. Published client imports resolve to TypeScript with declarations in `dist/`, and server runtime imports resolve to compiled output. Omit compiled client JavaScript and the root `database/` directory. Build the plugin, then run `PACK_CHECK_PREBUILT=1 PACK_CHECK_PACKAGES=@nocobase/app-plugin-users pnpm pack:check` from the repository root with its own package name (several as a comma-separated list): it packs only those packages and reuses their `dist`.

## Dependencies, UI and validation

Use `workspace:` for internal packages and `catalog:` for catalog dependencies, following `.agents/rules/package-dependencies.md`. Follow repository publishing and changeset rules for packages under `packages/`; independent App-local plugins can remain private.

For UI components, copy the files and targets listed in `ui-library/registry/components/registry.json`, following `ui-library/USAGE.md` and `ui-library/MAINTAINING.md`. Do not import private template modules at runtime. The shared Skill's shadcn, theme and public-contract rules still apply.

Keep a plugin's copies in `client/components/ui/` identical to the host template's `packages/templates/app-template-default/client/components/ui/` in classes and `data-slot` names; only types and translated labels differ. `tests/scripts/plugin-ui-primitives.test.mjs` checks button, dialog, alert-dialog and tabs, and lists each accepted difference with its reason.

Run the plugin's scoped checks and relevant consumer checks. When locale resources or a plugin's `nocobase.title` and `nocobase.description` change, run `pnpm i18n:check --strict`: plugins and libraries need all twelve languages, and text kept in English needs an entry with a reason in `scripts/i18n-kept-english.mjs`. For HTTP changes use `pnpm openapi:check` or `node scripts/check-openapi.mjs default` as appropriate. Migrations follow `.agents/rules/database-migrations.md`. These repository scripts are not commands to assume in an installed App.

The shared Skill's executable example is a private nested workspace at `packages/app/app-skills/skills/nocobase-app-plugin-development/assets/testing-example/`. Its source and verifier ship as learning resources; installed dependencies, test storage and build output must not enter the published Skill.

Use the Collection Builder or `connection.schema.execute()` for schema changes. When native DDL is required, pass the DDL callback to `connection.notifySchemaChange()` and use that connection's client inside the callback. This keeps Collection definitions current across transactions and replicas, including in isolated migration transactions that inspect a table before changing it.
