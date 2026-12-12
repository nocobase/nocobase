# @nocobase/app-plugin-integrations

Connects an application to third-party services: System settings › System › Integrations, one card per external service (where its credentials are issued, such as Google), what it is used for as the card's tags and tabs, settings saved from the page into the application configuration without a restart, sealed credentials, connection tests, run records and a durable webhook inbox.

## What it provides

- Tables `connections`, `connectionRuns` and `connectionWebhookEvents` (migrations `202612010001_connections_create_tables` and `202612070001_connections_add_capabilities`).
- Configuration shape: every value the page writes into the configuration carries `enabled`; a disabled connection keeps its whole entry as `enabled: false`, which every consumer treats as not configured. An integration with `config` must follow it, and its section's rules must accept `enabled`.
- Server: `integrationsToken`, where a plugin registers an integration (`id`, `family`, `secretFields`, `settingsSchema`, `config`, `validateConfig`, `usage`, `clientContext`, and optionally `test`, capabilities, a webhook and long-lived `start`/`stop`); `connectionsToken`, to list, read, open, create, update, delete, test and `run()` connections; `integrationConfigStoreToken`, the store of configuration-backed connections (the database in this release); and `attachIntegrationsConfig(config)`, which an application calls in `server/config.ts` after loading `config.yml` so what the page saves is laid over the file and under the environment variables, one overlay per `AppConfig`.
- Settings item `integrations` with actions `read` and `manage`, placed under Administration › Integrations in the permission workspace.
- API, tag `Integrations`: `GET /api/integrations`, `GET /api/integrations/catalog`, `GET|POST /api/integrations/connections`, `GET|PATCH|DELETE /api/integrations/connections/{connectionId}`, `POST /api/integrations/connections/{connectionId}/test`, `GET /api/integrations/connections/{connectionId}/runs`, `GET /api/integrations/connections/{connectionId}/webhook`, and the public `POST /api/integrations/connections/{connectionId}/webhook`. Secrets are never answered; `secretsSet` names the fields that hold one.
- Contract: a plugin registers through `@nocobase/integrations` (`./server` and `./client`), whose tokens this plugin binds, and declares that package as a peer rather than this plugin; every form, action, tab and added card gets the page's own pieces as `ui` (`IntegrationUi`).
- Plugin manifests: `nocobase.integrations` declares a card (`id`, `title`, `description`, `icon`, `purposes`, `enable.prompt`), shown before and after the plugin is registered. A card is an external service, not a feature: Mail declares `google`, `microsoft` and `imap-smtp`, and a sign-in plugin would declare `google` too. Several plugins may declare one card; they share it, each adding its purposes as tags and its integrations as tabs named by purpose, each with its own configuration and Enabled switch.
- Client: the page at `/settings/integrations`, narrowed to one purpose with `?purpose=<id>`, with an integration's page at `:integration` and a new connection's at `connect/:integration`; `integrationFormsToken`, `integrationTabsToken` and `integrationsPageToken`; `integrations({ forms, routes })`; `IntegrationSecretInput`, `IntegrationRequiredMark`, `IntegrationCopyField`, `IntegrationSetupSteps`, `IntegrationWebhookSection`, `IntegrationsPageCard` and `IntegrationActionLink`, also handed to plugins as `ui`; a form's `actions` renames or replaces the card's Save and Delete and adds its own actions after them (`IntegrationActionProps`).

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
