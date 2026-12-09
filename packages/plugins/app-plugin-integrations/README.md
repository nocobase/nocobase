# @nocobase/app-plugin-integrations

Connects an application to third-party services: System settings › System › Integrations, one card per service, settings saved from the page into the application configuration without a restart, sealed credentials, connection tests, run records and a durable webhook inbox.

## What it provides

- Tables `connections`, `connectionRuns` and `connectionWebhookEvents` (migrations `202612010001_connections_create_tables` and `202612070001_connections_add_capabilities`).
- Server: `integrationsToken`, where a plugin registers an integration (`id`, `family`, `secretFields`, `settingsSchema`, `config`, `validateConfig`, `usage`, `clientContext`, and optionally `test`, capabilities, a webhook and long-lived `start`/`stop`); `connectionsToken`, to list, read, open, create, update, delete, test and `run()` connections; `integrationConfigStoreToken`, the store of configuration-backed connections (the database in this release); and `attachIntegrationsConfig(config)`, which an application calls in `server/config.ts` after loading `config.yml` so what the page saves is laid over the file and under the environment variables, one overlay per `AppConfig`.
- Settings item `integrations` with actions `read` and `manage`, placed under Administration › Integrations in the permission workspace.
- API, tag `Integrations`: `GET /api/integrations`, `GET /api/integrations/catalog`, `GET|POST /api/integrations/connections`, `GET|PATCH|DELETE /api/integrations/connections/{connectionId}`, `POST /api/integrations/connections/{connectionId}/test`, `GET /api/integrations/connections/{connectionId}/runs`, `GET /api/integrations/connections/{connectionId}/webhook`, and the public `POST /api/integrations/connections/{connectionId}/webhook`. Secrets are never answered; `secretsSet` names the fields that hold one.
- Plugin manifests: `nocobase.integrations` declares a card (`id`, `title`, `description`, `icon`, `purposes`, `enable.prompt`), shown before and after the plugin is registered.
- Client: the page at `/settings/integrations` with an integration's page at `:integration` and a new connection's at `connect/:integration`; `integrationFormsToken`, `integrationTabsToken` and `integrationsPageToken`; `integrations({ forms, routes })`; `IntegrationSecretInput`, `IntegrationRequiredMark`, `IntegrationCopyField`, `IntegrationSetupSteps`, `IntegrationWebhookSection` and `IntegrationsPageCard`.

The plugin Skill `skills/nocobase-app-plugin-integrations` describes how a plugin and an App use these.

## Adding UI components

Run shadcn from this plugin's directory. `components.json`, the generation stylesheet and tooling are included for every plugin with client code.

```bash
pnpm exec shadcn add @nocobase/permission-editor --dry-run
pnpm exec shadcn add @nocobase/permission-editor
```

Keep the generated `#components/*` imports: `package.json#imports` resolves development sources, and `publishConfig.imports` binds every published condition to `dist/client`. No TypeScript paths or host Vite alias is required. Review added client value dependencies and declare them as peers, keep exported types explicit for declarations, and run this plugin's checks before rendering it in the consuming application.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-integrations lint
pnpm --filter @nocobase/app-plugin-integrations typecheck
pnpm --filter @nocobase/app-plugin-integrations test
pnpm --filter @nocobase/app-plugin-integrations build
```
