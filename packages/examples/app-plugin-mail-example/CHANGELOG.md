# @nocobase/app-plugin-mail-example

## 3.0.0-beta.2

### Patch Changes

- ccb5801: Turn Mail into a workspace with its own sidebar. Inside `/mail` the application's sidebar now draws the Mail navigation (Back, Compose, the account picker, Inbox, Unread, Starred, Sent, Drafts, Archive, Spam and Trash, each account's own folders and the labels, kept as icons with tooltips when the sidebar is collapsed and closing the phone drawer after a pick), with unread inbox mail counted in red and Team mailboxes, Mail settings and Mail administration in its footer for the people allowed to open them; the workspace shows only the message list and the conversation. Under All accounts, Archive, Spam and Trash now list those folders of every account. My mailboxes moves out of personal settings to Mail settings at `/mail/accounts`, which carries a red count while an account must be reconnected and offers Use now on each template to write a message from it; `/me/mail` redirects there keeping its query and hash, also reporting an older link's `status=success&accountId=…`, and `mail.oauthReturnUrl` now defaults to `/mail/accounts`. A person who may only read Team mailboxes opens Mail on Team mailboxes. The Mail navigation, its counts and the composer are shared across the Mail pages by a React provider that loads once a Mail page opens, keeps the composer open when the phone drawer closes or the person moves between Mail pages, follows changes made in other windows, and sends no request outside them; the Mail page's `templateVariables` reach that composer. A new header button opens Mail with the unread count; `mail({ headerAction: false })` leaves it out, and `workspaceRoutes: false` leaves out the workspace, the redirect and the button while Mail administration stays. `MailWorkspaceView` and the exported pages keep their own navigation when embedded elsewhere, and the `reload` a workspace action receives now reloads the accounts too. `MailComposerRequest` gains an optional `template`, and `MailTemplateManager` an optional `onUse`. Navigation and header badges accept a new `danger` tone, drawn in red, for something that stops working until the viewer acts. The Default template's configuration example and the Mail example's README describe the new places.
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [1a35167]
- Updated dependencies [ccb5801]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
- Updated dependencies [a51c513]
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-plugin-mail@3.0.0-beta.2
  - @nocobase/app-server@5.0.0-beta.25

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [91c033b]
- Updated dependencies [94a6905]
- Updated dependencies [02ed71b]
- Updated dependencies [a2675d6]
- Updated dependencies [c861b2a]
- Updated dependencies [4e58728]
- Updated dependencies [887a818]
- Updated dependencies [ec289b2]
- Updated dependencies [ebf826a]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [ebf826a]
- Updated dependencies [343dc6b]
- Updated dependencies [91b804a]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-mail@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 1.0.0-beta.18

### Patch Changes

- 4b8b17c: Administrators add, edit, disable and delete mail Providers on System settings › Mailboxes, and change the synchronization interval, batch size, log retention, push and the page shown after connecting there, without editing `config.yml` or restarting. Providers are listed in a table with search and filters. Each has a name that can be changed at any time, while accounts keep referring to a generated id. Changes to one written in `config.yml` are saved over it without editing the file, and clearing a field returns to the file's value. What `config.locked` or an environment variable covers stays locked.

  These changes need the new `mail.settings/manage` permission, which the root role holds; grant it to any other role that should configure Mailboxes. `mail.admin/manage` still only retries and cancels members' jobs. `GET /api/mail/settings/overview` no longer accepts an Agent's run token, because it describes the deployment. An application that ejected the `mailGetSettingsOverview` route ejects it again: `buildMailSettingsOverview()` takes the configuration's `items` instead of `env` and `layers`, and `configLayers()` is gone.

  The plugin is now called Mailboxes in every language: Mailboxes and Team mailboxes in the navigation, My mailboxes in personal settings and Mailboxes in system settings. Package name, routes and configuration paths are unchanged.

  `mail.providers`, `mail.automaticSyncIntervalMs`, `mail.syncBatchSize`, `mail.logRetentionDays`, `mail.oauthReturnUrl`, `mail.pushWebhookUrl` and `mail.pushWebhookSecret` now apply live. The new `mail.pushEnabled` (`MAIL_PUSH_ENABLED`, default `true`) turns push off while its address and secret stay configured, and the webhook refuses notifications whenever push is off or has no address. Accounts of a disabled Provider are no longer scheduled for synchronization, which used to fail repeatedly.

- Updated dependencies [597094f]
- Updated dependencies [4b8b17c]
  - @nocobase/app-plugin-mail@1.0.0-beta.38

## 1.0.0-beta.17

### Patch Changes

- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-plugin-mail@1.0.0-beta.35
  - @nocobase/app-client@4.0.0-beta.19

## 1.0.0-beta.16

### Patch Changes

- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [1952789]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-mail@1.0.0-beta.31

## 1.0.0-beta.15

### Patch Changes

- 8be5180: Show English and Simplified Chinese names and descriptions for example plugins in the plugin list.

## 1.0.0-beta.14

### Minor Changes

- a6b9b74: Mail registers its own pages: **Mail** (`/mail`, with the unread count in the navigation), **Team mail** (`/mail/team`), **Personal settings › Messages › Mail accounts** (`/me/mail`) and **System settings › Messages › Mail** (`/settings/mail`), each replaceable by route name with `routeComponentOverrides`; `mail({ routes })` moves or hides the two navigation entries. `mail.oauthReturnUrl` now defaults to `/me/mail`. Team mail and Mail settings permissions are registered with the authorization plugin and can be granted on the role permission page, and every `/api/mail` route checks the same requirement its page declares. Applications extend the pages through `mailExtensionsToken`: `providerTypes`, `slots.messageAside`, `slots.composeToolbar`, `slots.workspaceActions`, `templateVariables` and `composer.onComplete`; the existing page props keep working. New `GET /api/mail/settings/overview`, member, account, result and time filters on `/settings/syncRuns` and `/settings/submissions`, which now page by `pageToken` instead of `page` so rows added or cleaned up between two pages neither repeat nor go missing, and retry and cancel of other members' runs and sends under `/settings`, offered only to a caller holding `manage`. Each `/api/mail` route declares the permission it checks as its `x-cli.action`, so the command line offers it only to callers holding that permission. `GET /api/mail/submissions?groupByBatch=true` now lists single and scheduled sends beside whole bulk sends, counting each as one entry. Finished sync runs and sends are deleted after `mail.logRetentionDays` (`MAIL_LOG_RETENTION_DAYS`, default 90, `0` keeps them), and a migration indexes both log tables by creation time. `/settings/submissions` no longer returns subjects, bodies or addresses, and failures on the settings logs no longer name the recipients of a partial delivery. Mail Example drops its five pages and extends Mail's pages instead, with a **Set up demo mailboxes** workspace action.

  **Permission upgrade, without a compatibility layer:** `page:mail.workspace/access` is unchanged. `page:mail.management/access` is replaced by `mail:mail.management/view` (read-only Team mail), plus `mail:mail.management/process` for marking read, starring and archiving in bulk. `page:mail.admin/access` is replaced by `settings:mail.admin/read` (read-only Mail settings), plus `settings:mail.admin/manage` for retrying and cancelling other members' syncs and sends. Former grants are not converted and no longer open any route: check the application's role seeds and any code that writes these grants directly, and grant the replacements.

### Patch Changes

- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [00f16da]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [aa05454]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
  - @nocobase/app-client@4.0.0-beta.12
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-plugin-mail@1.0.0-beta.27
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.13

### Patch Changes

- 8be5180: Reduce mobile page padding consistently across application templates and plugin pages while preserving tablet and desktop spacing.
- Updated dependencies [8be5180]
  - @nocobase/app-plugin-mail@1.0.0-beta.23

## 1.0.0-beta.12

### Patch Changes

- 3d28bff: Remove default page Refresh actions from shared application guidance and examples while preserving write updates, contextual read retries, and live progress updates.
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [215795d]
  - @nocobase/app-client@4.0.0-beta.9

## 1.0.0-beta.11

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [6cc8acf]
- Updated dependencies [cf23bfe]
- Updated dependencies [139e754]
- Updated dependencies [4411984]
  - @nocobase/app-client@4.0.0-beta.7
  - @nocobase/app-plugin-mail@1.0.0-beta.21
  - @nocobase/app-server@5.0.0-beta.0

## 1.0.0-beta.10

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-plugin-mail@1.0.0-beta.19

## 1.0.0-beta.9

### Patch Changes

- 05f800a: Publish editable file upload/preview and notification delivery-log UI through the UI Library. Install `@nocobase/file-component-ui` or `@nocobase/notification-logs-ui` with shadcn, and merge their bundled locale resources into the consuming application. Existing application-owned copies remain usable; reconcile upstream changes while preserving customizations. The default template keeps its File UI installation path and now tracks the UI Library source.

  Remove plugin-owned Registry recipes, their build/materialize commands, the Registry example plugin, and the `registry` capability from the plugin scaffold. Plugins can continue to install UI Library items into their own client source. Update plugin development guidance to use this single source distribution channel.

  Preserve custom file download callbacks for images opened from FileList, including preview toolbar and fallback downloads.

## 1.0.0-beta.8

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- Updated dependencies [1952789]
  - @nocobase/app-plugin-mail@1.0.0-beta.16
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.0

## 1.0.0-beta.7

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-client@4.0.0-beta.0
  - @nocobase/app-plugin-mail@1.0.0-beta.15
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.6

### Patch Changes

- 693e43d: Update agent guidance to refer to the renamed `nocobase-app-plugin-development` Skill.

## 1.0.0-beta.5

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@3.0.0-beta.1
  - @nocobase/app-plugin-mail@1.0.0-beta.11
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.4

### Minor Changes

- c796cb9: Remove the Settings and Dev route surfaces. `@nocobase/app-client` no longer exports `defineSettingsRoutes()`, `defineDevRoutes()`, `isAppClientSettingsRouteGroup()`, `isAppClientDevRouteGroup()` or their definition, contribution and registered-route types, and the resolved runtime no longer carries `settingsRouteTree`, `devRouteTree`, `settings`, `settingGroups`, `devRoutes` or `devRouteGroups`. `AppClientSettingsRouteNavigation` is renamed `AppClientRouteNavigation` and `AppClientSettingIcon` is renamed `AppClientRouteIcon`. A contribution to any parent other than `app` now fails registration with a message that names `defineAppRoutes()`. Plugins contribute no settings or dev pages; an application that wants a configuration page declares it with `defineAppRoutes()` in its own navigation, for example under a Settings group.

  The default and examples templates drop the settings layout, the `/settings/*` route, the dev route plumbing, and the Settings and Inbox buttons in the header; the `/inbox` page and the inbox block stay. The examples template no longer registers `@nocobase/app-plugin-departments-example`, which is removed. Upgrading an application means removing `defineSettingsRoutes([])` from `client/routes.ts`, the `settingsRouteTree` and `devRouteTree` props passed to `AppRouter`, and any settings layout it kept, and moving its own settings pages to `defineAppRoutes()`. Every package that depends on or peers with `@nocobase/app-client` is released again so that its published range accepts `3.0.0-beta.0`.

### Patch Changes

- c796cb9: Remove the AI employee packages from the repository

  `@nocobase/app-plugin-ai-employee`, `@nocobase/ai-employee` and `@nocobase/app-plugin-ai-employee-example` were already deprecated and no template installed them; they are now deleted and will not be released again. The Default and Examples templates drop `@nocobase/ai-employee-avatars`, which only the plugin's avatars used.

  Generated plugins' `AGENTS.md` and the copies shipped with existing plugins no longer list `@nocobase/ai-employee` among the identity-sensitive packages. The HTTP API references in the application development Skill use other plugins for their examples, and the upgrade Skill tells an application that still depends on the removed packages to review their usage before removing them, because the runtime will move past what their peer ranges accept.

  `pnpm build` no longer copies `ai/skills` into `dist/ai/skills`. The AI employee plugin was the only reader of that directory; an application that keeps Skills there for another purpose has to copy them itself, for example from a build hook.

- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [98e79a5]
- Updated dependencies [fb7b576]
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/app-plugin-mail@1.0.0-beta.10
  - @nocobase/app-client@3.0.0-beta.0
  - @nocobase/i18n@1.0.0-beta.6
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.3

### Patch Changes

- a6758ec: Point published package repository metadata to nocobase/nocobase while preserving each package's monorepo directory.
- Updated dependencies [487921c]
- Updated dependencies [a6758ec]
  - @nocobase/app-server@2.0.0-beta.2
  - @nocobase/app-plugin-mail@1.0.0-beta.9
  - @nocobase/app-client@2.0.0-beta.2
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.2

### Patch Changes

- 860ef32: Move Mail and its offline provider example into the open-source NocoBase 3 workspace. Keep their package names, public APIs, database migrations, and version history, and publish future releases through the OSS release pipeline. The Examples template loads both plugins with three offline demo providers. Other templates keep Mail opt-in and do not load the demo.
- Updated dependencies [bb8484b]
- Updated dependencies [860ef32]
  - @nocobase/app-client@2.0.0-beta.2
  - @nocobase/app-plugin-mail@1.0.0-beta.8
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.1

### Patch Changes

- 391ff55: Republish against the 2.0.0 prerelease line of `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication` and `@nocobase/app-plugin-ai-employee`. Those packages moved from `1.0.0-beta.N` to `2.0.0-beta.0` so that the breaking HTTP API changes they carry show in the major version, and the ranges these plugins published before, such as `^1.0.0-beta.33`, do not accept a 2.0.0 prerelease. This release changes no code; it publishes ranges such as `^2.0.0-beta.0` so the plugins install alongside the new versions.
- Updated dependencies [391ff55]
  - @nocobase/app-plugin-mail@1.0.0-beta.7

## 1.0.0-beta.0

### Major Changes

- a220bf4: Move the commercial plugins' HTTP routes to the HTTP API rules: paths are camelCase segments under each plugin's namespace, standard methods replace `resource:action` actions, every input is validated, success answers `{ data }` or `{ data, meta }`, and every failure answers the standard error body, whose `reason` clients branch on.

  **Mail: routes follow the HTTP API rules.** Every route stays under `/api/mail`; these paths change:

  | Before                                                                    | After                                                                                  |
  | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
  | `GET /api/mail/unread-count`                                              | `GET /api/mail/messages/countUnread`                                                   |
  | `GET /api/mail/settings/operation-logs`                                   | `GET /api/mail/settings/syncRuns` and `GET /api/mail/settings/submissions`, each paged |
  | `GET /api/mail/sync-runs`                                                 | `GET /api/mail/syncRuns`                                                               |
  | `GET /api/mail/sync-runs/{syncRunId}`                                     | `GET /api/mail/syncRuns/{syncRunId}`                                                   |
  | `POST /api/mail/sync-runs/{syncRunId}/retry`                              | `POST /api/mail/syncRuns/{syncRunId}/retry`                                            |
  | `POST /api/mail/sync-runs/{syncRunId}/cancel`                             | `POST /api/mail/syncRuns/{syncRunId}/cancel`                                           |
  | `POST /api/mail/messages/bulk`                                            | `POST /api/mail/messages/sendBulk`                                                     |
  | `POST /api/mail/messages/drafts`                                          | `POST /api/mail/messages/saveDraft`                                                    |
  | `POST /api/mail/accounts/{accountId}/messages/{messageId}/draft-conflict` | `POST /api/mail/accounts/{accountId}/messages/{messageId}/resolveDraftConflict`        |
  | `POST /api/mail/accounts/{accountId}/messages/{messageId}/content/retry`  | `POST /api/mail/accounts/{accountId}/messages/{messageId}/retryContent`                |
  | `PATCH /api/mail/accounts/{accountId}/messages/{messageId}/labels`        | `POST /api/mail/accounts/{accountId}/messages/{messageId}/modifyLabels`                |
  | `POST /api/mail/management/messages/actions`                              | `POST /api/mail/management/messages/batchApply`                                        |

  `POST /api/mail/authorizations`, `/accounts/connect`, `/templates`, `/labels`, `/attachments` and `/accounts/{accountId}/signatures` answer `201` instead of `200`. `DELETE /api/mail/accounts/{accountId}` answers `202` with the account in its `removing` status, or `202` with no body when the removal already finished. `PATCH` on a template, label or signature changes only the fields it sends; an omitted field keeps its stored value instead of being cleared. The OAuth callback and the push webhook are root routes and unchanged, including the callback's own error body for a missing `state`.

  Lists page in the standard way. `/syncRuns`, `/submissions`, `/settings/syncRuns`, `/settings/submissions` and `/management/messages` take `page` and `pageSize` and answer `{ data, meta: { page, pageSize, total } }`, replacing `offset`, `limit`, `withTotal` and the `{ items, total }` body; their unpaged variants are removed, and the administrators' operation logs are no longer one unpaged object silently cut at 200 rows. Bounded lists (`/providers`, `/accounts`, an account's identities, signatures and folders, `/templates`, `/labels`, `/settings/accounts`, `/management/accounts` and a managed account's folders) answer `{ data, meta: { total } }`. `/messages` and a conversation's messages take `pageSize` and `pageToken` and answer `meta: { nextPageToken, total }`, replacing `cursor`, `offset`, `limit` and `withTotal`. Search is `q` instead of `query`. `pageSize` defaults to 20 and is capped at 100. Every JSON body is validated by a strict schema, so an unknown field, including the previously ignored `automaticSyncIntervalMinutes`, sync `batchSize` and sync `maxMessages` (which no longer capped an import), is `400 INVALID_INPUT`. `initialSyncReceivedAfter`, `receivedAfter` and `scheduledAt` must be RFC 3339 date-times.

  Errors use the standard body `{ error: { code, status, reason, domain: 'mail', message, localizedMessage, requestId } }` in place of `{ error: { code, ns, key, params, message } }`; the translated text moves to `localizedMessage`. `MAIL_ACCESS_DENIED` (`403`), `MAIL_IDEMPOTENCY_CONFLICT` (`409`), `MAIL_MESSAGE_NOT_FOUND` and `MAIL_SYNC_RUN_NOT_FOUND` (`404`) and `INVALID_MAIL_REQUEST` (`400`, or `415` for an upload that is not multipart) keep their reasons. A JSON body over 8 MiB or an attachment upload over 27 MiB is `413` with reason `BODY_TOO_LARGE` instead of `INVALID_MAIL_REQUEST`. The catch-all `422 MAIL_REQUEST_FAILED` is gone: a missing account, identity, signature, label, template, submission, draft, attachment or folder is `404` when the path names it and `400` with a field violation when the body does (`MAIL_ACCOUNT_NOT_FOUND` and the like); a state that forbids the operation is `400 FAILED_PRECONDITION` (`MAIL_ACCOUNT_INACTIVE`, `MAIL_ACCOUNT_REMOVING`, `MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`, `MAIL_SYNC_RUN_STATE_INVALID`, `MAIL_SUBMISSION_STATE_INVALID` and others); a taken label name or an account connected to another user is `409 ALREADY_EXISTS`; an outdated draft revision is `409 ABORTED MAIL_DRAFT_REVISION_OUTDATED`; a Provider failure is `MAIL_PROVIDER_REQUEST_FAILED`, `429` when rate-limited and `503` when unreachable, with the public Provider error in `metadata`; a missing account behind `/management/accounts/{accountId}/folders` is `404 MAIL_ACCOUNT_NOT_FOUND`; input Mail rejects below the schema, such as an unreadable `pageToken`, is `400 INVALID_MAIL_REQUEST` with a field violation; anything unexpected, a `TypeError` included, is an opaque `500`.

  `MailService` gains `updateSignature` and `updateTemplate`, `updateLabel` takes `MailUpdateLabelInput`, `removeAccount` resolves the removing account, `listManagedOperationLogs` is replaced by `listManagedSyncRunsPage` and `listManagedSubmissionsPage`, and `MailStartSyncInput` drops `maxMessages`. `MailClient` follows: `listManagedOperationLogs` and `MailManagedOperationLogsView` are replaced by `listManagedSyncRunsPage` and `listManagedSubmissionsPage`, `removeAccount` resolves the removing account, `listSyncRunsPage` and `listSubmissionsPage` take an options object, `listManagedMessages` takes `{ page, pageSize, q, ... }`, `listMessages` and `listConversationMessages` take `pageSize`, `pageToken` and `q`, and `listSyncRuns` and `listSubmissions` are removed. `mailErrorMessage` shows the server's `localizedMessage` for display, and the workspace recognizes a missing message by its `reason`. The Mail example's pages use the new paging.

  **AI Knowledge Base: routes follow the HTTP API rules.** Knowledge bases are served under `/api/aiKnowledgeBases`, addressed by their public key, and every other resource of the plugin under `/api/aiKnowledgeBase`; the `/api/ai/...:action` routes are removed:

  | Before                                                                                     | After                                                                                                                                                                |
  | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `GET /api/ai/aiKnowledgeBase:list`                                                         | `GET /api/aiKnowledgeBases` (`page`, `pageSize` up to 100, `q`, `vectorDatabaseKey`)                                                                                 |
  | list filtered by `filter[key]`                                                             | `GET /api/aiKnowledgeBases/{key}`                                                                                                                                    |
  | `POST /api/ai/aiKnowledgeBase:create`                                                      | `POST /api/aiKnowledgeBases` (`201`)                                                                                                                                 |
  | `POST /api/ai/aiKnowledgeBase:update?filterByTk={id}`                                      | `PATCH /api/aiKnowledgeBases/{key}`                                                                                                                                  |
  | `POST /api/ai/aiKnowledgeBase:destroy?filterByTk={id}`                                     | `DELETE /api/aiKnowledgeBases/{key}` (`204`)                                                                                                                         |
  | `POST /api/ai/aiKnowledgeBase:runHitTest`                                                  | `POST /api/aiKnowledgeBases/{key}/search`                                                                                                                            |
  | `GET /api/ai/aiKnowledgeBase:checkVectorStoreChanged?key=`                                 | `GET /api/aiKnowledgeBases/{key}/vectorStoreStatus`                                                                                                                  |
  | `POST /api/ai/aiKnowledgeBase:confirmVectorStoreChanged?key=`                              | `POST /api/aiKnowledgeBases/{key}/confirmVectorStoreChange`                                                                                                          |
  | `GET /api/ai/aiKnowledgeBase:listStorageDisks`                                             | `GET /api/aiKnowledgeBase/storageDisks`                                                                                                                              |
  | `GET /api/ai/aiKnowledgeBase:listExternalVectorStoreProviders`                             | `GET /api/aiKnowledgeBase/vectorStoreProviders`                                                                                                                      |
  | `GET /api/ai/aiKnowledgeBaseDocs:list?filter[knowledgeBaseKey]=`                           | `GET /api/aiKnowledgeBase/documents?knowledgeBaseKey=` (`q` searches titles)                                                                                         |
  | `GET /api/ai/aiKnowledgeBaseDocs:get?filterByTk=`                                          | `GET /api/aiKnowledgeBase/documents/{documentId}`                                                                                                                    |
  | `GET /api/ai/aiKnowledgeBaseDocs:download?filterByTk=`                                     | `GET /api/aiKnowledgeBase/documents/{documentId}/download`                                                                                                           |
  | `POST /api/ai/aiKnowledgeBaseDocs:upload?knowledgeBaseKey=`                                | `POST /api/aiKnowledgeBase/documents` (`201`; `knowledgeBaseKey` is a form field, the query parameter is no longer read)                                             |
  | `GET /api/ai/aiKnowledgeBaseDocs:getUploadStorage?knowledgeBaseKey=`                       | `GET /api/aiKnowledgeBases/{key}/uploadConstraints`                                                                                                                  |
  | `POST /api/ai/aiKnowledgeBaseDocs:vectorization?knowledgeBaseKey=&id=`                     | `POST /api/aiKnowledgeBases/{key}/vectorizeDocuments` with `{ documentIds? }` (`202`); re-vectorizing every document of the App is no longer possible in one request |
  | `POST /api/ai/aiKnowledgeBaseDocs:destroy?filterByTk=`                                     | `DELETE /api/aiKnowledgeBase/documents/{documentId}` (`204`), or `POST /api/aiKnowledgeBase/documents/batchDelete` with `{ documentIds }` (`204`)                    |
  | `GET /api/ai/aiKnowledgeBaseDocSegments:list?knowledgeBaseDocsId=`                         | `GET /api/aiKnowledgeBase/documents/{documentId}/segments` (`q`, `enabled`)                                                                                          |
  | `GET /api/ai/aiKnowledgeBaseDocSegments:getSegment`                                        | `GET /api/aiKnowledgeBase/documents/{documentId}/segments/{segmentUid}`                                                                                              |
  | `POST /api/ai/aiKnowledgeBaseDocSegments:updateSegment`, `:updateQuestions`, `:setEnabled` | `PATCH /api/aiKnowledgeBase/documents/{documentId}/segments/{segmentUid}`                                                                                            |
  | `POST /api/ai/aiKnowledgeBaseDocSegments:deleteSegment`                                    | `DELETE /api/aiKnowledgeBase/documents/{documentId}/segments/{segmentUid}` (`204`)                                                                                   |
  | `POST /api/ai/aiKnowledgeBaseDocSegments:regenerate`                                       | `POST /api/aiKnowledgeBase/documents/{documentId}/regenerateSegments` (`202`)                                                                                        |
  | `GET /api/ai/aiVectorDatabases:list`, `:listEnabled`                                       | `GET /api/aiKnowledgeBase/vectorDatabases` (`enabled=true` for the enabled ones)                                                                                     |
  | `GET /api/ai/aiVectorDatabases:get?filterByTk=`                                            | `GET /api/aiKnowledgeBase/vectorDatabases/{id}`                                                                                                                      |
  | `POST /api/ai/aiVectorDatabases:create`                                                    | `POST /api/aiKnowledgeBase/vectorDatabases` (`201`)                                                                                                                  |
  | `POST /api/ai/aiVectorDatabases:update?filterByTk=`                                        | `PATCH /api/aiKnowledgeBase/vectorDatabases/{id}`                                                                                                                    |
  | `POST /api/ai/aiVectorDatabases:destroy?filterByTk=`                                       | `DELETE /api/aiKnowledgeBase/vectorDatabases/{id}` (`204`)                                                                                                           |
  | `POST /api/ai/aiVectorDatabases:testConnection?filterByTk=`                                | `POST /api/aiKnowledgeBase/vectorDatabases/{id}/testConnection`                                                                                                      |
  | `POST /api/ai/aiVectorDatabases:testConnection`                                            | `POST /api/aiKnowledgeBase/vectorDatabases/testConnection`                                                                                                           |
  | `GET /api/ai/aiVectorDatabases:findRelatedKnowledgeBase?vectorDatabaseKey=`                | `GET /api/aiKnowledgeBases?vectorDatabaseKey=`                                                                                                                       |
  | `GET /api/ai/aiVectorDatabases:listProviders`                                              | `GET /api/aiKnowledgeBase/vectorDatabaseProviders`                                                                                                                   |

  A success is `{ data }` and a list `{ data, meta: { page, pageSize, total } }` instead of `{ data: { data, meta: { count, page, pageSize } } }`; `paginate=false` is gone and `pageSize` is capped at 100. The editor catalogs (`storageDisks`, `vectorStoreProviders`, `vectorDatabaseProviders`) answer `{ data, meta: { total } }`. Every id in a response (knowledge base, document, segment, vector database, and a segment's document and shard ids) is a string and `enabled` a boolean on every database, where SQLite and MySQL answered numbers and `0`/`1` before; ids are accepted only as strings, including a segment question's `id`. Deletes answer `204` with no body instead of `{ success: true }`. JSON bodies are validated and strict, so an unknown field, such as `managedBy` or a counter, is `400 INVALID_INPUT`, and a knowledge base's `key` can no longer be changed by an update. Errors use the standard body `{ error: { code, status, reason, domain: 'aiKnowledgeBases', message, requestId } }` in place of `{ code, message, errors }`: no AI settings access is `403 AI_SETTINGS_ACCESS_REQUIRED` (was `FORBIDDEN`); a missing knowledge base, document, segment or vector database named in the path is `404` (`KNOWLEDGE_BASE_NOT_FOUND`, `DOCUMENT_NOT_FOUND`, `SEGMENT_NOT_FOUND`, `VECTOR_DATABASE_NOT_FOUND`) where some answered `200 null` or `500` before, and one named in the body is `400` with a field violation; `LOCAL_KNOWLEDGE_BASE_REQUIRED` is `400 FAILED_PRECONDITION`; a stale segment hash is `409 ABORTED SEGMENT_CONTENT_CHANGED`; a config-managed vector database is `400 FAILED_PRECONDITION VECTOR_DATABASE_CONFIG_MANAGED` and one still in use `400 VECTOR_DATABASE_IN_USE` (both were `409`); an existing vector table is `409 ALREADY_EXISTS TABLE_ALREADY_EXISTS`; a duplicate knowledge base key is `409 KNOWLEDGE_BASE_ALREADY_EXISTS`; missing vector settings, a disallowed disk and invalid connection properties are `400` (`VECTOR_CONFIG_REQUIRED`, `STORAGE_DISK_NOT_ALLOWED`, `INVALID_CONNECT_PROPS`) instead of `500`; upload errors keep their codes as reasons, with `413 UPLOAD_TOO_LARGE` for a file over 100 MiB, `415 UNSUPPORTED_UPLOAD_CONTENT_TYPE` for a request that is not multipart, `400 UNSUPPORTED_FILE_TYPE` for an extension that is not accepted (was `415`) and `503 UNAVAILABLE STORAGE_UNAVAILABLE`; an upload request over 101 MiB or a JSON body over 1 MiB is rejected with `413 BODY_TOO_LARGE` before it is read; a missing document named in `batchDelete` is `400 DOCUMENT_NOT_FOUND` with a field violation even when the body names only one. An unexpected failure is an opaque `500` that no longer carries the underlying message.

  The client service now speaks these routes through `createKnowledgeBaseApiTransport(api)`, which replaces `createKnowledgeBaseActionClient`; `KnowledgeBaseApiTransport` and `KnowledgeBaseRequestOptions` replace `KnowledgeBaseActionClient` and `KnowledgeBaseActionOptions`. `updateKnowledgeBase` and `deleteKnowledgeBase` take the knowledge base's key instead of its id. `normalizePagedResult` reads only `{ data, meta }` and no longer accepts a bare array, `rows`/`count` or a nested `data`; `normalizeKnowledgeBaseError` reads `status` and `reason` from `ApiClientError` and no longer parses the payload; `conflict` is set only for `SEGMENT_CONTENT_CHANGED`. The embedding services and models the editor offers come from the AI Employee plugin's `GET /api/aiEmployee/models?type=EMBEDDING`. The Registry items carry the same changes and require plugin version `>=1.0.0-beta.0 <2.0.0`; the `providers` item no longer calls the removed S3 presign and ZIP encoding actions, and no longer offers `.zip` uploads, which the server rejects.

  **Pro example: `GET /api/pro-example` is now `GET /api/proExample`** and answers `{ data: { scope, plugin, message } }`; an anonymous request gets the standard `401` error body.

### Patch Changes

- 7b77c1a: Add Gmail, Microsoft 365, and IMAP/SMTP mock accounts with account management, editable templates and signatures, labels, all mail, sync logs, a complete Mail workspace, and simulated delivery. Reuse Mail's account management page and its management panels in the example.
- b6d3ac4: List `@nocobase/jobs` instead of `@nocobase/queue` among the packages an application must resolve to a single copy, now that Mail runs its background tasks on the jobs service.
- ff22cac: Declare every `/api` route in the application's OpenAPI document, served as Swagger UI at `/api/swagger/docs` and as JSON at `/api/swagger` for a signed-in user or an API key. Mail's routes are tagged `Mail` with operationIds such as `mailSendMessage`, the knowledge base's are tagged `AiKnowledgeBase` with operationIds starting with `aiKnowledgeBases`, and the pro example's route is `proExampleGetGreeting`. Each route documents its parameters, request body, response schema and the error statuses it can return — `403` only where it checks a permission, and `400` from its input validators plus any other `400` it answers, such as a failed precondition — including the multipart attachment and document uploads (`413`, `415`) and the binary downloads. Inputs are now validated with `apiValidator`, which answers invalid input exactly as before. The knowledge base plugin moves from zod 3 to zod 4 (the workspace catalog version), because the document generator cannot read zod 3 schemas; its input `fieldViolations` now carry zod 4's wording, while their codes and reasons are unchanged. Requires the `@nocobase/app-server` release that adds the OpenAPI document. The pro example's README describes how its route is declared, which statuses it lists and how its test checks the declaration. The mail example's `AGENTS.md` describes the same declaration pattern.
- Updated dependencies [7b77c1a]
- Updated dependencies [a220bf4]
- Updated dependencies [b6d3ac4]
- Updated dependencies [ff22cac]
- Updated dependencies [ff22cac]
- Updated dependencies [7b77c1a]
- Updated dependencies [7b77c1a]
- Updated dependencies [7b77c1a]
- Updated dependencies [7b77c1a]
  - @nocobase/app-plugin-mail@1.0.0-beta.6

## 0.0.1

### Patch Changes

- Add an offline Mail Provider example with synthetic accounts, messages, and simulated delivery.
