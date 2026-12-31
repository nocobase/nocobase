# @nocobase/app-plugin-notification-providers

## 3.0.0-beta.4

### Minor Changes

- 1d01ef7: Failed notification deliveries now say what went wrong and how to fix it, in the delivery log, the delivery details and the result of a test send. A test send waits for its first attempt, so a failed test no longer shows as sent. A channel type explains its own error codes with an optional static `describeError({ code, category })`; SMS, email, group bot and browser push channels provide it in all 12 languages. Failed browser pushes now carry stable `PUSH_*` codes.

### Patch Changes

- 9932395: Update LDAP, mail and agent dependencies to address security advisories and preserve token reporting for agents using earlier ACP responses.
- Updated dependencies [0b6afc3]
- Updated dependencies [95224fb]
- Updated dependencies [820f016]
- Updated dependencies [1d01ef7]
- Updated dependencies [958bd4c]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [9932395]
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [ceeebd2]
- Updated dependencies [fc6a48b]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/app-plugin-notification@3.0.0-beta.6
  - @nocobase/i18n@3.0.0-beta.3
  - @nocobase/mailer@3.0.0-beta.3

## 3.0.0-beta.3

### Minor Changes

- f04a12b: Send notifications to WeCom groups through a group bot, and name Feishu, DingTalk and WeCom group bots as such in every language. The WeCom group bot takes only a webhook address: remove `secret` from an existing `wecom-webhook` provider. A channel type can now limit the entries an option offers with `optionsWhere`, and a channel's reported problem can link to another page of the application.

### Patch Changes

- f04a12b: Stop sending invitations and email notifications to placeholder addresses ending in `.invalid`, which accounts created by an authenticator without an email address carry.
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
  - @nocobase/app-plugin-authentication@3.0.0-beta.4
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/app-plugin-notification@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.2

## 3.0.0-beta.2

### Patch Changes

- 2bab457: Update archive diagnostics for tar 8 and patch database, email, document extraction, WebSocket and web push dependencies.

  MySQL 8 connections and backups using `caching_sha2_password` without TLS can fail on first login or after a server restart. Enable verified TLS before upgrading. Only on a trusted network, if TLS is unavailable, explicitly set `driverOptions.allowPublicKeyRetrieval: true` on the connection to allow retrieval of the server public key.

- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [eac8722]
- Updated dependencies [35873b0]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [fc6a48b]
- Updated dependencies [45c135f]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [c377b0f]
- Updated dependencies [16ec355]
- Updated dependencies [9e91683]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/mailer@3.0.0-beta.2
  - @nocobase/app-plugin-notification@3.0.0-beta.3
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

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

- 5879c10: System settings › Notifications opens the dialog adding a channel at a given type from a link, such as `?add=email` from Authentication when no mailer sends its emails. An email channel's mail server sign-in needs both a user name and a password, or neither, and the dialog says which one is missing before saving. When the server refuses the configuration, its reasons show under the fields they name, and any other reason is listed in the dialog's alert instead of only saying that saving failed. An email channel's dialog names required email verification among what uses its mailer, and the channel cannot be deleted while it does. A stored email channel whose mailer password equals the mailer's name, such as `test`, is no longer shown as read only, defined by code and without its settings: the channel's mailer and the default mailer are read as the names they are, not as hidden secrets.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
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
- Updated dependencies [5879c10]
- Updated dependencies [02ed71b]
- Updated dependencies [94a6905]
- Updated dependencies [42944f8]
- Updated dependencies [0530f63]
- Updated dependencies [fbd0875]
- Updated dependencies [ebf826a]
- Updated dependencies [af5da5b]
- Updated dependencies [3b3e2a0]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/app-plugin-notification@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/mailer@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 1.0.0-beta.27

### Patch Changes

- 1e23ad0: **Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [05117b1]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [eb4004e]
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-plugin-notification@2.0.0-beta.22
  - @nocobase/app-plugin-authentication@2.0.0-beta.35

## 1.0.0-beta.26

### Minor Changes

- a8b2720: Customize notification templates by channel and language. Notification templates receive a validated public URL and decide whether to include it in email. The task example links to the task in email and keeps the inbox and Web Push summaries concise. The Channels tab explains how to enable links when the public origin is missing or invalid.

### Patch Changes

- Updated dependencies [a8b2720]
  - @nocobase/app-plugin-notification@2.0.0-beta.21

## 1.0.0-beta.25

### Minor Changes

- 31f20e4: Rebuild System settings › Notifications. Channels are read only: each shows its type name, whether it reaches users, the problems its configuration has (such as a DingTalk robot without a signing secret, or SMS without a source of phone numbers, which also turns its test off) and opens its settings, with secrets only as set or not set, and a `config.yml` guide for the channel types the installed plugins provide. Notification kinds show one column per message family, and a kind's editable text gets a live preview, a confirmation before unsaved text is lost, a way back to the built-in text and a saved message. The delivery log pages by number with a total, names the users of in-app deliveries, and refreshes its counts after a test or a retry. Channel types may now report problems with `diagnose()` and mark settings `status: 'set' | 'unset'` in `summarize()`; `GET /api/notifications/deliveries` accepts `page` beside `pageToken`, and the kind preview accepts an unsaved `draft`.

### Patch Changes

- 0be93bb: Manage named mailers, notification channels and mail providers through the runtime configuration API and CLI. Credentials are sealed per field and resetting an entry restores its deployment values.
- 1d0fb8d: Email transports no longer drop messages when more than four are sent at once. Submissions beyond the concurrency limit now wait in a bounded queue (1000 submissions for up to 60 seconds by default, both adjustable through the new optional `limits` argument of `createMailTransport()`, `createSmtpTransport()` and `createResendTransport()`), and a full or expired queue, a caller that gives up while waiting, or a closing transport returns a failure that may be retried with the same provider instead of a permanent one. A new `startBy` send option refuses a submission that has not started by then, checked again at the moment it would start, and notification email channels set it shortly before each delivery's deadline, so a message that never left the queue is retried instead of being recorded as an unknown result. `MailExecutions` keeps its previous behavior unless it is given a queue. SMTP transports now require Nodemailer 10.5.0 or later and keep a pool of reusable connections, one per concurrent submission; cancelling one submission closes only its own connection, and a message is never resubmitted after its connection breaks. Resend requests no longer follow redirects, honor `Retry-After`, classify error answers that are not JSON, such as a proxy's 403, 429 or 502 page, by their HTTP status instead of reporting an unknown submission, and send an HTML-only message without an empty text part. SMTP failures keep the server's reply code as `responseCode`, and TLS and DNS failures count as network errors. Failures that can only happen while a connection is set up, before any message data is sent, are retried with the same provider: a refused or unreachable connection, a DNS failure, a failed TLS or STARTTLS upgrade that Nodemailer reports as `ETLS`, and an untrusted, expired or mismatched certificate, including when Nodemailer reports them as `ESOCKET` with the system error kept as `originalCode`. Any other socket or TLS failure, such as a corrupted TLS record carrying the reply to the message's data, reports an unknown submission and is never sent again, and a cancelled SMTP submission is reported as a timeout. Application mail senders pass `startBy` through to their transport, and configuration values are no longer hidden merely because a secret pattern could match below their path: a known value is judged by the secret paths that name it and by its actual children, so lists and ordinary objects under a pattern such as `channels.*.**.secret` stay visible while the credentials inside them stay hidden. A Resend success answer that is not a JSON object, such as `null`, reports an unknown submission.

  Notification channel credentials are redacted under any channel name, including names with a dot: webhook URLs, signing secrets, SMTP passwords, Resend API keys and Alibaba Cloud and Tencent Cloud SMS keys read `[redacted]` in `GET /api/config`, `nocobase config get` and exports. Feishu and DingTalk rejections no longer pass the provider's own message on, since it can quote a webhook token, a signature, a URL with a password or another credential: the result keeps the provider's error code and category with a fixed message, `IM Provider rate-limited the message.`, `IM Provider authentication failed.` or `IM Provider rejected the message.` Feishu and DingTalk network failures and unreadable answers report their error code with a fixed message instead of the underlying error's text, and a request cancelled while its answer is read reports an unknown submission. Feishu and DingTalk channels send `format: 'markdown'` messages as Markdown, DingTalk's rate limit `130101` is retried, a webhook that redirects is reported as a configuration problem, and provider answers larger than 64 KB are not read. Configuration checks now reject a Feishu or DingTalk channel with a missing or foreign webhook URL, a custom port or a non-text secret, and an SMS endpoint that is not a bare host name. SMS messages missing a variable their template needs are refused before they are queued, channel summaries describe SMS services other packages register, TLS failures before submission are retried, a request cancelled before or while its answer arrives reports `SMS_ABORTED`, a redirecting SMS endpoint reports the new `SMS_ENDPOINT_INVALID`, Alibaba Cloud's region refusals map to `SMS_REGION_NOT_ALLOWED`, Tencent Cloud secrets must be text and positional template variables are always sent in their numbered order. Email addresses may carry a display name, such as `Jane Doe <jane@example.com>`, but each must name exactly one mailbox, so a list or group can no longer reach several recipients through one address. The `email`, `smtp` and `resend` channels file such an address under its bare mailbox in the delivery log, so it is found by searching `jane@example.com` and shown as `ja***@example.com` without the display name, while the message itself still carries the display name. Message handling kept for legacy email Providers still accepts bare addresses only. The email channel type has a label, and Resend keeps its brand name in every language.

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
- Updated dependencies [957e1b5]
- Updated dependencies [585f28e]
- Updated dependencies [120b31c]
- Updated dependencies [723f1ba]
- Updated dependencies [18a8c01]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [aa32ebb]
- Updated dependencies [31f20e4]
- Updated dependencies [585f28e]
- Updated dependencies [8325ee5]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [585f28e]
- Updated dependencies [d39a6af]
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [b0bb42e]
- Updated dependencies [de55a43]
- Updated dependencies [9dc1490]
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-plugin-notification@2.0.0-beta.18
  - @nocobase/mailer@1.0.0-beta.4

## 1.0.0-beta.24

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
  - @nocobase/app-plugin-authentication@2.0.0-beta.31
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-plugin-notification@2.0.0-beta.17

## 1.0.0-beta.23

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-notification@2.0.0-beta.12

## 1.0.0-beta.22

### Minor Changes

- 87e3dac: Add an `sms` notification channel type with built-in Alibaba Cloud and Tencent Cloud services, private credential mappings, readable SMS error codes, test send and notification-rule support, and list the new channel type in the notification settings.

### Patch Changes

- 91a8ff2: Route SMS, SMS provider setup, verification codes, verified phone binding, step-up confirmation and their browser hooks to the right Skills from the application development Skill, and cross-link the notification, notification providers and verification Skills with the rule that one-time credentials never go through ordinary notification sends.
- Updated dependencies [cc0bf33]
- Updated dependencies [4561d5f]
- Updated dependencies [87e3dac]
- Updated dependencies [52d0b0d]
- Updated dependencies [1b92cdb]
- Updated dependencies [78bdca8]
- Updated dependencies [91a8ff2]
- Updated dependencies [87e3dac]
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/app-plugin-notification@2.0.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.26

## 1.0.0-beta.21

### Minor Changes

- a6b9b74: Notify people instead of channels. Notification templates become notification kinds that declare a policy per channel type (`required`, `on` or `off`), and the notification service gains `notify(kind, { to: userIds, data, target, source, idempotencyKey })`, which applies each person's choices, reaches them through every channel type that can (in-app by user, email by account address, web-push by enabled device) and makes one ordinary `send()`; `send()` and `sendTransient()` are unchanged. Each person chooses channels per kind in the new `notificationPreferences` table through `GET`/`PUT /api/notifications/preferences`; required channels cannot be turned off. In-app items record their kind, category and source, and the inbox list filters by `category`. The plugins now own every notification page: the in-app client plugin registers the `/inbox` page and the header's inbox button with a pending-or-unread badge and exports inbox entry renderers and pending sources as extension points, replacing `NotificationInAppInbox` and `NotificationInAppProvider`; the notification client plugin registers System settings › Messages › Notifications (channels with a test send to yourself, kinds, and a filterable delivery log with retry) and Personal settings › Messages › Notifications, with channel type displays and personal sections as extension points, and web-push adds its devices section. The settings pages and their API check the new `notification` settings item (`read`, `manage`) instead of `page:notification.templates` and `page:notification.logs`, and `/api/notifications/templates` is replaced by `/api/notifications/kinds`. Projects and the notification example send with `notify()`; Projects drops its `inboxChannel` option. Both templates drop their copied inbox and notification template pages and only register the plugins, and Examples registers web-push with a sample channel.

### Patch Changes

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
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-plugin-notification@2.0.0-beta.10
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.20

### Patch Changes

- dd0a34f: Upgrade SMTP sending to Nodemailer 10 with its bundled declarations and security fixes. The framework's Node.js 24 requirement already satisfies Nodemailer 10's Node.js 20 minimum.

  Align Notification Providers' SMTP test dependency with the shared transport so its mocks intercept the runtime version.

- Updated dependencies [dd0a34f]
  - @nocobase/mailer@1.0.0-beta.3
  - @nocobase/app-server@5.0.0-beta.5

## 1.0.0-beta.19

### Minor Changes

- a2a6385: Add Russian (ru-RU) and Korean (ko-KR) to the plugins Studio uses, and correct terminology in their existing translations: an issue is a task (it was translated as a magazine issue or a problem in several languages), a runtime is an execution environment, Agent and My Agent stay consistent, and an issue's executor and the backlog status read correctly. The remaining English strings in the agents plugin's translations are translated. Calendars follow Russian and Korean, and a browser asking for Traditional Chinese (zh-HK, zh-Hant-TW) now lands on zh-TW instead of zh-CN.

### Patch Changes

- Updated dependencies [fb4659d]
- Updated dependencies [7d970d6]
- Updated dependencies [bb1dff2]
- Updated dependencies [a2a6385]
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/app-plugin-notification@2.0.0-beta.6
  - @nocobase/i18n@2.0.0-beta.2

## 1.0.0-beta.18

### Minor Changes

- 4411984: Configure named application mailers once for password reset, user invitations and email notifications. App-server validates `mailers`, adds explicit environment mappings and a private startup snapshot, and registers a `MailSenderFactory` from which Authentication, Users and each email notification channel create their own exclusive sender and close it after stopping their own work, so closing one never affects another. Legacy inline senders, channel selection and standalone Auth, Provider factories and hand-composed hosts keep working without new arguments. New applications can send reset and invitation emails without installing Notification. Restart after changing email configuration; configuration reload does not hot-switch active senders.

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/mailer@1.0.0-beta.2
  - @nocobase/app-plugin-notification@2.0.0-beta.4

## 1.0.0-beta.17

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-plugin-notification@2.0.0-beta.3

## 1.0.0-beta.16

### Minor Changes

- b6934ad: Expose notification email configuration helpers from `@nocobase/app-plugin-notification-providers/config` and mailer contracts and validation from `@nocobase/mailer/config`, without loading sending runtimes. Preserve notification validation, optional private environment mappings and application overrides. Migrate application templates and configuration examples to the new import. Freeze and deprecate the published `@nocobase/app-server/mailer` API while retaining existing behavior for applications that still depend on it.

### Patch Changes

- Updated dependencies [a0b4568]
- Updated dependencies [b6934ad]
- Updated dependencies [5ce4a7c]
- Updated dependencies [b6934ad]
- Updated dependencies [171f7fb]
  - @nocobase/app-server@3.0.0-beta.5
  - @nocobase/app-plugin-notification@2.0.0-beta.2
  - @nocobase/mailer@0.1.0-beta.1

## 1.0.0-beta.15

### Major Changes

- f8f64ad: Remove the Notification TestAdapter protocol, built-in form descriptors, generic test-send routes and permission, and test client methods. Channel classes now implement only their delivery lifecycle. Existing send/sendTransient contracts, retries, logs, and inbox records remain unchanged.

  Applications should remove test buttons and test API clients, then verify delivery through their business flows or a server-side send() call. Log pages must read provider identities from recorded deliveries rather than test target metadata. Update the notification Skill and example guidance to match, and republish consumers against the new notification package line.

  Explicitly include Node.js types in both application templates' client typechecks, whose shared contracts reference server package sources in the workspace, so compilation no longer depends on the removed notification test imports to load those types.

### Minor Changes

- f8f64ad: Register SMTP, Resend, Feishu webhook, DingTalk webhook, in-app and Web Push as concrete channel classes. Share message validation and preparation with the retained compatibility factories, mark these factories as deprecated with their replacement classes, and resolve host-owned inbox and push services through the channel context container. Keep the email, IM, in-app and Web Push message handlers available to existing third-party Providers through dedicated compatibility modules. Official channel registration uses registerChannelType exclusively; deprecated registration calls are confined to compatibility modules and tests.

### Patch Changes

- Updated dependencies [f8f64ad]
- Updated dependencies [f8f64ad]
  - @nocobase/app-plugin-notification@2.0.0-beta.0
  - @nocobase/app-server@3.0.0-beta.2

## 0.2.0-beta.14

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- Updated dependencies [1952789]
  - @nocobase/app-plugin-notification@1.0.0-beta.29
  - @nocobase/i18n@2.0.0-beta.1

## 0.2.0-beta.13

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-plugin-notification@1.0.0-beta.28
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/service-provider@0.0.2-beta.2

## 0.2.0-beta.12

### Patch Changes

- 9e99702: Add a lightweight SMTP/Resend mailer and host email service using the existing notification channel configuration. Built-in notification email Providers delegate to the shared transport implementation while retaining their registration and submission-result contracts. Email diagnostics now use fixed messages that cannot expose provider bodies or credentials.

  Add explicitly enabled automatic password recovery through the host mailer, with bounded background submission, account-independent rate limiting, account-state checks. Existing custom senders remain available when no password reset switch is declared; explicit disablement or disabling password sign-in closes all reset endpoints. Only automatic recovery defaults to revoking existing sessions, and explicit session configuration wins.

  Register the host mailer in both templates and Studio, add bilingual reset success and retry feedback, and show opt-in recovery in Studio's example configuration. Operators must explicitly enable recovery and configure an enabled SMTP/Resend channel in their deployment; existing deployments are not modified.

  Automatic credential links require an explicitly configured public origin (`app.publicOrigin` / `APP_PUBLIC_ORIGIN`), or a direct Better Auth consumer's restricted host configuration, so a client-controlled Host cannot choose the reset-link destination. Custom sender configuration remains compatible.

  Reject malformed SMTP authentication settings when validating email channel availability.

  Keep default SMTP password and Resend API key environment mappings optional and secret in deployment manifests. Applications may explicitly require selected credentials, while enabled email channels still validate their configuration.

  Space recovery links on reset error pages in both templates and Studio, allowing them to wrap on narrow screens.

  Request-logging middleware remains unchanged. Default email links first reach a token-bearing API path, which request path/message logs may record. Default output sanitizes token query values in Referer strings, while raw/custom outputs may still retain them; deployment and request-log protection need separate follow-up before exposing this flow.

- Updated dependencies [9e99702]
  - @nocobase/mailer@0.1.0-beta.0
  - @nocobase/app-server@2.0.0-beta.6

## 0.2.0-beta.11

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-notification@1.0.0-beta.27
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 0.2.0-beta.10

### Patch Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.
- Updated dependencies [e123790]
  - @nocobase/app-server@2.0.0-beta.0
  - @nocobase/app-plugin-notification@1.0.0-beta.22

## 0.2.0-beta.9

### Patch Changes

- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [463a7a8]
- Updated dependencies [7dbc54b]
- Updated dependencies [7dbc54b]
- Updated dependencies [3f01f61]
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [be0fbbd]
- Updated dependencies [0b933b3]
- Updated dependencies [0b933b3]
- Updated dependencies [be0fbbd]
- Updated dependencies [be0fbbd]
- Updated dependencies [21d274c]
  - @nocobase/app-server@1.0.0-beta.33
  - @nocobase/app-plugin-notification@1.0.0-beta.21
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.8

### Patch Changes

- 9291dbb: Pass `locales` the same way on the client and the server

  `defineClientPlugin`, `defineServerPlugin` and both sides' `defineAppRuntime` now accept the `locales/index.ts` module itself or a function importing it, typed as the new `LocalesContribution` from `@nocobase/i18n`, which also exports `resolveLocalesContribution` to turn either into the module. Previously the client took only the module and the server only a function, so a plugin wired the same file two different ways. The module is the recommended form on both sides: each language in it is already a separate dynamic import, so importing the map statically loads no translations early. Existing `locales: () => import('./locales/index.js')` declarations keep working unchanged. `@nocobase/app-server` exports `AppServerPluginLocales` for the widened type and keeps `AppServerPluginLocalesLoader` as a deprecated alias. The bundled plugins, the application templates' `server/runtime.ts` and plugins generated by `create-plugin` now import their server locales statically.

- Updated dependencies [9291dbb]
- Updated dependencies [9291dbb]
- Updated dependencies [ec4b764]
- Updated dependencies [e77641b]
- Updated dependencies [e77641b]
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/app-server@1.0.0-beta.32
  - @nocobase/app-plugin-notification@0.1.0-beta.20
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.7

### Minor Changes

- ffafc2a: Use unique Channel map keys for sending, test sending, runtime isolation and retries. Preserve message types separately in delivery records and reject retries after the original Channel or Provider becomes unavailable. Migrate existing Channel identities and update application configuration and integration guidance.
- ffafc2a: Replace actionUrl with a validated route-or-URL target. Render internal inbox routes through the application Router and full URLs through native links. Add nullable target storage without converting historical links, expose test-send target fields, and include only URL targets in IM messages. Legacy actionUrl values are ignored.
- ffafc2a: Replace notification configuration with named single-Provider Channels and send complete messages through a Channel-keyed map. Validate all messages before enqueueing, deliver native recipients independently, and retain retries bound to the original Channel and Provider. Simplify the test form and remove Provider instance names from delivery records with a new migration.

### Patch Changes

- ffafc2a: Move notification documentation to the root documentation site, keep plugin packages focused on their published Skills, and simplify Delivery retry status and configuration.
- Updated dependencies [8f1ead4]
- Updated dependencies [77d34b6]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [a1a8690]
  - @nocobase/app-server@1.0.0-beta.24
  - @nocobase/app-plugin-notification@0.1.0-beta.15

## 0.2.0-beta.6

### Patch Changes

- a60decd: Require an explicit absolute baseDir for Server plugins and resolve migrations, seeds, jobs, and package metadata from the loaded plugin copy. Generate and validate database task manifests during builds so TypeScript and JavaScript share source checksums, with verified legacy JavaScript history conversion and synchronized plugin scaffolding and application templates.
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [a60decd]
- Updated dependencies [1a85a86]
- Updated dependencies [63db898]
  - @nocobase/app-server@1.0.0-beta.15
  - @nocobase/app-plugin-notification@0.1.0-beta.9
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.5

### Minor Changes

- 426bd48: Remove logical IM `target` recipients and make `send().to` optional so Webhook Providers can be selected directly by Provider name or fan-out strategy.

### Patch Changes

- Updated dependencies [a009e2d]
- Updated dependencies [426bd48]
  - @nocobase/app-server@1.0.0-beta.10
  - @nocobase/i18n@1.0.0-beta.3
  - @nocobase/app-plugin-notification@0.1.0-beta.7

## 0.2.0-beta.4

### Patch Changes

- 0a3fa83: Ship package changelogs, return stable localized error envelopes for notification-owned failures, and show user-facing Channel and Provider labels in notification logs.
- 0a3fa83: Require stable send idempotency keys, expose ordered notification status observation and reason-required Delivery retry APIs, persist inferred retry resolutions and Provider idempotency windows, and declare built-in Provider idempotency capabilities.
- Updated dependencies [e3fa827]
- Updated dependencies [0a3fa83]
- Updated dependencies [0a3fa83]
- Updated dependencies [0a3fa83]
  - @nocobase/app-server@1.0.0-beta.9
  - @nocobase/app-plugin-notification@0.1.0-beta.6

## 0.2.0-beta.3

### Patch Changes

- 52d1107: Declare each peer dependency once, dropping the devDependency that used to accompany it.

  The pairing was required on the grounds that a peer range is wide enough for development to drift off this repository's copy. It is not: pnpm installs a peer and links it into the plugin's own `node_modules`, resolving `workspace:^` to the same package `workspace:*` would. A plugin with the devDependency removed still links, typechecks, builds, and tests against it — verified against a clean install with every plugin's `node_modules` deleted first.

  What remained was a second declaration that changed nothing and had to be kept in step with the first. `pnpm peers:check` no longer asks for it, and `create-plugin` no longer emits it.

- Updated dependencies [52d1107]
- Updated dependencies [52d1107]
- Updated dependencies [52d1107]
  - @nocobase/app-plugin-notification@0.1.0-beta.5

## Unreleased

### Minor Changes

- Contribute Email and IM test adapters and server-only Provider configuration
  validation to the notification core. Remove the package-owned test routes and
  embedded test page so Provider credentials never cross the public descriptor
  seam. Register definitions through the narrow notification extension
  registry instead of depending on the complete manager service.

## 0.2.0-beta.2

### Minor Changes

- 1527426: Declare identity-sensitive runtime packages as peer dependencies of every plugin.

  A plugin used to list `@nocobase/app-server`, `@nocobase/db`, `@nocobase/service-provider`, `@nocobase/i18n`, `@nocobase/queue`, `@nocobase/app-portal-sdk`, and the plugins it builds on among its `dependencies`. Each of these carries state that only works while exactly one copy of the module exists in the process: `ServiceContainer` keys its bindings by the token object itself, React contexts match only the provider created from the same module, and `@nocobase/queue` registers job classes into a global `Locator`. A `dependencies` range lets a package manager install a second copy to satisfy it, which splits that state.

  The monorepo could never show the problem, because `workspace:` links every consumer to one directory. It appears once a plugin is installed from a registry into an application, and it appears at runtime rather than at install time: a service that is registered reports `Service "..." is not registered`, or a context reads `undefined` under a mounted provider.

  Each of these packages is now a peer dependency paired with a devDependency. The peer is the published contract that makes the installing application provide the single copy; the devDependency pins this repository's copy for development and tests, which the deliberately wide peer range does not. Applications built from the templates are unaffected — they already install every one of these packages directly, which is what satisfies the new peer ranges.

  `pnpm plugin:create` generates the same shape, and `pnpm peers:check` enforces it in CI.

### Patch Changes

- c64802c: Harden notification packaging, Provider error redaction, in-app pagination and input validation, migration coverage, Agent Skill safety, localization, and production demo-route defaults.
- Updated dependencies [174eab5]
- Updated dependencies [c64802c]
- Updated dependencies [1527426]
- Updated dependencies [174eab5]
- Updated dependencies [174eab5]
- Updated dependencies [c64802c]
  - @nocobase/app-server@1.0.0-beta.4
  - @nocobase/app-plugin-authentication@0.1.0-beta.5
  - @nocobase/app-plugin-authorization@0.2.0-beta.4
  - @nocobase/app-plugin-notification@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.1

### Minor Changes

- ac3f033: Export every server plugin from its package's `./server` entry point, and update application composition, plugin discovery, and generated plugins to use the unified entry point.

### Patch Changes

- fb1a752: Unify Client and Server application composition around the explicit `serviceProviders` contribution and rename Client React tree contributions to `reactProviders`.

  Replace Client bootstrap modules with application-owned ServiceProvider lifecycle hooks, make the default Client start through `ClientApplication` and render through the Browser host, and update built-in plugins and runtime inspection to the new static contribution protocol.

- Updated dependencies [948304d]
- Updated dependencies [78cf0a2]
- Updated dependencies [ac3f033]
- Updated dependencies [fb1a752]
- Updated dependencies [ac3f033]
- Updated dependencies [78cf0a2]
- Updated dependencies [fb1a752]
- Updated dependencies [fb1a752]
  - @nocobase/app-server-kit@0.1.0-beta.3
  - @nocobase/app-plugin-authentication@0.1.0-beta.4
  - @nocobase/app-plugin-notification@0.1.0-beta.1
  - @nocobase/app-plugin-authorization@0.2.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.1-beta.0

### Patch Changes

- 8438765: Add Resend, Feishu, and DingTalk notification Providers; allow Feishu and DingTalk to be enabled together with logical IM targets and channel-scoped `single` or `all` Provider routing; add provider-aware recipient resolution and structured delivery errors; add an access-controlled Notification logs page to Hub settings; and document secure template configuration and authenticated Provider verification.
- Updated dependencies [b049266]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [ce4eab8]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [8438765]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
  - @nocobase/app-server-kit@0.1.0-beta.2
  - @nocobase/app-plugin-authentication@0.1.0-beta.3
  - @nocobase/app-plugin-authorization@0.2.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.0
  - @nocobase/app-plugin-notification@0.0.2-beta.0

## 0.1.0

### Minor Changes

- 934d246: Add the built-in notification channels and providers.
