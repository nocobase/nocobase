---
name: nocobase-app-plugin-integrations
description: Use when an App or integration plugin needs a connection to an external integration (Discord, GitHub, Jira, Slack, a vendor API): registering an integration with its secret fields, settings schema, credential test, webhook verification or long-lived gateway; reading a connection's settings or unsealed secrets in server code; recording a sync or pull as a run with skip and backoff; receiving integration webhooks through the durable inbox; contributing an integration's settings form to System settings › Integrations › Connections; or diagnosing why a connection is paused, in error or not receiving webhooks. Not for what an integration does with its data (messages, issues, devices), which belongs to the integration plugin or the business that uses it.
---

# Connections

`@nocobase/app-plugin-integrations` keeps one record per connection to an external integration, with its credentials sealed, its last test, its runs and a webhook inbox. An integration plugin supplies only what is particular to its integration and never declares its own credentials table.

## Prerequisites

- Register the plugin in the App: `pnpm nocobase plugin register @nocobase/app-plugin-integrations` adds it to `client/plugins.ts` and `server/plugins.ts`. It needs the authentication, authorization and jobs services the template provides.
- `SECRETS_KEYS` must be configured, or saving a secret answers `SECRETS_NOT_CONFIGURED`. `pnpm nocobase secrets rotate` reseals every connection, since the plugin registers the `connections` secrets store.
- Administrators need the `integrations` settings item: `read` opens the page and the read endpoints, `manage` creates, changes, deletes and tests. It is listed in the permission workspace under Administration › Integrations.

## Register an integration (server)

From the integration plugin's provider `boot()`, resolve `integrationsToken` from `@nocobase/app-plugin-integrations/server` and register:

```ts
registry.register({
  id: 'discord', // stored on every connection; lowercase letters, digits and hyphens
  secretFields: ['botToken'], // sealed together as one document, write-only in settings
  settingsSchema: z.strictObject({ staffRoleIds: z.array(z.string()) }), // validates settings on save
  test: async (connection) => ({ identity: { id, name } }), // throws when the credentials do not work
  capabilities: [{ id: 'issues' }, { id: 'code', default: false }], // optional: what a connection can be switched on for
  checkCapabilities: async (connection, capabilities) => ({
    issues: { state: 'ok' },
  }), // optional, after a person's test
  webhook: { verify, handle }, // optional
  start: async (connection) => {}, // optional, for a long-lived connection such as a gateway
  stop: async (connectionId) => {},
});
```

- `test` is the credential check: `POST /api/integrations/connections/{id}/test` runs it, and every `run()` runs it before its work.
- `capabilities` puts a switch on the connection's page for each (on unless `default: false`); a record's `capabilities` is what is switched on, and the integration refuses what is off itself, with `hasCapability(connection, id)` in `verify`, its trackers or its clients. `checkCapabilities` answers each as `{ state: 'ok' | 'missing' | 'unverified', missing?: ['<permission as the integration names it>'] }`; it runs only after a successful test a person asks for, and the result is the record's `capabilityChecks` until the next one or a change of capabilities.
- `webhook.verify(request, connection)` checks the signature, timestamp or one-time state and returns `{ externalId }` (the delivery id that makes a redelivery a duplicate), optionally `respond: { status, body }` to answer with, and `skip: true` for a request that only answers the integration, such as a URL challenge. Throwing refuses it with 401. `webhook.handle(event, connection)` runs later from the inbox; a throw retries it after 1, 5, 15 and 60 minutes, then marks it `failed`.
- `start` and `stop` are called on application start and shutdown for enabled connections, and around every change, enable, disable and delete. They run in every server process.
- The connection's webhook URL is `POST <APP_BASE_PATH>/api/integrations/connections/{connectionId}/webhook`; bodies over 1 MiB are refused.

## Use connections (server)

Resolve `connectionsToken`:

- `list(integration?)`, `get(id)`: settings, state and identity, never secrets. `open(id)`: the same with `secrets` unsealed, for server code only; it throws `ConnectionsError` `SECRET_UNAVAILABLE` when they cannot be opened.
- `create`, `update`, `remove`: an App migrating its own credentials table passes `id` to keep it. In `secrets`, a field left out keeps its value and `null` clears it.
- `run(id, kind, work)`: records a run of `kind` (such as `sync` or `pull`). It is recorded `skipped` with error `DISABLED`, `PAUSED` or `BUSY` when the connection is disabled, paused, or already running. Consecutive failures pause it for 1, 5, 15, then 60 minutes and show the error on the settings page; a success resets the count. Return `{ counts }` to show what it did. The Runs tab names the kinds `test`, `sync`, `pull`, `templates` and `gateway` and the counts `read`, `lost` (left out at zero) and `templates` in the reader's language; any other kind or count key shows as written, so a new one is added to this plugin's `runs.kinds` or `runs.counts` translations and its `RUN_KINDS` or `RUN_COUNTS`.
- `test(id)`, `onChange(listener)` (created, updated, deleted), `canSeal`.
- `receive(connectionId, { headers, body, url })`: verifies and stores a webhook request as `POST /api/integrations/connections/{id}/webhook` does, answering `{ stored, duplicate, eventId, respond }`. Use it from an App route that keeps an address an integration console already points at.

Runs and handled inbox events are pruned after 30 days.

## Contribute the settings form (client)

The page is System settings › Integrations › Connections at `/settings/integrations`; Integrations is this plugin's own settings category (`parent: 'integrations'`), which an App renames or hides with `defineSettingsCategories()`. An App that wants the page elsewhere, such as inside a settings module of its own, registers `connections({ routes: false })` and declares the route itself with the exported `IntegrationsPage`, keeping the name `integrationsSettings`, the path and the `integrations` `read` authz, and its two children, which the cards link to: `connect/:integration` (`integrationsSettingsConnect`, `integrations` `manage`) with `IntegrationConnectPage` and `:connectionId` (`integrationsSettingsDetail`) with `ConnectionDetailPage`, both `presentation: { kind: 'child-page' }`. An integration gets a card to connect it once its server side is registered and a form is registered for it. In the integration plugin's client ServiceProvider `boot()`:

```ts
app.container.resolve(integrationFormsToken).register({
  id: 'discord',
  title: { key: 'connection.title', ns: '@nocobase/app-plugin-discord' },
  description: {
    key: 'connection.description',
    ns: '@nocobase/app-plugin-discord',
  }, // optional
  Form: DiscordConnectionForm, // receives IntegrationFormProps
  defaultSettings: { staffRoleIds: [] }, // optional
});
```

An App can register forms itself instead with `connections({ forms: [...] })` in `client/plugins.ts`. `IntegrationFormProps` carries `mode`, `connection`, `settings`/`onSettingsChange`, `secrets`/`onSecretsChange` (only what was typed), `secretsSet`, `errors` (server field errors keyed `settings.<path>`) and `disabled`; the page owns the name, the enabled switch, saving and testing. Where the server side declares capabilities, the page shows their switches above the form and passes the switched-on ones to it as `capabilities`, so its setup steps can ask for only what they need; give the definition `capabilityDescriptions` (`{ [id]: { key, ns } }`) for a line under each switch, whose title is the purpose's. An integration that declares none has its `purposes` shown there as capabilities always on, their switches locked on; `capabilityDescriptions` gives them their lines too. Give the form `purposes` to tag its card with what the connection is for (a connection of an integration with capabilities is tagged with those switched on instead): `messaging` (two-way chat), `issues` (following issues), `pullRequests` (following pull requests), `code` (reading a repository's code, releases and files) and `notifications` (posting notifications) are named by this plugin, any other id shows as written. Give it `purposeTitles` (`{ [id]: { key, ns } }`) where the integration calls the thing otherwise, such as Jira's work items for `issues`: its tags, switches and test messages use that name instead. Give it `account` (a `{ key, ns }` title, such as Bot) when its connections sign in as something other than an account; the card and the connection's page name the identity a test reads by it, and say Account without one. Give it `describeIdentity(connection, t)` to say that identity in one line, from the identity the last test kept and the settings, such as a bot and how many servers it is in, or an account and its site (`t` translates in the integration's namespace); without it the page picks a name and a workspace from the identity, which says nothing for an identity with neither. The page's form dispatches `nocobase:form-submit` (`FORM_SUBMIT_EVENT`, `detail.phase` `start` and then `end`) from the `<form>` around a save, the event the leave guard of NocoBase templates from 2.0.0-beta.11 listens for, and `nocobase:form-saved` (`FORM_SAVED_EVENT`) once a save succeeds, the one earlier templates listen for, so saving does not leave a "Discard changes?" question behind. Give it `family` (`{ id, title }`, the same on each) when several integrations are one service connected in different ways, such as a chat service's bot and a channel's webhook: while two or more of a family have no connection, they share one card named `title`, with the icon of the first registered and every purpose its ways serve, and its Connect opens a menu of the ways, each with its title and what it is for, leading to that integration's connect page; one alone shows as its own card, and once one of the family is connected its other ways offer no card, the service being connected. A family's integrations are named by the family on their cards, their connection's and connect pages and the breadcrumb, so give each form a `description` that says which way it is; a card's account line tells the ways apart. Give it `runs: false` when nothing of the integration is scheduled, such as a chat integration whose messages are pushed to it: its connections' pages then have no Runs tab, since the only runs would be tests and the connection's card shows the last. Render each secret field with `IntegrationSecretInput`, which never shows the value; pass `required` for one the connection cannot work without: its label is marked, Save asks for it until one is saved (the page checks the form's native validity, so any field with `required` stops Save the same way), and a saved one can be replaced but not cleared. Mark any other required field with `IntegrationRequiredMark` inside its `FieldLabel` and `required` on its input. Set `webhookInForm: true` on the definition and place `IntegrationWebhookSection` (`connection`, `className='col-span-full'`) in the form with the webhook's secrets as its children, so the address and the secrets it is signed with read as one section; the page then adds no Webhook section of its own below the form. Pass `generate` for a secret the person chooses and also enters on the integration, such as a webhook's signing secret: Generate fills in a random value shown with Copy until it is saved. Show an address or link the person copies, such as an invite link, with `IntegrationCopyField` (`openable` adds an Open button) rather than a bare link that wraps across the page; it keeps to one line, cut short with an ellipsis and shown whole on hover, and Copy copies all of it. Put the integration's setup steps in `IntegrationSetupSteps` with `defaultOpen={mode === 'create'}`, so a saved connection keeps them folded. A step that sends the person to the integration's own pages names the place in its words and passes them through `linkWithin(text, words, href)`, which turns that place into the link (in any letter case, as a translation writes it inside its sentence) rather than naming it a second time after the step; words that do not name it get the link after them. Return the form's fields in one `FieldGroup`: from a medium screen up the page lays its children out two to a row, with the setup steps across both. Bind the form's own translations with `useTranslation('<integration package>')`. A plugin that shows something of every connection of a purpose, such as the messaging plugin's chats, registers a section through `integrationTabsToken` (`{ id, title, purposes, Component }`, the component given `connection`, `editable` and `onAlerts`); the page puts it in a card in a tab titled `title`, between the Connection and Runs tabs, ordered by the integration's capabilities, and counts in red on the tab what the component reports through `onAlerts(count)` (what failed and needs a look; report 0 when nothing did), on the page of an integration whose form lists one of those purposes; where the integration declares capabilities, only while the saved connection has one of them switched on.

## Group the page and add cards (client)

Without groups the page is one list of every connection and every integration still to connect. An App that wants the page to say what each connection is for, or to show what else it connects beside the integrations, such as mailboxes or a public form, registers groups and cards through `integrationsPageToken` in its client ServiceProvider's `boot()`:

```ts
const page = this.app.container.resolve(integrationsPageToken);
page.addGroup({
  id: 'channels',
  title: { key: 'groups.channels', ns: 'my-app' },
  description: { key: 'groups.channelsHint', ns: 'my-app' },
  purposes: ['messaging'],
});
page.addCard({
  id: 'my-app.mail',
  group: 'channels',
  position: 'start',
  Component: lazy(() => import('./mail-card.js')),
});
```

A group holds the connections whose purposes it names (a connection's switched-on capabilities, or its form's `purposes` where the integration declares none) and the integrations not connected yet by their form's `purposes`; a connection whose purposes fall in two groups has a card in each. What no group takes follows under Other. Groups show in the order they were added, each under its title and description, with `id` as the section's anchor, so a link to `/settings/integrations#channels` lands on it. A card goes before the group's connections with `position: 'start'`, after them by default. Draw it with `IntegrationsPageCard` (`icon`, `title`, `aside` beside the title, `dashed`, and its lines and a full-width `mt-auto` button as children), so it reads like the connections around it, and return `null` for a viewer who may not open what it leads to: a group with no card to show is left out. A lazy component is wrapped in its own `Suspense`.

## Verify

- `GET /api/integrations` lists the registered integration; `POST /api/integrations/connections` with its settings and secrets answers `secretsSet` and never a secret value.
- `POST /api/integrations/connections/{id}/test` answers `succeeded` and the connection shows state `ok` with its identity.
- A webhook with a bad signature answers 401; a valid one answers `{ data: { received: true } }` and a redelivery `duplicate: true`.
- The settings page lists the connection, its last error and its runs to a user with `integrations` `read`, and offers Test, Edit and Delete only with `manage`.
