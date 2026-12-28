# Mail public API

## Package entries

| Entry                                                     | Purpose                                                                                                                                                                     |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@nocobase/app-plugin-mail/server`                        | Server plugin, application configuration, Server service token and Provider extension contracts.                                                                            |
| `@nocobase/app-plugin-mail/client`                        | Client plugin, `MailClient`, its application token/hook, `MailWorkspacePage`, the Mail page paths, template helpers and realtime event contract.                            |
| `@nocobase/app-plugin-mail/client/components`             | Curated Mail UI components and their props/state types.                                                                                                                     |
| `@nocobase/app-plugin-mail/realtime`                      | Realtime topic and event type for consumers that only need the event contract.                                                                                              |
| `@nocobase/app-plugin-mail/package.json`                  | Package metadata.                                                                                                                                                           |
| `@nocobase/app-plugin-mail/server/route-kit`              | Helpers an ejected or application-owned Mail API route uses: schemas, `MAIL_ACCESS`, `requireMailAccess`, `describeMailRoute`, `operationContext` and `handleMailApiError`. |
| `@nocobase/app-plugin-mail/client/mail-workspace`         | `MailWorkspaceView`, `useMailAccountsHref` and `useMailWorkspaceSearch`, for an ejected or replaced Mailboxes page (`mail`).                                                |
| `@nocobase/app-plugin-mail/client/mail-team`              | `MailTeamView` and `useMailTeam`, for an ejected or replaced Team mailboxes page (`mailTeam`).                                                                              |
| `@nocobase/app-plugin-mail/client/mail-accounts`          | `MailAccountsView` and `MailAccountsPageProps`, the account list and connection panels Mail settings renders.                                                               |
| `@nocobase/app-plugin-mail/client/mail-accounts-settings` | `MailAccountsSettingsView` and `useMailAccountsSettings`, for an ejected or replaced Mail settings page (`mailAccounts`).                                                   |
| `@nocobase/app-plugin-mail/client/mail-settings`          | `MailSettingsView` and `useMailSettings`, for an ejected or replaced Mailboxes settings page (`mailSettings`).                                                              |

The six sub-path entries after `package.json` exist for `pnpm nocobase plugin eject`: an ejected page or API operation imports its view, hooks and route helpers from them, and an application that replaces a page with `routeComponentOverrides` can compose the same views. They follow the same compatibility rules as the other entries.

The package root is a Server alias retained for plugin registration and application configuration. Use the explicit `/server` entry in new application code. Package export maps are the public boundary; source files such as `server/tokens`, `server/types`, `client/plugin`, `client/routes`, and the internal component barrel are not public imports.

## Server entry

### Plugin and configuration

The Server entry exports the default plugin, `mailConfig`, `DEFAULT_MAIL_CONFIG`, `mailEnvironmentMappings`, `resolveMailConfig`, `MAIL_PROVIDER_PRESETS` (the servers of common IMAP/SMTP mail services, see [Presets](configuration-and-accounts.md#presets-for-common-mail-services)), and the `MailConfig`/provider configuration types. `plugin register mail` registers the plugin and its configuration factory as described in [Configuration and accounts](configuration-and-accounts.md). `mailConfig.rules.env` supplies the thirteen section-relative `MAIL_*` mappings below; wrappers must retain those rules explicitly. An environment variable wins over `config.yml` and over a value saved on the settings page. `mailEnvironmentMappings` preserves fully prefixed `mail.*` paths and parsing for legacy application-level environment providers, not section-level `env`. Neither interface makes private Mail configuration public.

| Variable                               | Sets                                | Meaning                                                                                                                                    |
| -------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `MAIL_OAUTH_CALLBACK_URL`              | `mail.oauthCallbackUrl`             | OAuth redirect URL registered with Google and Microsoft; defaults to `/mail/oauth/callback`.                                               |
| `MAIL_OAUTH_RETURN_URL`                | `mail.oauthReturnUrl`               | Page a member returns to after connecting an account; defaults to `/mailboxes/accounts`.                                                   |
| `MAIL_AUTOMATIC_SYNC_INTERVAL_MS`      | `mail.automaticSyncIntervalMs`      | Automatic synchronization interval in milliseconds; defaults to 300000 (5 minutes), from 1 minute to 7 days.                               |
| `MAIL_SYNC_BATCH_SIZE`                 | `mail.syncBatchSize`                | Messages per Provider list page; defaults to 100, from 1 to 200.                                                                           |
| `MAIL_PUSH_ENABLED`                    | `mail.pushEnabled`                  | `false` turns push off while its address and secret stay configured.                                                                       |
| `MAIL_PUSH_WEBHOOK_URL`                | `mail.pushWebhookUrl`               | Public base URL of the Provider webhook route.                                                                                             |
| `MAIL_PUSH_WEBHOOK_SECRET`             | `mail.pushWebhookSecret`            | Webhook secret, 32–128 letters, digits, `_` or `-`; a secret, never returned by the API.                                                   |
| `MAIL_GMAIL_PUSH_AUDIENCE`             | `mail.gmailPushAudience`            | Audience of the OIDC token an authenticated Gmail Pub/Sub push subscription sends; set together with the service account.                  |
| `MAIL_GMAIL_PUSH_SERVICE_ACCOUNT`      | `mail.gmailPushServiceAccount`      | Service account that push subscription signs as.                                                                                           |
| `MAIL_JOBS`                            | `mail.jobs`                         | Name of the `jobs` backend synchronization and scheduled sends run on; omitted, they use `jobs.default`. An unknown name refuses to start. |
| `MAIL_LOG_RETENTION_DAYS`              | `mail.logRetentionDays`             | Days finished sync runs and submissions are kept; defaults to 90, `0` keeps them.                                                          |
| `MAIL_IMAP_SMTP_ALLOW_PLAINTEXT`       | `mail.imapSmtp.allowPlaintext`      | Lets an IMAP or SMTP server without implicit TLS continue in plaintext when it offers no STARTTLS; off by default.                         |
| `MAIL_IMAP_SMTP_ALLOWED_PRIVATE_HOSTS` | `mail.imapSmtp.allowedPrivateHosts` | Comma-separated host names, IP addresses and CIDR ranges an IMAP or SMTP server may use although they are loopback, private or link-local. |

### Supported tokens

- `mailServiceToken` resolves `MailService`, the consumer-facing facade for account, mailbox, message, label, signature, template, synchronization and delivery operations. Application plugins consume this service; they do not implement it.
- `mailProviderRegistryToken` resolves `MailProviderRegistry`. A Server plugin registers a `MailProviderDefinition` during boot. See [Add a provider type](configuration-and-accounts.md#add-a-provider-type).
- `mailCredentialVaultToken` resolves `MailCredentialVault`. Replace it only before Mail Core initializes, when the application owns an alternative credential store.
- `createMailProviderRegistry()` creates an isolated registry, primarily for tests and standalone integrations. Application plugins should register with the Mail Core registry token instead of replacing it.

Internal persistence, runtime, adapter-resolver and outbound-storage tokens are intentionally excluded.

### Provider extension contract

Use `defineMailProviderDefinition()` to type-check a `MailProviderDefinition<TConfig>`. Its stable extension points are:

- `type`, `label`, optional `validateConfig`, and extensible `capabilities` metadata.
- Optional `authorization`, `connection`, and `push` handlers.
- Required `createAdapter(context, config, account)`, returning a `MailProviderAdapter` for folder/message listing, content and attachment reads, sends, drafts, message mutations, and optional push subscription operations. The `MailProviderAccount` argument exposes only the account ID, address, Provider identity, and opaque credential reference; retrieve credentials through `context.credentials`.
- `MailProviderContext` provides the public base path and the credential vault. The vault supports `put`, `get`, `replace`, `getOrRefresh`, `delete`, and optionally `deleteExpired`. Authorization secrets belong in that vault, not in account records or logs.

Associated request/result contracts are exported for authorization, connection, change/folder/message pagination, normalized mail records, sending, push notifications and credential access. Advertise only the capabilities supported by the returned adapter; Mail checks capabilities as well as the corresponding adapter method. Provider-defined capability keys may be added. Mail Core ignores unknown keys and treats absent known keys as unsupported; consumers preserve or ignore keys they do not understand.

Built-in Provider config interfaces (`GmailMailProviderConfig`, `MicrosoftMailProviderConfig`, and `ImapSmtpMailProviderConfig`) are exported for applications that need to type their configuration. They are not extension points for changing built-in adapters.

### Domain types

The Server entry exports API-safe account, identity, folder, label, message, attachment, template, signature, operation, synchronization and submission records, plus their request/result types. `MailAccountView` excludes credential references; `MailProviderAccount` is a separate server-only adapter input and carries an opaque vault reference, not a credential. Persistence-only models are not exposed. `MailPublicError` omits provider-internal messages. `MailOperationContext` carries the acting `actorId` and request `AbortSignal` into service calls.

`MAIL_PROVIDER_CAPABILITIES` lists Mail's recognized capability keys, while `MAIL_PROVIDER_ERROR_CATEGORIES` lists its recognized Provider error categories. These runtime constants describe current built-in behavior; consumers should still tolerate unknown capability and error values from later releases.

`MailService` exposes these operation groups:

- Provider discovery and account authorization, connection, listing, update and removal.
- Personal and managed account, folder, message, attachment and operation-log reads; management actions.
- Identity, signature, label and template CRUD.
- Personal message/conversation reads, deferred-content retry, message state updates, label changes, moves and deletion.
- Single and bulk sending, draft save/conflict resolution, and outbound attachment upload/read.
- Sync run and submission history, pagination, retry and cancellation, plus unread counts.

Output status, folder-type and Provider error category/reason types have `Known...` aliases for currently recognized values and open `Mail...` types for values added by a later compatible release. Inputs that trigger a specific operation remain constrained to the values Mail currently accepts.

## Client entry

### Composition and data access

- The default export registers the Mail Client plugin.
- `MailWorkspacePage` and `MailWorkspacePageProps` provide the full workspace. `MailWorkspacePage` and `MailAccountsPage` are lazy components (`React.lazy`), so render them as a route component or inside a `Suspense` boundary. `title` and `description` customize the heading; `templateVariables` supplies an allowlisted record context for saved template placeholders and does not associate messages with application records; inside the Mail route sidebar it reaches the composer the Mail pages share. `accountsHref` is an optional application-internal personal account path without a deployment prefix: the workspace resolves it with `resolveAppUrl()`, shows a connection link when no usable accounts exist, and a Mail settings link in its header otherwise. Without it no account link is generated. `headerActions?: ReactNode` appends actions after Compose, Sync and the optional account link without replacing them.
- `MailAccountsPage` and `MailAccountsPageProps` provide the personal connection and management page for application-owned production routes. The administrator's read-only account overview is not a replacement.
- `MailClient` and `mailClientToken` expose the typed client data layer. Resolve the app-owned instance with `useMailClient()` in React or `app.services.resolve(mailClientToken)` elsewhere; do not construct a separate `MailClient` for normal UI integration. The application-owned instance downloads the class on its first call other than `getUnreadCount()`, so it is not `instanceof MailClient`; importing the class as a value into code that every page loads adds it to every page.
- `useMailUnreadCount(): MailUnreadCountState` exposes the current user's count, loading state and latest request error through the host Mail/realtime services. Until the first successful response, `unreadCount` is `undefined`, not zero; refresh failures retain the last successful count. It shares the navigation icon's local/realtime/reconnect/focus/polling refresh logic and instance-local debounce/serialization. Mount in a session-owned scope that remounts on user changes; there is no shared global cache or automatic session observer. See [custom unread menus](client-integration.md#unread-counts-on-custom-menus). Low-level event/subscription implementation files remain private.
- `mailErrorMessage(cause, fallback)` returns the text to show for a failed call: the server's `localizedMessage`, or `fallback`. Code that must react to a specific failure branches on `ApiClientError.reason` from `@nocobase/app-client` instead.
- `renderMailTemplate()`, `plainTextToMailHtml()`, and `htmlToPlainText()` are supported template/body helpers. `MailTemplateVariables` and `RenderedMailTemplate` describe their data.
- `prepareMailReply(mail, message): Promise<MailComposerRequest>` prepares a browser-side reply using the original account/local message ID, Reply-To or From, and a single `Re:` prefix. It retries incomplete content and copies referenced CID images into owned `uploads`, rejects preparation failures, and does not carry ordinary attachments, open a composer, save or send mail. The returned request preserves the separate reply quote for shared composer sending and draft recovery. `MailComposerRequest` is exported here and from `/client/components`; its optional `template` opens the composer filled with a saved template and its variables, keeping the signature. See [custom reply integration](client-integration.md#prepare-replies-on-custom-pages) for network effects, sandbox rendering and caller-owned concurrency guards.
- `MAIL_PLUGIN_NS`, `MAIL_REALTIME_TOPIC`, and `MailRealtimeEvent` expose the translation namespace and invalidation event contract.
- `MAIL_PAGE_PATH` (`/mailboxes`), `MAIL_TEAM_PAGE_PATH` (`/mailboxes/team`) and `MAIL_ACCOUNTS_PAGE_PATH` (`/mailboxes/accounts`) are the paths of the plugin's Mail workspace, Team mailboxes and Mail settings pages, relative to the application's base path. The former `/mail`, `/mail/team`, `/mail/accounts` and `/me/mail` redirect to them.
- `MAIL_PROVIDER_PRESETS` is the same preset list as the Server entry's.
- `MAIL_VIRTUAL_FOLDER_IDS` provides stable query identifiers for built-in cross-account folders. `MAIL_LABEL_COLORS` and `DEFAULT_MAIL_LABEL_COLOR` provide the supported user-label palette and default.

### `MailClient` method groups

- **Providers and accounts:** `listProviders`, `listAccounts`, `startAuthorization`, `connectAccount`, `updateAccount`, `previewSyncFolders`, `removeAccount`, `getUnreadCount`. `updateAccount({ accountId, syncFolderIds })` saves the folders an account synchronizes (`null` for every folder) and answers `MailUpdatedAccountView`, whose optional `syncRun` is the initial run a changed selection scheduled and `previewSyncFolders(accountId, syncFolderIds)` returns `MailSyncFolderPreview`, the local messages that selection would delete.
- **Mail settings (`mail.admin/read`):** `getSettingsOverview` (Providers, account totals, the configuration `revision` and the runtime configuration with each value's source), `listManagedAccounts` (every member's accounts, whole) and `listManagedAccountsPage({ page, pageSize, statuses, provider, userId, q })` (one page with `total` and `statusCounts`), `listManagedSyncRunsPage`, `listManagedSubmissionsPage`.
- **Mail settings changes:** `createSettingsProvider`, `updateSettingsProvider(name, input)`, `deleteSettingsProvider(name, revision)` and `updateRuntimeSettings` need `mail.settings/manage` and the overview's `revision`; they answer the saved value with `takesEffect`, `hint` and `shadowed`. `retryManagedSyncRun`, `cancelManagedSyncRun`, `retryManagedSubmission` and `cancelManagedSubmission` need `mail.admin/manage`.
- **Team mailboxes:** `listManagementAccounts`, `listManagedFolders`.
- **Identities and signatures:** `listIdentities`, `updateIdentity`, `listSignatures`, `saveSignature`, `deleteSignature`.
- **Folders, labels and templates:** `listFolders` (synchronized folders; `{ includeUnsynced: true }` adds the others with `synced: false`), `listFolderChoices` (every folder with `synced`; `complete` is false until a synchronization run has read the whole folder list, `failed` means that listing stopped, so start it again with `startSync`, and `initialSyncCompleted` tells whether a sync that keeps the selection runs incrementally), `listLabels`, `createLabel`, `updateLabel`, `deleteLabel`, `listTemplates`, `saveTemplate`, `deleteTemplate`.
- **Mailbox reads and message actions:** `listConversations`, `listMessages`, `countMessages` (the number of messages `listMessages` has for the same filters, without reading them), `listManagedMessages`, `manageMessages`, `listConversationMessages`, `getMessage`, `getManagedMessage`, `retryMessageContent`, `updateMessage`, `updateMessageLabels`, `moveMessage`, `deleteMessage`.
- **Attachments:** `uploadAttachment`, `downloadAttachment`, `downloadManagedAttachment`, `downloadOriginalMessage`.
- **Compose and drafts:** `sendMessage`, `sendBulk`, `saveDraft`, `resolveDraftConflict`.
- **Synchronization:** `startSync`, `getSyncRun`, `listSyncRunsPage`, `retrySyncRun`, `cancelSyncRun`.
- **Delivery history:** `listSubmissionsPage`, `retrySubmission`, `cancelSubmission`.

`MailMessagesQuery` and `MailManagedMessagesQuery` include an optional `participant: string` for an exact normalized From/To/Cc mailbox or `@domain` match, independent of `q`. `MailClient` forwards it unchanged; omit it to clear the filter. List filtering does not trim full conversation details or change full-thread counts. See [CRM correspondence](client-integration.md#crm-correspondence-and-participant-filtering) for examples, validation and normalization boundaries.

The TypeScript signatures are the request/result source of truth. For direct HTTP clients, see [HTTP API](http-api.md).

## Reusable components

All components below are exported from `@nocobase/app-plugin-mail/client/components`. Components that call `useMailClient()` require the Mail Client plugin to be registered in the host application.

| Component                           | Exported props and related types                                                                                                                                                                                                                                                                                 |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MailAccountCard`                   | `MailAccountCardProps`                                                                                                                                                                                                                                                                                           |
| `MailAccountConnector`              | `MailAccountConnectorProps`, `MailAccountConnectorLabels`, `MailAccountCredentials`                                                                                                                                                                                                                              |
| `MailConversationView`              | `MailConversationViewProps`, `MailConversationViewLabels`                                                                                                                                                                                                                                                        |
| `MailMessageList`                   | `MailMessageListProps`, `MailMessageListLabels`                                                                                                                                                                                                                                                                  |
| `MailProviderCard`                  | `MailProviderCardProps`                                                                                                                                                                                                                                                                                          |
| `MailRichTextEditor`                | `MailRichTextEditorProps`, `MailRichTextValue`, `MailRichTextEditorLabels`, `MailRichTextEditorInsertOption`, `MailRichTextEditorInsertMenu`, `MailRichTextEditorInsertActions`                                                                                                                                  |
| `MailNavigationIcon`                | No props; displays the user's unread count using the host app services.                                                                                                                                                                                                                                          |
| `MailLabelManager`                  | No props; reads and edits the current user's labels.                                                                                                                                                                                                                                                             |
| `MailLabelTag`, `MailLabelColorDot` | `MailLabelTagProps`, `MailLabelColorDotProps`                                                                                                                                                                                                                                                                    |
| `MailSignatureManager`              | `MailSignatureManagerProps`                                                                                                                                                                                                                                                                                      |
| `MailStatusBadge`                   | `MailStatusBadgeProps`, `MailStatusTone`                                                                                                                                                                                                                                                                         |
| `MailSyncPolicyFields`              | `MailSyncPolicyFieldsProps`, `MailSyncPolicyValue`                                                                                                                                                                                                                                                               |
| `MailTemplateManager`               | Reads and edits the current user's templates. Optional `onDirtyChange(dirty)` reports unsaved changes; optional `onUse(template)` adds Use now to each saved template, as Mail settings does to open the shared composer with it.                                                                                |
| `MailboxSidebar`                    | `MailboxSidebarProps`, `MailboxSidebarLabels`, `MailboxFolderGroup`, `MailboxSmartView`                                                                                                                                                                                                                          |
| `MailComposer`                      | `MailComposerComponentProps` and shared `MailComposerProps`, `MailComposerRequest`, `MailComposerState`, `MailComposerCompletionResult`, `MailComposerCompletionCallback`, `MailComposerCompletionDetails`, `MailComposerSubmissionSnapshot`, `MailForwardQuote`, `MailTemplateVariables`, `EMPTY_MAIL_COMPOSER` |
| `MailWorkspaceComposer`             | `MailWorkspaceComposerProps` and the shared composer contracts above.                                                                                                                                                                                                                                            |

`MailComposer` renders one supplied account/request. `MailWorkspaceComposer` also manages account and sender identity selection across eligible accounts. Completion results are open strings; callers should handle known results and provide a fallback for future outcomes.

The shared `onComplete(result, rejectedRecipients?, error?, details?)` uses `MailComposerCompletionCallback` to support synchronous and asynchronous completion while retaining legacy return-discarding callbacks. Its optional fourth argument is discriminated by `kind`: `normal` or `bulk` includes the detached actual client request and every returned `MailSubmissionView`, while `draft` contains only a separate draft reference and no submissions. A response-less unknown outcome has no submission IDs. The first three arguments retain their existing summary semantics, not delivery guarantees. Optional `onCompletionError` isolates callback throws/rejections without delaying closing or retrying mail. See [business-record completion](client-integration.md#associate-composer-completion-with-business-records) for idempotent integration and snapshot boundaries.

## HTTP and realtime

The authenticated `/api/mail` routes, payloads, paging, permission resources, error reasons, OAuth callback and Provider webhook are documented in [HTTP API](http-api.md). Prefer `MailClient` for application code. The `mail:messages` realtime event is a user-scoped invalidation signal with no message body; refresh affected Mail data after receiving it or reconnecting.

## Evolution rules

Within a major version, keep existing names, required props and request fields, response meaning, permission checks and event semantics stable. Add fields as optional, add optional component props and Provider methods, preserve unknown capability/status/error/event values, and give consumers safe fallbacks. Reserve removal, required-field additions and semantic changes for a major version with a migration note. Do not make application code depend on implementation paths outside the package export map.
