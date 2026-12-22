# @nocobase/app-plugin-mail

`@nocobase/app-plugin-mail` provides the NocoBase 3 user-mailbox runtime. It manages mailboxes connected by users, including authorization, synchronization, reading, composing, sending, drafts, attachments, and delivery history.

The plugin is separate from notification delivery. Use the notification provider plugins for system notifications; use Mail when an application needs to read a user's mailbox or send through an account connected by that user.

## Built-in providers

Gmail, Microsoft 365, and generic IMAP/SMTP providers are registered automatically. Register `mail` in the application. Administrators then add providers on System settings › Communications › Mailboxes, which saves them in the configuration store of `@nocobase/app-plugin-config` and applies them at once. A deployment may instead write stable provider instances under `mail.providers` as the starting point: administrators can still change and disable those on the page, which saves the changes over them without editing the file.

`pnpm nocobase plugin register mail` adds the dependency, the Client/Server composition entries, the Mail Skill and the configuration section: it creates `server/config/mail.ts` and adds `mail` to `server/config/index.ts`. The file only passes on the plugin's `mailConfig`:

```ts
// server/config/mail.ts
import { mailConfig } from '@nocobase/app-plugin-mail/server';

export default mailConfig;
```

An application registered before the command did this gets the section by running it again. `plugin unregister mail` removes both again; a `server/config/mail.ts` the application changed is kept, and the command names it instead of unregistering. While the section is not registered Mail still starts with its built-in defaults, but no external Mail provider can be added and the `MAIL_*` variables have no effect; `pnpm nocobase config check` reports it. Keep provider credentials written in configuration private. `mailConfig` declares all thirteen `MAIL_*` overrides as section-relative environment rules; composing it makes them effective and discoverable with `pnpm nocobase config env`. The legacy `mailEnvironmentMappings` export retains fully prefixed paths for application-level environment providers; do not pass it as a section's `env`.

For Gmail, `mail.providers.<name>.quota` can override per-user and per-project quota pacing using the allocation shown in Google Cloud; otherwise the plugin uses conservative defaults with headroom. Account creation requires an initial-sync date, and the account screen defaults it to one calendar month ago. Direct initial-sync requests must also provide a date boundary. See the Mail Skill references for configuration and quota details.

## Supported integration surface

Import the server plugin and service contracts from `@nocobase/app-plugin-mail/server`, the client plugin, `MailWorkspacePage` and `MailAccountsPage` from `@nocobase/app-plugin-mail/client`, and reusable UI from `@nocobase/app-plugin-mail/client/components`. The package root is a Server alias; new application code should use the explicit `/server` path. `MailClient` and `mailClientToken` are the supported Client data access layer; `mailServiceToken` is the supported in-process Server facade. Do not import implementation files, persistence contracts, internal service tokens, or route contribution modules. See the [public API inventory](skills/nocobase-app-plugin-mail/references/public-api.md) for the exported names and responsibility of each entry.

The supported reusable UI exports `MailAccountCard`, `MailAccountConnector`, `MailConversationView`, `MailMessageList`, `MailProviderCard`, `MailRichTextEditor`, `MailNavigationIcon`, `MailLabelManager`, `MailLabelTag`, `MailLabelColorDot`, `MailSignatureManager`, `MailStatusBadge`, `MailSyncPolicyFields`, `MailTemplateManager`, `MailboxSidebar`, `MailComposer`, and `MailWorkspaceComposer`, together with their exported props and state types. `MailComposer` renders one supplied compose request; `MailWorkspaceComposer` additionally coordinates sendable identities across accounts. Register the Mail Client plugin before rendering components that use `useMailClient()`.

Custom menus can use `useMailUnreadCount()` and `MailUnreadCountState` from `/client` to share the navigation icon's current-user fetching, invalidation and polling logic. Unknown counts stay `undefined`, background failures retain the last successful count, and the Hook exposes loading/error state without changing the built-in badge appearance. Mount consumers in a session-owned scope that remounts on user changes; instances fetch independently rather than using a global cache. See [custom unread menus](skills/nocobase-app-plugin-mail/references/client-integration.md#unread-counts-on-custom-menus) for host-context prerequisites, refresh semantics and lifecycle boundaries.

Composer completion preserves its existing three arguments and adds optional `MailComposerCompletionDetails` as the fourth: exact per-operation submissions and a detached client-request snapshot, or a separate draft reference. Associate business activity by submission ID, not the latest history row, and preserve each record's real status. Async completion errors are isolated and may be handled with `onCompletionError`; the composer does not wait for business persistence to close. See [client integration](skills/nocobase-app-plugin-mail/references/client-integration.md#associate-composer-completion-with-business-records) for unknown outcomes, drafts, bulk sends and reliability limits.

Other Server plugins may register custom providers through `mailProviderRegistryToken` and `MailProviderDefinition`. `createMailProviderRegistry()` creates a standalone registry for tests or isolated integrations; applications should extend the registry supplied by Mail Core. Provider capability records may contain capabilities unknown to this Mail version; Mail does not use unknown keys to enable built-in operations, and treats missing known capabilities as unsupported. Client UIs should tolerate unknown capability keys. A custom `MailCredentialVault` may be registered through `mailCredentialVaultToken` before Mail Core initializes when an application needs its own credential storage.

Register the definition in your server provider's `boot()`, and configure its Providers under `mail.providers` in `config.yml`. System settings › Communications › Mailboxes lists them with their accounts but does not add or edit them; it does so for the built-in types only. See [Add a provider type](skills/nocobase-app-plugin-mail/references/configuration-and-accounts.md#add-a-provider-type).

`MailClient` is the preferred integration with Mail's HTTP API. The [HTTP API reference](skills/nocobase-app-plugin-mail/references/http-api.md) lists the `/api/me/mail` and `/api/mail` paths, request and response shapes, error codes, permission resources, realtime event, OAuth callback, and Provider webhook contracts. OAuth callbacks and Provider webhooks are protocol endpoints rather than general application APIs. A running application also serves the `/api/mail` routes in its OpenAPI document, at `/api/swagger/docs` (Swagger UI) and `/api/swagger` (JSON), for a signed-in user or an API key.

The command line uses the same actions as the HTTP routes. The Default template reads `mail.workspace/use`, `mail.workspace/send`, `mail.team/view`, `mail.team/process` and `mail.admin/read` from the authorization resource catalog. A run also needs the action in its agent configuration. Personal settings and administrative writes stay off the command line.

Within a major version, existing public exports, required props, request fields, response meanings, error codes, permissions, and event semantics remain compatible. Additive fields and capabilities must be optional or safely ignored by older consumers. Removing or changing a public contract requires a new major version and a migration note.

## Pages

Set `workspaceRoutes: false` to omit the Mail workspace with the pages inside it (`/mailboxes`, `/mailboxes/team`, `/mailboxes/accounts`), the former addresses that redirect to them (`/mail`, `/mail/team`, `/mail/accounts` and `/me/mail`), the header button and the shared provider; System settings › Mailboxes (`/settings/mail`) stays. An application that takes over every Mail address, `/settings/mail` included, also turns off the system settings routes it replaces or ejects that page.

The client plugin registers these pages, each replaceable as a whole by route name with the application's `routeComponentOverrides`:

| Route name           | Path                  | Where                                                                                                  | Requires                                                        |
| -------------------- | --------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `mail`               | `/mailboxes`          | Navigation **Mailboxes**, with the unread count                                                        | `page` `mail.workspace` `access` or `page` `mail.team` `access` |
| `mailTeam`           | `/mailboxes/team`     | **Team mailboxes**, in the Mail sidebar's footer                                                       | `page` `mail.team` `access`                                     |
| `mailAccounts`       | `/mailboxes/accounts` | **Mail settings**, in the Mail sidebar's footer                                                        | `mail.workspace` `use`                                          |
| `mailAccountsLegacy` | `/me/mail`            | Hidden; redirects to `/mailboxes/accounts` with its query and hash                                     | `mail.workspace` `use`                                          |
| `legacyMail`         | `/mail`               | Hidden; redirects to `/mailboxes` with its query and hash                                              | Signed in; the page it opens checks its own                     |
| `legacyMailTeam`     | `/mail/team`          | Hidden; redirects to `/mailboxes/team` with its query and hash                                         | Signed in; the page it opens checks its own                     |
| `legacyMailAccounts` | `/mail/accounts`      | Hidden; redirects to `/mailboxes/accounts` with its query and hash                                     | Signed in; the page it opens checks its own                     |
| `mailSettings`       | `/settings/mail`      | System settings › Communications › Mailboxes, and **Mail administration** in the Mail sidebar's footer | `page` `settings.mail` `access`                                 |

Inside `/mailboxes` the application's sidebar draws the Mail navigation (`route.sidebar.contentLoader`): Back, Compose, the account picker, the folders and labels, and in its footer Team mailboxes, Mail settings and Mail administration, each shown to the people its permission admits. The workspace itself then shows only the message list and the conversation; embedded on its own, or with that sidebar turned off in the application's `sidebarMenus`, it keeps its own navigation column; on the Mail pages that column still draws the provider's shared navigation, so only one copy loads. Under All accounts the folders are Inbox, Sent, Drafts, Archive, Spam and Trash across every account, then each account's own folders; collapsed to icons, every one of them stays with its name as a tooltip, and unread inbox mail is counted in red. The navigation, its counts and the composer are shared by the Mail pages through the plugin's React provider: it loads once a Mail page opens and stays while the person moves between them or closes the phone's drawer, follows mail and account changes made in other windows, and loads nothing outside `/mailboxes`. A person who may only read Team mailboxes opens `/mailboxes` on Team mailboxes. Mail settings carries a red count while an account must be reconnected, and its templates offer Use now, which opens the shared composer with the template.

The Mail workspace appears in the main menu by default with its unread count (`hide('@nocobase/app-plugin-mail:mail')` in `client/config/app-menu.ts` or `mail({ routes: { mail: false } })` hides it). The Mail header button (`mail`) is registered as optional by default so it does not duplicate the main menu entry; include it with `headerAction('mail')` in `client/config/header-menu.ts` or pass `mail({ headerAction: true })`, and `mail({ headerAction: false })` omits it completely. `mail({ routes: { mail: { order, parent }, mailTeam: false } })` moves the navigation entry or leaves it out of the menu; the page and its permission remain. Team mailboxes lists every member's synchronized mail by member, account, address or `@domain` and keyword; opening a message never marks it read and offers no reply. The Mailboxes settings page manages Providers and shows every account's status, every sync and send log, and the runtime configuration with where each value comes from; it never shows a subject, body or secret.

`mail.oauthReturnUrl` defaults to Mail settings (`/mailboxes/accounts`), so a person returns there after connecting Gmail or Microsoft 365; a deployment still returning to `/mail/accounts` or `/me/mail` arrives there too. An application that leaves out or moves that page configures `mail.oauthReturnUrl` to its own. `MailWorkspacePage` and `MailAccountsPage` remain exported from `/client` for applications composing their own pages. They are lazy components, so render them as a route component or inside a React `Suspense` boundary; their props, including `accountsHref`, `headerActions` and `templateVariables`, still work and are combined with what is registered through the extension points below. Production startup warns once when the effective return URL targets the legacy `/dev/mail/accounts` destination.

## Permissions

Page permissions control navigation. Each API checks its own action before validating input. Personal settings under `/api/me/mail` use the authenticated user's identity, require `mail.workspace/use`, and require a sign-in session for writes. Without that grant a user neither sees Mail settings nor can connect accounts or manage folders, identities, signatures, templates and labels.

| Resource         | Action    | Allows                                                                                                  |
| ---------------- | --------- | ------------------------------------------------------------------------------------------------------- |
| `mail.workspace` | `use`     | Read and organize one's own mail, edit drafts and view activity                                         |
| `mail.workspace` | `send`    | Send, schedule, retry or cancel one's own deliveries                                                    |
| `mail.team`      | `view`    | Read members' synchronized mail without marking it read                                                 |
| `mail.team`      | `process` | Mark read, star, archive or move members' messages in bulk                                              |
| `mail.admin`     | `read`    | View providers, account status, sync and delivery logs without message content                          |
| `mail.admin`     | `manage`  | Retry or cancel any member's jobs, from a sign-in session                                               |
| `mail.settings`  | `manage`  | Change Providers, with their secrets and server addresses, and runtime settings, from a sign-in session |

Grant the corresponding read action along with a page. Write actions do not imply read access. Only workspace use and team view are selected by default for agents.

### Upgrading existing roles

Stop all replicas before applying the grant migration. It preserves the `mail.workspace` page and gives its existing roles both `use` and `send`. It maps `mail:mail.management` to `mail.team` and `settings:mail.admin` to `mail.admin`, adding the corresponding page only for readers. Keys and agents receive no pages or human-only actions. Rollback uses the migration journal and refuses to overwrite subsequent edits. Update custom seeds, ejected routes and direct API clients to use the new grants and paths.

## Extension points

Resolve `mailExtensionsToken` in a client service provider's `boot()` and register what the plugin's own pages should show. Every registry rejects a second entry with the same name, key or type.

```ts
const mail = this.app.container.resolve(mailExtensionsToken);
mail.providerTypes.add({
  type: 'crm-gateway',
  title: 'CRM gateway',
  icon: Building2,
});
mail.slots.messageAside.add({ name: 'customer', component: CustomerAside });
mail.slots.composeToolbar.add({ name: 'quote', component: InsertQuoteButton });
mail.slots.workspaceActions.add({ name: 'import', component: ImportButton });
mail.templateVariables.add({
  key: 'customer',
  label: 'Customer',
  resolve: ({ to }) => lookUpCustomer(to),
});
const stop = mail.composer.onComplete.add(
  (result, rejectedRecipients, error, details) => linkToDeal(details),
);
```

- `providerTypes`: title, icon and an optional connect form for a server Provider `type`, used by the connect dialog and the Providers tab. Server Providers are still registered through `mailProviderRegistryToken`.
- `slots.messageAside`: beside the open message, with its addresses; nothing is rendered when no aside is registered.
- `slots.composeToolbar`: inside the composer, with `insertText` and `insertHtml`.
- `slots.workspaceActions`: in the Mail header after Compose and Sync, which they never replace; replaces the need for the `headerActions` prop.
- `templateVariables`: values for `{{key}}` placeholders when a template is applied; a `templateVariables` prop with the same key wins.
- `composer.onComplete`: called after the page's own completion handling, with the submission IDs and results in its details; returns a function that removes the handler.

Each slot entry renders inside its own error boundary. A custom `MailCredentialVault` is still registered through `mailCredentialVaultToken`.

## Logs and retention

`mail.logRetentionDays` (`MAIL_LOG_RETENTION_DAYS`, default 90) keeps finished sync runs and sends for that many days; `0` keeps them. The maintenance loop deletes at most 1,000 expired rows per table and instance each hour, and never deletes pending, scheduled, running or submitting work. `GET /api/mail/settings/syncRuns` and `GET /api/mail/settings/submissions` filter by member, account, result and time, and `GET /api/mail/settings/overview` returns Providers, including disabled ones, with capabilities, account counts and their configuration, and the runtime configuration with each value's source; secrets are reported only as set or not, and the built-in Agent's run token is refused. With `mail.settings/manage`, which administrators hold by default, the settings page adds, changes, disables and removes the Providers saved there and changes the synchronization interval, batch size, log retention, push and the page shown after connecting, all without a restart. Turning push on generates its secret and shows the complete address for Google Cloud once; turning it off (`mail.pushEnabled: false`, `MAIL_PUSH_ENABLED`) keeps both and refuses notifications at once. Clearing a saved value returns to the one in `config.yml`. A value set by an environment variable or covered by `config.locked` is locked, and the OAuth redirect URL is shown to copy. `mail.jobs` and the credential vault are deployment decisions and are not on the page. A Provider accounts still use, or one the deployment configures, cannot be removed, only disabled. Accounts of a disabled Provider do not synchronize or send.

IMAP and SMTP servers without implicit TLS (`secure: false`) must upgrade with STARTTLS before any credentials are sent; a server, or an attacker in the path, that offers no STARTTLS fails the connection with a TLS reason. A deployment that has to talk to a plaintext server sets `mail.imapSmtp.allowPlaintext` (`MAIL_IMAP_SMTP_ALLOW_PLAINTEXT`). Mail resolves each server's host name itself and connects only to the addresses it checked, keeping the host name for TLS server name and certificate verification; a host that is, or resolves to any, loopback, private, link-local (including cloud metadata `169.254.169.254`), carrier-grade NAT, unspecified, multicast or reserved address, IPv4-mapped forms included, is refused with `MAIL_HOST_NOT_ALLOWED` and no further detail, and the settings page refuses such a literal address when it is saved. `mail.imapSmtp.allowedPrivateHosts` (`MAIL_IMAP_SMTP_ALLOWED_PRIVATE_HOSTS`, comma-separated) lists the host names, IP addresses and CIDR ranges of internal relays to allow. Both are deployment settings: the settings page and the configuration API cannot change them.

## Exact participant filtering

The workspace's independent **Participant** field and the optional `participant` in `MailMessagesQuery` and `MailManagedMessagesQuery` match actual From, To and Cc addresses. CRM pages can use the app-owned Mail client without changing keyword search:

```ts
const correspondence = await mail.listMessages({
  participant: 'alice@example.com',
});
const companyMail = await mail.listMessages({ participant: '@example.com' });
```

Matching trims surrounding whitespace and lowercases the entire address or domain, then compares exactly. `@example.com` matches that domain only, not subdomains, lookalike domains or suffixes. Supported input is an ASCII dot-atom mailbox or `@` followed by a dotted DNS domain; display-name forms, quoted local parts and Unicode addresses are not supported. Aliases and `+tag` addresses are not folded. Subject, preview, body, display names, Bcc and Reply-To are excluded. `q` keeps its existing fuzzy subject/preview/sender/recipient search (including display names and Bcc); combining it with `participant` and other filters takes their intersection. Filtering is local to synchronized mail and never widens ownership or management permissions.

Omit `participant` to clear it; an explicitly empty, malformed or oversized API value returns `400 INVALID_INPUT` with a `participant` field violation. The client forwards supplied values unchanged. The workspace validates and debounces participant changes, clearing selection and pagination immediately and ignoring old responses; invalid input cannot fall back to an unfiltered request. The filter affects list totals and pagination, not complete conversation details or existing full-thread counts. IMAP folder copies retain their existing record granularity.

## Upgrading the participant index

This feature adds an internal `mailMessageParticipants` schema and backfills existing From/To/Cc from stored sender/recipient JSON, without fetching provider history or rewriting original messages. Invalid or unsupported historical addresses are skipped, not truncated; other valid addresses on the same message are still indexed. The index is derived data, not a public CRUD resource.

Plan a maintenance window: measure representative and large mailboxes, back up the database, stop application writes and all Mail sync/background workers, deploy the new version and run the application's `nocobase db apply`, verify migration completion and known historical address/domain queries, then restart the application and workers. Do not expose participant results before the complete backfill is verified. Reading and inserting bounded batches limits memory and SQL parameters, not transaction duration or lock time: this is **not an online backfill**. Additional participant rows/indexes increase storage and write cost; measure migration time, locks and transaction-log space before deployment. If the measured mailbox scale does not fit the window, postpone deployment for a separately designed resumable backfill, rather than running this migration alongside writes. See [upgrade verification](skills/nocobase-app-plugin-mail/references/synchronization-and-diagnostics.md#participant-index-upgrade) for the operational checklist.

This release also corrects two over-wide unique indexes in the released `202609030001_create_mail_tables` migration that prevented MySQL installations with utf8mb4, and duplicate account cascade paths that prevented SQL Server installations. New signature/message-folder tables retain account checks without a second direct cascade; identity/message deletion still cascades to their descendants. Existing successful installations keep their original columns and data; expect a checksum warning on `nocobase db apply`, review the correction and acknowledge it with `nocobase db repair`. Fresh installations use a 667-character outbound storage-key bound and a 412-character provider subscription-ID bound, retaining full unique indexes within MySQL's key limit.

See the [acceptance scope and evidence](docs/participant-filter-acceptance.md) and [scale verification](docs/participant-filter-verification.md) for the checked behavior, database coverage and operational limitations.

## Agent integration

The package ships `skills/nocobase-app-plugin-mail/` for application agents. Keep this Skill and its references synchronized with the installed package version; it contains the integration contract, safety gates, provider boundaries, and validation workflow.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-mail lint
pnpm --filter @nocobase/app-plugin-mail typecheck
pnpm --filter @nocobase/app-plugin-mail test
pnpm --filter @nocobase/app-plugin-mail build
```

## IMAP location upgrade

Migration `202610250001_mail_imap_message_locations` supports existing mail data. It preserves legacy `imap:` identities and business UUIDs, decodes their recorded folder, UIDVALIDITY and UID locally, and adds `locator` identity sources and account-scoped locations. Localized remote drafts use their `providerDraftMessageId` mirror, including scheduled drafts. Locations initially retain the recorded read/star state and received time as a valid snapshot; subsequent IMAP reads and mutations still verify the remote generation and UID. The migration does not contact a mail server, discover native identities, merge messages, reset synchronization, or rewrite message content, attachments, notes or draft submissions.

Pure local drafts, non-IMAP accounts and SMTP-accepted RFC Message-ID records without a recorded remote tuple remain unchanged. Such SMTP records do not acquire remote addressing merely by upgrading. Malformed legacy locators, out-of-range or missing tuple values, unrepresentable identities and competing message UUIDs for one account's tuple fail precise preflight before schema changes; the migration never guesses a generation, truncates an identity or drops a conflicting record.

Use the maintenance window described above: stop application writes and all Mail workers, back up the database, run the application's `nocobase db apply`, verify sources, positions and representative existing-message operations, then restart. This is an offline upgrade. Historical migration checksums and existing key/subscription lengths remain unchanged, and this upgrade requires no checksum repair. Rollback refuses when mail business data exists because dropping locations or reverting the expanded header field would be destructive; this rollback restriction does not prevent populated upgrades.

## Synchronized folders upgrade

Migration `202611180001_mail_account_sync_folders` adds a nullable `syncFolderIds` column to accounts and pending authorizations. Existing accounts keep `null` and synchronize every folder exactly as before; nothing is deleted until an owner narrows the selection. The upgrade runs online. Its rollback refuses while any account owns folders, messages or other account data, because SQLite drops a column by rebuilding the accounts table and that would cascade into the account's data.

User-facing and application-integration documentation is maintained in the NocoBase documentation site rather than duplicated in this package README.

## Customize a page or API route

Run `pnpm nocobase plugin eject @nocobase/app-plugin-mail --list` in the application to see the `mail`, `mailTeam`, `mailAccounts` and `mailSettings` pages and all Mail API operations. For example, `pnpm nocobase plugin eject @nocobase/app-plugin-mail mailAccounts mailListProviders` copies the personal settings page and provider-list endpoint into the application and registers both overrides. Use the page's exported view and hooks or supply your own components.

In the ejected `mailAccounts` page, pass `extraTabs` to `useMailAccountsSettings` to add application content alongside the built-in tabs:

```tsx
const state = useMailAccountsSettings('accounts', {
  extraTabs: [
    {
      key: 'policy',
      label: 'Mail policy',
      content: <p>Use your work mailbox.</p>,
    },
  ],
});
return <MailAccountsSettingsView t={t} state={state} />;
```

Use a stable, unique key for each added tab. The resulting `?tab=policy` URL opens that tab directly. In `mailSettings`, use `useMailSettings(t, 'providers', { extraTabs })` the same way. To start with a keyword in the Mail workspace or Team mailboxes, pass it to `useMailWorkspaceSearch('Renewals')` or `useMailTeam(t, 'Renewals')` in the respective ejected page. Users can edit or clear the search as usual.

Server copies import their validators and helpers from `@nocobase/app-plugin-mail/server/route-kit`. Keep the method, path, session guard and Mail permission check when editing a copy. OAuth and provider push callbacks remain root routes with their own credentials.
