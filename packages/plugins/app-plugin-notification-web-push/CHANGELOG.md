# @nocobase/app-plugin-notification-web-push

## 3.0.0-beta.4

### Minor Changes

- 1d01ef7: Failed notification deliveries now say what went wrong and how to fix it, in the delivery log, the delivery details and the result of a test send. A test send waits for its first attempt, so a failed test no longer shows as sent. A channel type explains its own error codes with an optional static `describeError({ code, category })`; SMS, email, group bot and browser push channels provide it in all 12 languages. Failed browser pushes now carry stable `PUSH_*` codes.

### Patch Changes

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- Updated dependencies [0b6afc3]
- Updated dependencies [95224fb]
- Updated dependencies [820f016]
- Updated dependencies [65b6632]
- Updated dependencies [1d01ef7]
- Updated dependencies [e1c7a62]
- Updated dependencies [958bd4c]
- Updated dependencies [e9fb740]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [fc4c63a]
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [ceeebd2]
- Updated dependencies [fc6a48b]
- Updated dependencies [fe92a09]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/app-plugin-notification@3.0.0-beta.6
  - @nocobase/app-plugin-api-keys@3.0.0-beta.5
  - @nocobase/app-plugin-i18n@3.0.0-beta.3
  - @nocobase/i18n@3.0.0-beta.3

## 3.0.0-beta.3

### Patch Changes

- f7210cd: Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
- 41becc5: Translate the Roles & permissions, API keys and Notifications pages in full into all twelve languages, including the inbox, browser push and channel setup, and revise the Japanese, Korean and Russian wording. The dialog for rotating a personal key now says that its lifetime starts over and may be shorter, and the hint of the bulk permission buttons says that sensitive and app-managed operations are left as they are. Delivery errors and the reasons in Permission check are shown in the reader's language. The reason a stored grant no longer applies is translated too: the core adds `explainGrant` and a `problem` with a code and the names involved, next to the unchanged English text. So is the reason a stored write grant no longer applies, such as a field that cannot be written: `writePolicyProblems` in `@nocobase/db` returns the same kind of `problem` beside each `message`. The role editor's hint now says that permission changes take effect after saving, and the browser push summary no longer counts a paused device as one that is on. Reminders about idle and expiring API keys now arrive in the recipient's own language. The breadcrumbs of the data rule pages now match the names of their tabs. The plugin development Skill gains a translation guide with a glossary and tone rules for each language.

  Approvals and its task center are translated in full into all twelve languages too, now including Korean and Russian: every page, dialog, error and validation message, the default notification templates, and the sample shown in their preview. A shortened list of people now counts only those it leaves out: "A, B and 2 more" for four people, not "and 4 more". The summary fields of an approval flow name their type exactly as Form fields does, the preview of a notification template shows its sample words in the template's language, and filters and summary cards no longer cut off longer wording.

- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [f04a12b]
- Updated dependencies [f04a12b]
- Updated dependencies [41becc5]
- Updated dependencies [f7210cd]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
  - @nocobase/app-plugin-authentication@3.0.0-beta.4
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/app-plugin-api-keys@3.0.0-beta.4
  - @nocobase/app-plugin-notification@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/app-plugin-i18n@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/app-plugin-concurrency@3.0.0-beta.3

## 3.0.0-beta.2

### Patch Changes

- 2bab457: Update archive diagnostics for tar 8 and patch database, email, document extraction, WebSocket and web push dependencies.

  MySQL 8 connections and backups using `caching_sha2_password` without TLS can fail on first login or after a server restart. Enable verified TLS before upgrading. Only on a trusted network, if TLS is unavailable, explicitly set `driverOptions.allowPublicKeyRetrieval: true` on the connection to allow retrieval of the server public key.

- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [35873b0]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [05377a1]
- Updated dependencies [904f991]
- Updated dependencies [3900b4a]
- Updated dependencies [eac8722]
- Updated dependencies [fc6a48b]
- Updated dependencies [45c135f]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [3892ceb]
- Updated dependencies [ff6111f]
- Updated dependencies [c377b0f]
- Updated dependencies [16ec355]
- Updated dependencies [89c33e2]
- Updated dependencies [9e91683]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/app-plugin-api-keys@3.0.0-beta.3
  - @nocobase/app-plugin-notification@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/app-plugin-concurrency@3.0.0-beta.2
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1
  - @nocobase/app-plugin-i18n@3.0.0-beta.1

## 3.0.0-beta.1

### Minor Changes

- 94a6905: Configure notification channels and runtime settings on System settings › Notifications, with the look and behaviour of Mail.

  - Channels are a table with search, type and status filters and pagination. Each row shows the channel's name, type, status (Normal or Needs attention) and deliveries in the last 24 hours, and offers Test, Edit and Delete. A channel's problems and how to fix them appear in its edit dialog.
  - Channels can be added, changed, turned off and deleted on the page, and the change applies at once, without a restart: the next delivery starts a new channel or rebuilds a changed one, sends already running finish on the instance they started with, and a turned-off or deleted channel takes no new deliveries. The values are saved to `notification.channels` through the application configuration, with a revision: when someone else saved first, the page says so and loads the latest values. Each channel type declares its own fields, and secrets are masked and left unchanged when empty.
  - A new Runtime settings tab edits retries, rate limits and browser push (`push.privateKey`, which can be generated, and `push.contact`) in one form with a save bar that appears once something changed. Only changed values are sent, and leaving with unsaved changes asks first. It also shows the job queue backend deliveries run on, which the deployment chooses through `notification.jobs` and `jobs.default`. Retries, rate limits and the browser push key and contact apply as soon as they are saved, without a restart: browsers subscribed with an earlier key are no longer pushed to and subscribe again when they next open the application.
  - A new email channel is backed by an application mailer: the type list offers one Email type, whose form chooses SMTP or Resend and fills in its settings, and saving creates the mailer under `mailers` with the channel's name and the channel in one update. The first mailer becomes `mailers.default`, and the edit dialog can make another one the default. Password reset, user invitations and other channels can send through the same mailer: the dialog says what else uses it, and deleting the channel is refused, on the page and by the API, while anything does; otherwise the channel and its mailer are deleted together. Mailers defined in `config.yml` or the environment that no channel uses are listed too; saving one adds its channel. Channels and mailers from `config.yml` can be changed on the page like any other: the values saved here override `config.yml`, fields an environment variable sets stay read only and name the variable, and instead of Delete they offer Restore config.yml values, which removes what was saved here in one update. Existing SMTP and Resend channels with inline settings keep working and can still be edited, but are no longer offered for new channels.
  - When the configuration store is disabled, a value is set by an environment variable or the user may not configure notifications, values are read-only and the page says where they come from; the guide to changing `config.yml` remains for that case.
  - The Notification templates tab has an Add notification template button. Templates are added in code by the plugin that owns the business event, so it opens a dialog with a prompt for a development agent, in the interface language, ready to copy.
  - A channel problem that a setting elsewhere on the page fixes links to it: the browser push contact and key warnings link to Runtime settings › Browser push, which opens that tab and focuses the field.
  - A Feishu group bot's secret is labelled after Feishu's own "signature verification" option in Chinese, so it matches what Feishu shows; DingTalk keeps its "signing" label.
  - Tabs no longer show counts, "Notification types" is called "Notification templates" in the interface, and the delivery log's status filter is a segmented control. The API and the `kind` field are unchanged.
  - The page no longer hints at `SECRETS_KEYS`, and an unready key store no longer marks the browser push channel as needing attention.
  - New routes: `POST /api/notifications/channels`, `PATCH` and `DELETE /api/notifications/channels/{name}`, `GET` and `PATCH /api/notifications/runtimeSettings`.
  - `@nocobase/app-server`: a stored notification channel can be deleted even though the configuration derives a `provider` alias for it.

### Patch Changes

- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [c95f9f0]
- Updated dependencies [e5e13c9]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [dda452b]
- Updated dependencies [7643de5]
- Updated dependencies [af5da5b]
- Updated dependencies [5879c10]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [85b372e]
- Updated dependencies [ec289b2]
- Updated dependencies [ebf826a]
- Updated dependencies [5879c10]
- Updated dependencies [02ed71b]
- Updated dependencies [94a6905]
- Updated dependencies [42944f8]
- Updated dependencies [0530f63]
- Updated dependencies [fbd0875]
- Updated dependencies [ebf826a]
- Updated dependencies [eb81b81]
- Updated dependencies [343dc6b]
- Updated dependencies [af5da5b]
- Updated dependencies [3b3e2a0]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-api-keys@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/app-plugin-notification@3.0.0-beta.1
  - @nocobase/app-plugin-concurrency@3.0.0-beta.1
  - @nocobase/app-plugin-i18n@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.18

### Minor Changes

- be9c9f0: Browser push is now installed and enabled in the default template, with its `push` configuration, a `webPush` channel, an install manifest at `<publicBasePath>/manifest.webmanifest`, the in-app unread count on the installed app's icon and the browser's push device removed before sign-out. Without `WEB_PUSH_PRIVATE_KEY` the application starts normally and the devices section says push is not configured.

  Notifications sent with `notify()` now open their route under a non-root base path such as `/main` instead of failing, and a long title or body is shortened to fit the push payload without splitting emoji. Pushes reuse kept-alive connections and proxy pools, and a push that never reached the push service is reported as retryable rather than unconfirmed, so it is sent again when `notification.retry.maxAttempts` allows. System settings › Notifications summarizes the push setup (VAPID key, subscription encryption, masked contact, proxy host), explains a missing VAPID key or an unready secrets store, each turning the channel test off, and warns about a contact that still names `example.com`. Configuration rejects malformed VAPID private keys and empty `mailto:`/`https://` contacts, and startup warns while the contact still names `example.com`. Each person may subscribe up to 20 browsers (`push.maxDevices`), checked under a per-person lock; another one is refused with `409 PUSH_DEVICE_LIMIT_REACHED`. A save may name `replaces` to move one of the caller's devices to a new endpoint, keeping its ID, name and paused state. A push service's late 404/410 for an old endpoint no longer removes a device renewed meanwhile. Two saves of the same browser at once no longer fail, devices list oldest first, and every `/api/webPush` response carries `Cache-Control: no-store`. Device tests use the configured `web-push` channel, share their cooldown through the application cache and no longer spend it when they fail.

  In the browser, a subscription made for an earlier VAPID key is replaced, a browser whose subscription belongs to the previous account subscribes afresh, removing a device always cleans up the browser even when the server no longer has it, and a browser already on is renewed in place when the server key changed. That renewal never adds a device, only turning push on does, and it stops when the device is gone or belongs to another account; a renewal whose save failed, such as offline, is sent again the next time the settings open. Signing out waits at most 5 seconds for the server and runs each cleanup step on its own, the worker moves a subscription the browser renewed on its own to the same device and stops when that device is gone or belongs to another account, clears the icon badge at sign-out and opens the application home for a malformed click URL. `notificationInApp({ appBadge })` receives the unread count for the app icon.

### Patch Changes

- 8325ee5: Personal settings › Notifications is rebuilt. It uses the standard page frame and opens with how the person is reached: the inbox, their account email and, with Web Push installed, how many of their devices have push on. A failed load shows only the reason and a retry, with separate messages for an expired session, a refused request and a lost connection. The preference table shows only the channel types a notification kind actually uses, so a configured channel nothing sends on no longer adds an empty column. Rows are grouped by category key, and column headings show the channel type's icon and name with the account email under Email. Each switch saves on its own with its own spinner and never locks the others. A failed save puts the switch back and says so in a toast, and reloading drops earlier choices. The note about required channels appears only when there is one. Without anything to choose, the card explains which notifications appear there. On a phone, each notification becomes a card with one labeled switch per channel.

  The browser push devices section sits in a matching card with the registered and enabled counts. When this browser has not subscribed, an inline form names the device, submits with Enter, clears after success, and suggests a name such as `Chrome · macOS` from the user agent instead of the deprecated `navigator.platform`. Each device shows its type icon, this-device and enabled or paused badges and when it subscribed, with Send test, a pause switch and Remove; each row loads on its own, and Cancel in the removal dialog always works. A server without push, a browser without Web Push, iOS outside the Home Screen app and blocked notifications each get an alert that says what to do, with Check again for blocked notifications, and other devices stay listed.

  A channel type display can now supply `PreferenceStatus` and `PreferenceNote` for the personal page, and `NotificationMethodStatus` and `useNotificationChannelTypePresentation` are exported from the client. `useNotificationPreferences()` now returns the cells being saved as a set and no longer returns `error`, and `LoadState` takes an optional `scope`.

- d39a6af: Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

  Stop all replicas before applying the authorization migration and restart them together.

- Updated dependencies [8bc0034]
- Updated dependencies [b8bc80f]
- Updated dependencies [585f28e]
- Updated dependencies [2dbf444]
- Updated dependencies [718e9b2]
- Updated dependencies [218da73]
- Updated dependencies [52a582f]
- Updated dependencies [6b96db6]
- Updated dependencies [8bc0034]
- Updated dependencies [1931318]
- Updated dependencies [eecdac1]
- Updated dependencies [4220c5e]
- Updated dependencies [e3c0f34]
- Updated dependencies [a2cc867]
- Updated dependencies [2f0b273]
- Updated dependencies [957e1b5]
- Updated dependencies [585f28e]
- Updated dependencies [120b31c]
- Updated dependencies [723f1ba]
- Updated dependencies [9432400]
- Updated dependencies [18a8c01]
- Updated dependencies [0d02342]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [aa32ebb]
- Updated dependencies [31f20e4]
- Updated dependencies [585f28e]
- Updated dependencies [684ba17]
- Updated dependencies [8325ee5]
- Updated dependencies [87ac490]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [5e0c017]
- Updated dependencies [585f28e]
- Updated dependencies [d39a6af]
- Updated dependencies [90fffb1]
- Updated dependencies [ff23220]
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [b0bb42e]
- Updated dependencies [de55a43]
- Updated dependencies [9dc1490]
  - @nocobase/app-plugin-api-keys@1.0.0-beta.36
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/app-plugin-notification@2.0.0-beta.18
  - @nocobase/app-plugin-i18n@1.0.0-beta.28
  - @nocobase/db@1.0.0-beta.34

## 0.1.0-beta.17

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
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/app-plugin-authentication@2.0.0-beta.31
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-client@4.0.0-beta.19
  - @nocobase/app-plugin-i18n@1.0.0-beta.27
  - @nocobase/app-plugin-notification@2.0.0-beta.17

## 0.1.0-beta.16

### Patch Changes

- f4e2488: Publish source and support ejecting pages and API routes from the database explorer, demo mode, file, foundation, i18n, notification, in-app notification, web push, scheduler, table views and verification plugins. The eject command also accepts hyphenated client route names.
- Updated dependencies [0709d4e]
- Updated dependencies [f4e2488]
- Updated dependencies [c48fc3c]
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-i18n@1.0.0-beta.27
  - @nocobase/app-plugin-notification@2.0.0-beta.16
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 0.1.0-beta.15

### Patch Changes

- 93313a4: Raise the supported dependency floors for Cross Spawn, MySQL, SQL Server, and the Web Push HTTP client to include upstream security fixes.
- Updated dependencies [18fc7f3]
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/app-client@4.0.0-beta.16
  - @nocobase/app-server@5.0.0-beta.14
  - @nocobase/app-plugin-authentication@2.0.0-beta.28

## 0.1.0-beta.14

### Patch Changes

- cf17fe2: Accept a `badge` worker option: a monochrome image the worker passes to every notification, so Android shows the application's small icon in the status bar and notification header instead of the browser's.
- Updated dependencies [10906e8]
  - @nocobase/app-server@5.0.0-beta.14
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-i18n@1.0.0-beta.26
  - @nocobase/app-plugin-notification@2.0.0-beta.13

## 0.1.0-beta.13

### Patch Changes

- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- eb43366: Accept native browser push subscriptions, support per-service outbound proxies, and show the result of device test notifications.
- 3bca07d: Let a push message carry the installed app's icon badge count and its version from `nextBadgeVersion()`; the worker sets or clears the badge when the push arrives and ignores a count older than the newest one a push or a page applied through `setAppBadge()`, and asks open windows to set it again.
- eb43366: Open a clicked notification's target reliably: the worker focuses the running window before navigating it, and hands the target to a window it does not control.
- Updated dependencies [e564cf0]
- Updated dependencies [bb3f461]
- Updated dependencies [91beb98]
- Updated dependencies [16eddb5]
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/app-plugin-notification@2.0.0-beta.13
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/app-plugin-i18n@1.0.0-beta.26
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.12

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-i18n@1.0.0-beta.25
  - @nocobase/app-plugin-notification@2.0.0-beta.12

## 0.1.0-beta.11

### Patch Changes

- cc0bf33: Run outstanding sample data when enabled on existing databases. Write seed history only after a successful run and omit disabled sample seeds from dry-run plans. Apply the preview environment's sample data setting on every deployment and document the guidance for adding sample seeds to business changes.
- Updated dependencies [cc0bf33]
- Updated dependencies [4561d5f]
- Updated dependencies [87e3dac]
- Updated dependencies [52d0b0d]
- Updated dependencies [c12d990]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [78bdca8]
- Updated dependencies [91a8ff2]
- Updated dependencies [87e3dac]
- Updated dependencies [9acf418]
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/app-plugin-notification@2.0.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-client@4.0.0-beta.14

## 0.1.0-beta.10

### Minor Changes

- a6b9b74: Notify people instead of channels. Notification templates become notification kinds that declare a policy per channel type (`required`, `on` or `off`), and the notification service gains `notify(kind, { to: userIds, data, target, source, idempotencyKey })`, which applies each person's choices, reaches them through every channel type that can (in-app by user, email by account address, web-push by enabled device) and makes one ordinary `send()`; `send()` and `sendTransient()` are unchanged. Each person chooses channels per kind in the new `notificationPreferences` table through `GET`/`PUT /api/notifications/preferences`; required channels cannot be turned off. In-app items record their kind, category and source, and the inbox list filters by `category`. The plugins now own every notification page: the in-app client plugin registers the `/inbox` page and the header's inbox button with a pending-or-unread badge and exports inbox entry renderers and pending sources as extension points, replacing `NotificationInAppInbox` and `NotificationInAppProvider`; the notification client plugin registers System settings › Messages › Notifications (channels with a test send to yourself, kinds, and a filterable delivery log with retry) and Personal settings › Messages › Notifications, with channel type displays and personal sections as extension points, and web-push adds its devices section. The settings pages and their API check the new `notification` settings item (`read`, `manage`) instead of `page:notification.templates` and `page:notification.logs`, and `/api/notifications/templates` is replaced by `/api/notifications/kinds`. Projects and the notification example send with `notify()`; Projects drops its `inboxChannel` option. Both templates drop their copied inbox and notification template pages and only register the plugins, and Examples registers web-push with a sample channel.

### Patch Changes

- a6b9b74: `notify()` writes to each person in the language they chose, as one send: the users plugin tells the notification plugin each person's language through the new `notificationUserLocalesToken`, and the user preferences service gains `getForUsers(userIds, key)`. A repeated `notify()` call returns the first send only when it is the same request (kind, people, data, target and source, with dates compared by their instant; data `notify()` cannot compare, such as a `Map`, is refused); another request under the same idempotency key, including a direct `send()`, fails with `IDEMPOTENCY_KEY_CONFLICT`. Channels can name the key the delivery log files a recipient under with `recipientKey()`, and web-push files each push under its device, so the delivery log finds every device's push. Saving the same personal notification choice from two places at once no longer fails.
- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
  - @nocobase/app-client@4.0.0-beta.12
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-plugin-notification@2.0.0-beta.10
  - @nocobase/app-plugin-i18n@1.0.0-beta.24
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.9

### Patch Changes

- 761fb01: Preserve API request IDs when reporting failed account, push and demo operations through the application toaster.
- Updated dependencies [761fb01]
  - @nocobase/app-client@4.0.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.23

## 0.1.0-beta.8

### Patch Changes

- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/app-plugin-authentication@2.0.0-beta.21
  - @nocobase/app-plugin-i18n@1.0.0-beta.23
  - @nocobase/app-plugin-notification@2.0.0-beta.9

## 0.1.0-beta.7

### Minor Changes

- a2a6385: Add Russian (ru-RU) and Korean (ko-KR) to the plugins Studio uses, and correct terminology in their existing translations: an issue is a task (it was translated as a magazine issue or a problem in several languages), a runtime is an execution environment, Agent and My Agent stay consistent, and an issue's executor and the backlog status read correctly. The remaining English strings in the agents plugin's translations are translated. Calendars follow Russian and Korean, and a browser asking for Traditional Chinese (zh-HK, zh-Hant-TW) now lands on zh-TW instead of zh-CN.

### Patch Changes

- Updated dependencies [7508a76]
- Updated dependencies [fb4659d]
- Updated dependencies [1cda4c3]
- Updated dependencies [7d970d6]
- Updated dependencies [bb1dff2]
- Updated dependencies [a2a6385]
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/db@1.0.0-beta.26
  - @nocobase/app-plugin-notification@2.0.0-beta.6
  - @nocobase/app-plugin-i18n@1.0.0-beta.22
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.9

## 0.1.0-beta.6

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [6cc8acf]
- Updated dependencies [9933a9a]
- Updated dependencies [1e018f1]
- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-client@4.0.0-beta.7
  - @nocobase/app-plugin-authentication@2.0.0-beta.18
  - @nocobase/db@1.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/app-plugin-i18n@1.0.0-beta.20
  - @nocobase/app-plugin-notification@2.0.0-beta.4

## 0.1.0-beta.5

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [88d35b8]
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/app-plugin-authentication@2.0.0-beta.17
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-plugin-i18n@1.0.0-beta.19
  - @nocobase/app-plugin-notification@2.0.0-beta.3

## 0.1.0-beta.4

### Patch Changes

- b6934ad: Expose notification email configuration helpers from `@nocobase/app-plugin-notification-providers/config` and mailer contracts and validation from `@nocobase/mailer/config`, without loading sending runtimes. Preserve notification validation, optional private environment mappings and application overrides. Migrate application templates and configuration examples to the new import. Freeze and deprecate the published `@nocobase/app-server/mailer` API while retaining existing behavior for applications that still depend on it.
- Updated dependencies [b6934ad]
- Updated dependencies [d3f0c92]
- Updated dependencies [a0b4568]
- Updated dependencies [12b1f64]
- Updated dependencies [b6934ad]
- Updated dependencies [5ce4a7c]
- Updated dependencies [b6934ad]
- Updated dependencies [171f7fb]
  - @nocobase/app-plugin-authentication@2.0.0-beta.16
  - @nocobase/app-client@4.0.0-beta.5
  - @nocobase/app-server@3.0.0-beta.5
  - @nocobase/app-plugin-notification@2.0.0-beta.2
  - @nocobase/db@1.0.0-beta.24

## 0.1.0-beta.3

### Patch Changes

- 05f800a: Publish editable file upload/preview and notification delivery-log UI through the UI Library. Install `@nocobase/file-component-ui` or `@nocobase/notification-logs-ui` with shadcn, and merge their bundled locale resources into the consuming application. Existing application-owned copies remain usable; reconcile upstream changes while preserving customizations. The default template keeps its File UI installation path and now tracks the UI Library source.

  Remove plugin-owned Registry recipes, their build/materialize commands, the Registry example plugin, and the `registry` capability from the plugin scaffold. Plugins can continue to install UI Library items into their own client source. Update plugin development guidance to use this single source distribution channel.

  Preserve custom file download callbacks for images opened from FileList, including preview toolbar and fallback downloads.

- Updated dependencies [05f800a]
  - @nocobase/app-plugin-notification@2.0.0-beta.1

## 0.1.0-beta.2

### Minor Changes

- f8f64ad: Register SMTP, Resend, Feishu webhook, DingTalk webhook, in-app and Web Push as concrete channel classes. Share message validation and preparation with the retained compatibility factories, mark these factories as deprecated with their replacement classes, and resolve host-owned inbox and push services through the channel context container. Keep the email, IM, in-app and Web Push message handlers available to existing third-party Providers through dedicated compatibility modules. Official channel registration uses registerChannelType exclusively; deprecated registration calls are confined to compatibility modules and tests.

### Patch Changes

- f8f64ad: Remove the Notification TestAdapter protocol, built-in form descriptors, generic test-send routes and permission, and test client methods. Channel classes now implement only their delivery lifecycle. Existing send/sendTransient contracts, retries, logs, and inbox records remain unchanged.

  Applications should remove test buttons and test API clients, then verify delivery through their business flows or a server-side send() call. Log pages must read provider identities from recorded deliveries rather than test target metadata. Update the notification Skill and example guidance to match, and republish consumers against the new notification package line.

  Explicitly include Node.js types in both application templates' client typechecks, whose shared contracts reference server package sources in the workspace, so compilation no longer depends on the removed notification test imports to load those types.

- Updated dependencies [f8f64ad]
- Updated dependencies [f8f64ad]
  - @nocobase/app-plugin-notification@2.0.0-beta.0
  - @nocobase/app-server@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.12

## 0.1.0-beta.1

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- Updated dependencies [1952789]
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-i18n@1.0.0-beta.18
  - @nocobase/app-plugin-notification@1.0.0-beta.29
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.0

## 0.1.0-beta.0

### Minor Changes

- 1de333f: Add a reusable Web Push notification channel with encrypted owner-bound device subscriptions, persistent VAPID configuration, scoped notification worker, device preferences and test notifications. Reuse notification queue retries and remove expired devices. The plugin uses fixed `/api/webPush` endpoints and framework browser conventions, with branding options and named service hooks for authorization, foreground takeover and subscription initialization.

  Accept application language identifiers with English fallback, retain device enablement on renewed subscriptions, and return standard device API responses. Validate scoped click URLs and reject serialized payloads above 3993 UTF-8 bytes before queueing, reserving encryption overhead within 4096 bytes.

### Patch Changes

- @nocobase/app-server@3.0.0-beta.0

## 0.0.1

### Patch Changes

- Add encrypted Web Push subscriptions, the notification channel and reusable device preferences.
