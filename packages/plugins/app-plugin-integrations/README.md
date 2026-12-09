# @nocobase/app-plugin-integrations

Connections to external integrations: sealed credentials, connection tests, run records and a durable webhook inbox.

## What it provides

- Tables `connections`, `connectionRuns` and `connectionWebhookEvents` (migration `202612010001_connections_create_tables`).
- Server: `integrationsToken`, where an integration plugin registers its id, secret fields, settings schema, credential test, the capabilities a connection can be switched on for with their permission check, webhook verification and handling, and long-lived `start`/`stop`; and `connectionsToken`, to list, read, open (with secrets), create, update, delete, test and `run()` connections. Secrets are sealed as one document per connection, purpose `connections.<integration>`, AAD the connection id, and resealed by `secrets rotate`. Runs allow one at a time per connection and pause it after failures for 1, 5, 15 and 60 minutes. A scheduled job drains the webhook inbox with the same backoff and prunes runs and handled events after 30 days.
- Settings item `integrations` with actions `read` and `manage`, placed under Administration › Integrations in the permission workspace.
- API, tag `Connections`: `GET /api/integrations/connections`, `GET /api/integrations`, `POST /api/integrations/connections`, `GET|PATCH|DELETE /api/integrations/connections/{connectionId}`, `POST /api/integrations/connections/{connectionId}/test`, `GET /api/integrations/connections/{connectionId}/runs` (paged by `page` and `pageSize`), `GET /api/integrations/connections/{connectionId}/webhook`, and the public `POST /api/integrations/connections/{connectionId}/webhook`. Secrets are never answered; `secretsSet` names the fields that hold one.
- Client: System settings › Integrations › Connections at `/settings/integrations`, the `integrationFormsToken` registry where an integration registers its settings form, the `connections({ forms, routes })` options (`routes: false` leaves the page's routes to the application, which routes the exported `IntegrationsPage` itself, with `IntegrationConnectPage` at `connect/:integration` and `ConnectionDetailPage` at `:connectionId` below it), `IntegrationSecretInput` for write-only secret fields, `IntegrationCopyField` for a read-only address or link to copy (and open), and `IntegrationSetupSteps` for setup steps that fold once a connection is saved. An integration with capabilities gets a switch for each on the connection's page, with what the last test found of it.

The plugin Skill `skills/nocobase-app-plugin-integrations` describes how an integration plugin and an App use these.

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
