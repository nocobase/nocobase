---
name: nocobase-app-plugin-integrations
description: Use when an App or plugin connects to a third-party service (mail, chat, an identity provider, a vendor API) through System settings › Integrations: declaring an integration card in a plugin manifest with its enable instructions; registering an integration whose settings live in the application configuration (`config`, named entries, fixed values, validation, usage counts); registering its settings form, a family of kinds, extra tabs or cards; keeping connections with sealed credentials, tests, runs and a webhook inbox; applying saved settings through `attachIntegrationsConfig`; or diagnosing why a saved integration does not reach `app.config`, shows as not enabled, or is read-only. Not for what a service does with its data, which belongs to the plugin that uses it.
---

# Integrations

`@nocobase/app-plugin-integrations` gives an application one page, System settings › System › Integrations at `/settings/integrations`, with one card per third-party service. A plugin that brings a service declares its card in its manifest, registers what it keeps on the server and its settings form on the client; all three meet on one `id`. A saved configuration is a connection: one row of the `connections` table with its secrets sealed, its last test, its runs and its webhook inbox.

## Prerequisites

- The Default template registers the plugin and calls `attachIntegrationsConfig(config)` in `server/config.ts` right after `config.loadFile(...)`. Keep that call: without it what the page saves is stored but never reaches `app.config`, and the server logs a warning saying so.
- `SECRETS_KEYS` (or `secrets.keys` in `config.yml`) must be configured, or saving a secret answers `SECRETS_NOT_CONFIGURED`. `pnpm nocobase secrets rotate` reseals every connection.
- Administrators need the `integrations` settings item: `read` opens the page and the read endpoints, `manage` creates, changes, deletes and tests.

## Declare the card (package.json)

```json
"nocobase": {
  "integrations": [{
    "id": "mail",
    "title": { "en-US": "Mail", "zh-CN": "邮箱" },
    "description": { "en-US": "…", "zh-CN": "…" },
    "icon": "./assets/mail.svg",
    "purposes": ["mail"],
    "enable": { "prompt": { "en-US": "./prompts/enable.en-US.md", "zh-CN": "./prompts/enable.zh-CN.md" } }
  }]
}
```

- The card's title, description, icon and tags come from here before and after the plugin is registered; publish the files it names (add their directory to `files`). Files are read only from inside the package, at most 64 KiB, and the icon only when it is an SVG, shown as an image.
- A plugin that is installed but not registered gets a dashed Not enabled card. Its How to enable dialog gives `pnpm nocobase plugin register <name>` with the plugins it needs first, as the Plugins page does; with `enable.prompt` it shows that Markdown instead, editable before it is copied, after replacing `{{registerCommand}}`, `{{appName}}`, `{{origin}}` (`app.publicOrigin` or the address being browsed) and `{{basePath}}`. Use a prompt when enabling takes code in the application: say which files to change, what to add and how to verify it. Keep what configuration can express in configuration, and only callbacks in code.
- `GET /api/integrations/catalog` answers the cards; `pnpm build` keeps the cards of development plugins, icons and prompts read, in the deployment's snapshot.

## Register the integration (server)

From the plugin's provider `boot()`, resolve `integrationsToken` from `@nocobase/app-plugin-integrations/server` and register:

```ts
registry.register({
  id: 'mail-gmail', // lowercase letters, digits and hyphens
  family: 'mail', // optional: kinds of one service share one card, titled by the manifest entry with this id
  secretFields: ['clientSecret'], // sealed together, write-only on the page
  settingsSchema: z.strictObject({ clientId: z.string().min(1) }), // validates the non-secret settings
  config: {
    path: 'mail.providers',
    entries: 'named',
    defaultName: 'google',
    fixed: { type: 'gmail' },
  },
  validateConfig: (value) =>
    value.clientSecret ? [] : [{ path: 'clientSecret', message: 'Required' }],
  usage: async (names) => countAccounts(names), // { [name]: number }, shown on the card and before disabling
  clientContext: ({ origin }) => ({ oauthCallbackUrl: callbackFor(origin) }), // never a secret
  test: async (connection) => ({ identity }), // optional; without it a saved connection shows as Configured
});
```

- `config` keeps the connections in the application configuration. `entries: 'single'` (the default) puts the one connection at `path`; `'named'` puts each at `<path>.<name>`, the name chosen when it is created, unique under `path` (configuration files included), letters, digits, `_` and `-`, and never changed. The value is `{ ...fixed, ...settings, ...secrets }`. Kinds sharing a `path` share its names. Without `config` an integration keeps its connections to itself, read through `connectionsToken`, as before.
- Precedence is code defaults < `config.yml` < what the page saves < environment variables. Every create, change, enable, disable and delete rebuilds the overlay and calls `app.config.reload()`; a reload the configuration's rules refuse (`AppConfigInvalidError`) is put back and answered `INVALID_CONFIG` with `metadata.issues` by field. Consumers read `app.config.get(...)` on each use, or `subscribe` to the section: a consumer that reads its configuration once at start sees a change only after a restart. Only the process that saved applies it at once; other processes apply it when they start.
- Entries `config.yml` or code defaults already hold under `path` (those carrying `fixed`) show read-only on the page with their source, secrets named but never sent. Fields an environment variable sets are locked on the form with the variable's name.
- Without the Integrations plugin in an application, guard the registration: resolve the package with `createRequire(import.meta.url).resolve('@nocobase/app-plugin-integrations/package.json')`, import `@nocobase/app-plugin-integrations/server/tokens`, check `container.has(integrationsToken)`, and declare the plugin an optional peer (`peerDependenciesMeta`). `@nocobase/app-plugin-mail` does this in `server/integrations.ts`.
- `IntegrationConfigStore` (`integrationConfigStoreToken`) is where configuration-backed connections are kept; this release stores them in the database.
- The rest of the connection contract is unchanged: `capabilities` and `checkCapabilities`, a `webhook` with `verify` and `handle` (public route `POST /api/integrations/connections/{connectionId}/webhook`, 1 MiB at most), and `start`/`stop` for a long-lived connection. Resolve `connectionsToken` for `list`, `get`, `open` (secrets unsealed, server only), `create`, `update`, `remove`, `run(id, kind, work)` with one run at a time and backoff after failures, `test`, `receive` and `onChange`. A connection changed through it is applied to the configuration too.

## Register the form (client)

In the plugin's client ServiceProvider `boot()`:

```ts
app.container.resolve(integrationFormsToken).register({
  id: 'mail-gmail',
  family: 'mail',
  title: { key: 'integrations.gmail', ns: '@nocobase/app-plugin-mail' }, // the kind's tab title
  Form: lazy(() =>
    import('./forms.js').then((m) => ({ default: m.GmailForm })),
  ),
  runs: false, // nothing scheduled: no Runs card
  entries: { title, count }, // what the card calls the services and how it counts them
  usage: { title, count, warning }, // what depends on a service: card line, count, warning before disabling
});
```

- `title`, `description` and `icon` are optional when the manifest declares the card; give them for an integration an application defines in its own code. `connections({ forms: [...] })` in `client/plugins.ts` registers forms too.
- The form gets `IntegrationFormProps`: `mode`, `connection`, `settings`/`onSettingsChange`, `secrets`/`onSecretsChange` (only what was typed), `secretsSet`, `capabilities`, `errors` (keyed `settings.<path>`), `disabled`, `name` (a named entry's), `lockedFields` (`{ [path]: VARIABLE }`) and `context` (what `clientContext` answered). Render secret fields with `IntegrationSecretInput`, required marks with `IntegrationRequiredMark`, an address to copy with `IntegrationCopyField`, setup steps with `IntegrationSetupSteps`, and return the fields in one `FieldGroup`.
- The page owns the name, the enabled switch, saving, testing and deleting. One kind kept as a single entry is that connection's page; a family has a tab per kind; named entries get a switcher with Add another once there is one. Disabling or deleting an entry something depends on asks first, with the form's `usage.warning`.
- A dynamic `import('@nocobase/app-plugin-integrations/client')` guarded the same way keeps a plugin working without it; Vite still has to resolve the package when the application builds.

## Add tabs and cards (client)

```ts
app.container.resolve(integrationTabsToken).register({
  id: 'my-app.feishu-replies',
  title: { key: 'feishuReplies.title', ns: 'my-app' },
  integrations: ['feishu'], // an integration's id or a family's; `purposes` still works
  Component: FeishuRepliesTab, // gets connection, connections, integration, editable, onAlerts
});
app.container.resolve(integrationsPageToken).addCard({
  id: 'my-app.erp',
  Component: lazy(() => import('./erp-card.js')), // draws IntegrationsPageCard; where it leads is its own
});
```

A tab follows the page's own: after Connection on a single connection's page, after the kinds on a family's. The plugin adds no groups; `addGroup` still gathers cards under headings by purpose, and a card without `group` joins the list (Other once there are groups). `routes: false` leaves the page's routes to the application, which routes the exported `IntegrationsPage`, `IntegrationConnectPage` at `connect/:integration` and `IntegrationDetailPage` at `:integration`.

## Verify

- `GET /api/integrations` lists the registered integrations with `family`, `testable`, `context` and `config` (`staticEntries` without secret values, `environmentLocks`, `applied`).
- `POST /api/integrations/connections` with a configuration-backed integration answers its `name`, and `app.config.get('<path>')` has the value at once; a taken name answers `409 NAME_TAKEN`, a refused value `400 INVALID_SETTINGS` or `INVALID_CONFIG` with the field.
- The page shows the card Configured (no test) or Connected (tested), its detail page the kinds as tabs, and a not-registered plugin's card Not enabled with its command or prompt.
