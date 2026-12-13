---
name: nocobase-app-plugin-integrations
description: Use when an App or plugin connects to a third-party service (mail, chat, an identity provider, a vendor API) through System settings › Integrations: choosing the card an integration belongs on (one per external service, shared by every plugin that uses it); declaring that card in a plugin manifest with its enable instructions; depending on the `@nocobase/integrations` contract instead of this plugin; registering an integration whose settings live in the application configuration (`config`, named entries, fixed values, validation, usage counts); registering its settings form, a family of kinds, extra tabs or cards; keeping connections with sealed credentials, tests, runs and a webhook inbox; applying saved settings through `attachIntegrationsConfig`; or diagnosing why a saved integration does not reach `app.config`, shows as not enabled, or is read-only. Not for what a service does with its data, which belongs to the plugin that uses it.
---

# Integrations

`@nocobase/app-plugin-integrations` gives an application one page, System settings › System › Integrations at `/settings/integrations`, with one card per external service. A plugin that uses a service declares the service's card in its manifest, registers what it keeps on the server and its settings form on the client; the integration's `family` is the card's `id`. A saved configuration is a connection: one row of the `connections` table with its secrets sealed, its last test, its runs and its webhook inbox.

## One card per external service

- A card is the platform where an administrator gets the credentials: Google, Microsoft, Feishu. A protocol no vendor owns, such as IMAP/SMTP or SAML, is a card of its own. Never make a card for a feature such as Mail or Sign-in: a feature has no single place to get credentials, and a second plugin using the same service would have nowhere to go.
- What the service is used for is a purpose: `mail`, `notifications`, `messaging` and so on. Purposes are the card's tags and the page's filter (`?purpose=mail`). Each integration is a tab of the card's page named by its purpose, with its own configuration and Enabled switch, so enabling Google for mail does not enable it for sign-in; on a card used for several things each also has a line on the card with its state.
- Several plugins can declare the same card. Mail declares `google` for Gmail; a Google sign-in plugin declares `google` too and registers its own integration with `family: 'google'`. The page merges the declarations: title, description and icon from the first by package name that has one, purposes from all of them. While one declaring plugin is registered the card is enabled; a declaring plugin that is not gets a Not enabled tab with how to enable it, and its purposes show muted on the card.
- Choose integration ids by feature and service (`mail-gmail`, `auth-google`) and never change one once connections are saved: `connections.platform` and the configuration entries refer to it. Moving an integration to another card is only a change of `family`.

## Prerequisites

- The Default template registers the plugin and calls `attachIntegrationsConfig(config)` in `server/config.ts` right after `config.loadFile(...)`. Keep that call: without it what the page saves is stored but never reaches `app.config`, and the server logs a warning saying so.
- `SECRETS_KEYS` (or `secrets.keys` in `config.yml`) must be configured, or saving a secret answers `SECRETS_NOT_CONFIGURED`. `pnpm nocobase secrets rotate` reseals every connection.
- Administrators need the `integrations` settings item: `read` opens the page and the read endpoints, `manage` creates, changes, deletes and tests.

## Declare the card (package.json)

```json
"nocobase": {
  "integrations": [{
    "id": "google",
    "title": "Google",
    "description": { "en-US": "…", "zh-CN": "…" },
    "icon": "./assets/google.svg",
    "purposes": ["mail"],
    "enable": { "prompt": { "en-US": "./prompts/enable.en-US.md", "zh-CN": "./prompts/enable.zh-CN.md" } }
  }]
}
```

- The card's title, description, icon and tags come from here before and after the plugin is registered; describe the service, not what this plugin does with it, since another plugin may share the card. Draw the icon as the service's brand mark in its own colours (it is shown as an image, so `currentColor` does not apply). Publish the files it names (add their directory to `files`). Files are read only from inside the package, at most 64 KiB, and the icon only when it is an SVG, shown as an image.
- A plugin that is installed but not registered gets a dashed Not enabled card, or, on a card another registered plugin declares, a Not enabled tab named by its purposes. Its How to enable dialog gives `pnpm nocobase plugin register <name>` with the plugins it needs first, as the Plugins page does; with `enable.prompt` it shows that Markdown instead, editable before it is copied, after replacing `{{registerCommand}}`, `{{appName}}`, `{{origin}}` (`app.publicOrigin` or the address being browsed) and `{{basePath}}`. Use a prompt when enabling takes code in the application: say which files to change, what to add and how to verify it. Keep what configuration can express in configuration, and only callbacks in code.
- `GET /api/integrations/catalog` answers the cards; `pnpm build` keeps the cards of development plugins, icons and prompts read, in the deployment's snapshot.

## Depend on the contract, not on this plugin

A plugin that registers an integration declares `@nocobase/integrations` as a peer (`"@nocobase/integrations": "workspace:^"` in this repository) and imports its tokens and types from there: `@nocobase/integrations/server` and `@nocobase/integrations/client`. It never declares `@nocobase/app-plugin-integrations`, which may depend on it in turn (as it does on Authentication), and needs no dynamic import or package check: the Integrations plugin binds the tokens, so `container.has(integrationsToken)` (or `integrationFormsToken` on the client) is false in an application without it, and the plugin registers nothing there. `@nocobase/integrations` is identity-sensitive, so it is always a peer, and an application lists it once in its dependencies, as the Default template does. A test that starts the real Integrations plugin takes it as a `devDependency`.

## Register the integration (server)

From the plugin's provider `boot()`:

```ts
import { integrationsToken } from '@nocobase/integrations/server';

if (container.has(integrationsToken))
  container.resolve(integrationsToken).register({
    id: 'mail-gmail', // lowercase letters, digits and hyphens
    family: 'google', // the card it is on: the manifest entry with this id, shared with other plugins' integrations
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

- `config` keeps the connections in the application configuration. `entries: 'single'` (the default) puts the one connection at `path`; `'named'` puts each at `<path>.<name>`, the name chosen when it is created, unique under `path` (configuration files included), letters, digits, `_` and `-`, and never changed. The value is `{ ...fixed, ...settings, ...secrets, enabled }`. Kinds sharing a `path` share its names. Without `config` an integration keeps its connections to itself, read through `connectionsToken`, as before.
- Every integration with `config` follows one shape for whether an entry is on: the value always carries `enabled`, and a disabled connection keeps its whole entry with `enabled: false` instead of disappearing, so its credentials survive. Declare the section's path live where your plugin defines it, as Mail does with `defineAppConfig({ …, apply: { 'providers.**': 'live' } })`: the configuration applies a change at once only to paths declared live, and holds the rest until a restart, which the plugin reports as a warning naming the held paths. Where your plugin reads the configuration, treat `enabled: false` as not configured everywhere (listing, connecting, callbacks, webhooks, existing records) and an entry without `enabled` as enabled; accept `enabled` in the section's rules; never put `enabled` in `fixed` (registration throws). `validateConfig` gets the entry without `enabled`. `@nocobase/app-plugin-mail` reads `mail.providers.<name>.enabled` this way.
- Precedence is code defaults < `config.yml` < what the page saves < environment variables. Every create, change, enable, disable and delete rebuilds the overlay and calls `app.config.reload()`; a reload the configuration's rules refuse (`AppConfigInvalidError`) is put back and answered `INVALID_CONFIG` with `metadata.issues` by field. Consumers read `app.config.get(...)` on each use, or `subscribe` to the section: a consumer that reads its configuration once at start sees a change only after a restart. Only the process that saved applies it at once; other processes apply it when they start.
- Entries `config.yml` or code defaults already hold under `path` (those carrying `fixed`) show read-only on the page with their source, secrets named but never sent. Fields an environment variable sets are locked on the form with the variable's name.
- Without the Integrations plugin in an application, `container.has(integrationsToken)` is false and nothing is registered; `@nocobase/app-plugin-mail` does this in `server/integrations.ts`.
- `IntegrationConfigStore` (`integrationConfigStoreToken`) is where configuration-backed connections are kept; this release stores them in the database.
- The rest of the connection contract is unchanged: `capabilities` and `checkCapabilities`, a `webhook` with `verify` and `handle` (public route `POST /api/integrations/connections/{connectionId}/webhook`, 1 MiB at most), and `start`/`stop` for a long-lived connection. Resolve `connectionsToken` for `list`, `get`, `open` (secrets unsealed, server only), `create`, `update`, `remove`, `run(id, kind, work)` with one run at a time and backoff after failures, `test`, `receive` and `onChange`. A connection changed through it is applied to the configuration too.

## Register the form (client)

In the plugin's client ServiceProvider `boot()`:

```ts
import { integrationFormsToken } from '@nocobase/integrations/client';

if (app.container.has(integrationFormsToken))
  app.container.resolve(integrationFormsToken).register({
    id: 'mail-gmail',
    family: 'google',
    purposes: ['mail'], // names its tab and its line on the card, and tags the card
    title: { key: 'integrations.gmail', ns: '@nocobase/app-plugin-mail' }, // "Gmail mail": its tab where another kind of the card is for the same
    Form: lazy(() =>
      import('./forms.js').then((m) => ({ default: m.GmailForm })),
    ),
    runs: false, // nothing scheduled: no Runs card
    entries: { title, count }, // what the card calls the services and how it counts them
    usage: { title, count, warning }, // what depends on a service: card line, count, warning before disabling
  });
```

- `title`, `description` and `icon` are optional when the manifest declares the card; give them for an integration an application defines in its own code. `connections({ forms: [...] })` in `client/plugins.ts` registers forms too.
- The form gets `IntegrationFormProps`: `mode`, `connection`, `settings`/`onSettingsChange`, `secrets`/`onSecretsChange` (only what was typed), `secretsSet`, `capabilities`, `errors` (keyed `settings.<path>`), `disabled`, `name` (a named entry's), `lockedFields` (`{ [path]: VARIABLE }`), `context` (what `clientContext` answered) and `ui`, the page's own pieces. Render secret fields with `props.ui.SecretInput`, required marks with `props.ui.RequiredMark`, an address to copy with `props.ui.CopyField`, setup steps with `props.ui.SetupSteps`, a webhook section with `props.ui.WebhookSection`, and return the fields in one `FieldGroup`.
- The page owns the name, the enabled switch, saving, testing and deleting. A saved connection's Enabled switch saves itself at once, sending `enabled` alone and asking first when the form's `usage` counts something depending on it; it is not part of the form or its unsaved changes. A new connection's switch is saved with its first save. Each kind is a tab named by its purposes, even the only one; only a kind that names no purpose, with nothing beside it, has no tab bar. In its tab, one kept as a single entry is that connection's page, its own Connection, added and Runs tabs a segmented control a level down (`?section=`), and named entries get a switcher with Add another. A declaring plugin not registered has a Not enabled tab. The open tab is `?tab=`; the first is left out of the address. Switching off or deleting an entry something depends on asks first, with the form's `usage.warning`.
- The tab says what the form is for and the Enabled switch whether it is on, so the form of an integration with `config` shows no Capabilities section; do not draw one in the form either. An integration without `config` and without `capabilities` still lists its form's purposes as capabilities locked on.

## The foot of the card (client)

The page draws the foot of every entry's card: Save, Test where the integration tests, Delete, then your actions, and Cancel for a new entry. Without `actions` it is Save and Delete for an integration with `config` (Delete removes the entry from the configuration) and Save connection and Disconnect otherwise. Rename either, replace it with a component, leave Delete out, or add actions after them:

```tsx
import type { IntegrationActionProps } from '@nocobase/integrations/client';

// Shown once the service is saved and enabled, also to readers and on a config.yml entry; null draws nothing.
function ConnectMine({ saved, enabled, name, ui }: IntegrationActionProps) {
  if (!saved || !enabled || !name) return null;
  return (
    <ui.ActionLink to={`/me/things?connect=${encodeURIComponent(name)}`}>
      Connect mine
    </ui.ActionLink>
  );
}

// A Save of your own still saves through the page: the form's checks, secrets and the leave guard.
function SaveAndContinue({ save, busy }: IntegrationActionProps) {
  return (
    <Button disabled={busy || !save} onClick={save ?? undefined}>
      Save and continue
    </Button>
  );
}

forms.register({
  id: 'things-acme',
  // …
  actions: {
    save: { Component: SaveAndContinue }, // or { label: { key, ns } }
    remove: { label: { key: 'acme.removeService', ns: 'my-plugin' } }, // or false to leave Delete out
    extra: [ConnectMine], // after the page's buttons, in this order
  },
});
```

- Every component gets `IntegrationActionProps`: `mode` (`create`, `edit`, or `view` for a reader or a configuration file's entry), `integration`, `connection`, `entry` (the file's entry), `name`, `saved`, `enabled`, `editable`, `unsaved`, `busy`, `save()` and `remove()`, the page's own, null where the entry cannot be saved or deleted there, and `ui`. Call them rather than sending requests yourself: `remove()` asks the page's question first.
- `ui.ActionLink` is only a convenience for a text link that looks like the page's: `to` routes within the application (leaving with unsaved input asks first), `href` opens a new window with `noopener`. Draw anything else instead if it suits.
- `@nocobase/app-plugin-mail` ends each mail service's card with Connect my mailbox, leading to the personal Mail accounts page with Connect account open on that service.

## Add tabs and cards (client)

```ts
app.container.resolve(integrationTabsToken).register({
  id: 'my-app.feishu-replies',
  title: { key: 'feishuReplies.title', ns: 'my-app' },
  integrations: ['feishu'], // an integration's id or a family's; `purposes` still works
  Component: FeishuRepliesTab, // gets connection, connections, integration, editable, onAlerts, ui
});
app.container.resolve(integrationsPageToken).addCard({
  id: 'my-app.erp',
  purposes: ['issues'], // optional: shown under these filters; without any, only under All
  Component: lazy(() => import('./erp-card.js')), // gets ui and draws ui.PageCard; where it leads is its own
});
```

A tab follows the page's own: after Connection on a single connection's page, after the kinds and Not enabled tabs on a card's. The plugin adds no groups; `addGroup` still gathers cards under headings by purpose, and a card without `group` joins the list (Other once there are groups). `routes: false` leaves the page's routes to the application, which routes the exported `IntegrationsPage`, `IntegrationConnectPage` at `connect/:integration` and `IntegrationDetailPage` at `:integration`.

## Verify

- `GET /api/integrations` lists the registered integrations with `family`, `testable`, `context` and `config` (`staticEntries` without secret values, `environmentLocks`, `applied`).
- `POST /api/integrations/connections` with a configuration-backed integration answers its `name`, and `app.config.get('<path>')` has the value, with `enabled: true`, at once; `PATCH` with `{ "enabled": false }` keeps the whole entry there as `enabled: false`; a taken name answers `409 NAME_TAKEN`, a refused value `400 INVALID_SETTINGS` or `INVALID_CONFIG` with the field.
- The page shows the card Configured (no test) or Connected (tested), with a line per kind when it has several; its detail page has a tab per kind named by its purpose, a single one included, and no Capabilities section on a configuration-backed form; a card no registered plugin declares is Not enabled with its command or prompt, and a declaring plugin not registered beside a registered one is a Not enabled tab.
- `?purpose=<id>` narrows the cards once they show two purposes or more; a link from a plugin's own settings can use it, or lead straight to a card at `/settings/integrations/<card id>`.
