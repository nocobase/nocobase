# Integration and Configuration

Import `notificationServiceToken` from `@nocobase/notification` on the server. Resolve it from the application container, register each business template with `notifications.templates.register()` during provider boot, and call `notifications.send({ to: { users: userIds }, template, data })` after the business transaction commits. Use `@nocobase/notification/shared` for browser types and `@nocobase/notification/testing` for isolated tests.

Register the core Server plugin before the in-app and built-in Provider plugins. Register their Client plugins for the desired logs and inbox UI. Apply plugin migrations. Register end-user notification plugins only when the product needs them.

Delivery tasks run on the application's jobs service (`JobExecutorServiceProvider` from `@nocobase/app-server/jobs`) under the `@nocobase/app-plugin-notification` scope; the plugin sets its executor up on start and shuts it down with the application. `notification.jobs` names the `jobs` configuration they run on; left out, they follow `jobs.default`, and a name that `jobs` does not define stops the application from starting. The memory adapter serves one process, so run more than one instance on a `redis` jobs configuration. Deliveries are persisted before they are submitted, so the reconciler resubmits any task a stopped process lost.

`notification.channels` is a name-to-configuration map. Keys must be non-empty trimmed names of at most 100 characters. Each entry has a `type`, optional `enabled` (default true), and flat type-specific settings. Type identifiers are globally unique. `provider` is a deprecated compatibility alias: use either field, or both with identical values; conflicting, empty or padded identifiers fail validation. `name` and `providers` are not Channel configuration fields. A disabled placeholder may omit the discriminator or refer to an unregistered type; supplied discriminators must still be valid and agree. Duplicate YAML keys are configuration errors.

Application configuration snapshots populate both aliases for channels with a valid discriminator after loading, merging defaults, environment overrides, and reloading; source layers and configuration files retain the original spelling. Existing business code may continue reading `config.provider`, which is marked `@deprecated`; new code should read `config.type`. Disabled placeholders without a discriminator stay unchanged.

Use `NotificationConfigInput` for code defaults and standalone manager input, accepting either discriminator. Use `app.config.get<NotificationConfig>('notification')` for application reads: its channel entries retain the required `provider: string` type for existing consumers. `type` remains optional in this legacy-compatible type so existing provider-only code defaults still compile. Class extensions continue receiving a `ChannelConfig` with `type`; the application-level compatibility alias is not passed to their constructors.

```yaml
mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    from: notifications@example.com
notification:
  channels:
    system-email:
      type: email
      # mailer: system
    ops-feishu:
      type: feishu-webhook
      webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/replace-with-the-token
    inbox:
      type: in-app
  retry:
    maxAttempts: 1
    intervalMs: 5000
```

`notification.rateLimits` limits each signed-in person per action: `channelTest` and `deliveryRetry` default to `{ max: 10, windowMs: 60000 }`, `kindPreview` and `preferencesUpdate` to `{ max: 60, windowMs: 60000 }`. Past the limit the route answers 429 `RATE_LIMITED` with `Retry-After`. Counters are kept in each process.

`notification.retry.maxAttempts` is the maximum number of automatic attempts for one Delivery, including the first attempt; it defaults to `1`, so automatic retries are disabled by default. `notification.retry.intervalMs` is the fixed wait between automatic attempts and defaults to `5000` milliseconds. A validated Provider `Retry-After` hint takes precedence over this interval.

YAML values are literal; `${NAME}` is not interpolated. The application maps environment variables in `server/config/notification.ts`. `defineMailChannelsConfig` from `@nocobase/app-plugin-notification-providers/config` supports both discriminators without starting a notification plugin. This pure configuration entry does not load email transports or provider SDKs. Its default `SMTP_PASSWORD` mapping targets `channels.system-email.auth.pass`; for legacy inline marketing channels, add `RESEND_API_KEY: envString('channels.marketing-email.apiKey', { secret: true, required: false })` for a legacy marketing channel. SMTP supports `host`, `port`, `secure`, `auth`, `from`, and `replyTo`; Resend uses `apiKey`, `from`, and optional `replyTo`. Webhook Providers use `webhookUrl` and optional signing `secret`. Feishu requires HTTPS on `open.feishu.cn` or `open.larksuite.com`; DingTalk requires HTTPS on `oapi.dingtalk.com`. Redirects are rejected. Keep credentials out of public descriptors and logs.

Keep Channel names and Provider identifiers stable while deliveries remain pending or retryable. Removing, disabling, or changing a Channel's Provider prevents the old Delivery from being retried elsewhere.

## Stores and configuration

The plugin installs database stores for deliveries, preferences and template text. To replace a store, call `notifications.useDeliveryStore(store)`, `notifications.usePreferenceStore(store)` or `notifications.useTemplateStore(store)` during provider boot before activation or the first send. Each accepts an instance or a lazy factory. In tests use `createTestNotificationRuntime` and the corresponding memory stores from `@nocobase/notification/testing`. A custom delivery store implements `pruneExpired({ before, batchSize })` to participate in retention cleanup.

On clusters use a shared jobs backend for the hourly cleanup schedule. Set `notification.logs.retentionDays` (default 90, 0 disables cleanup) and `notification.logs.pruneBatchSize` (default 100, range 1–500). `defineMailChannelsConfig` makes both settings writable by default. Changes apply on the next cleanup run without a restart. The validator rejects invalid batch sizes. If a custom host bypasses validation, the scheduler falls back to 100. Cleanup skips any dispatch with a pending, preparing, submitting, retrying or unknown delivery.

Read `GET /api/notifications/dispatches` with `pageSize` and the previous `meta.nextPageToken` as `pageToken`. Read one dispatch at `/api/notifications/dispatches/{dispatchId}`. Require the notification settings read grant. Ejected legacy log and kind routes remain compatible. Follow their successor links when migrating.

For a custom host, register the exported `NOTIFICATION_NAMESPACE` / `notificationServerLocales` and `IN_APP_NOTIFICATION_NAMESPACE` / `inAppNotificationServerLocales` pairs with the host `I18nRuntime`, initialize it, then mount its request i18n middleware before the core logs and in-app routers. Every failure is the application's standard error body, `{ error: { code, status, reason, domain, message, localizedMessage?, fieldViolations?, metadata?, requestId } }`, with domain `notifications` for this plugin and `notificationInApp` for the inbox. Clients branch on `reason` (`ApiClientError.reason` in the browser), never on `message`; `localizedMessage.message` is the text already translated into the request's locale, and `metadata` carries the translation parameters such as a field `name`. Authentication middleware retains its owning plugin's error contract.

The in-app router must derive the current user from trusted authentication state. Never accept a client-supplied user id as the current identity. Its write endpoints need no CSRF token: the authentication plugin rejects a cookie-authenticated write from an untrusted origin with 403 `INVALID_CSRF_ORIGIN`.

The inbox is owned by `@nocobase/app-plugin-notification-in-app` and lives under `/api/notificationInApp`. List the current user's messages with `GET /api/notificationInApp/messages`. `pageSize` must be an integer from 1 through 100 (default 20). When `meta.nextPageToken` is present, pass that opaque value back as `pageToken`; do not parse, edit, or manufacture tokens. Writes are custom methods, `POST /api/notificationInApp/messages/{messageId}/markRead`, `.../markUnread` and `POST /api/notificationInApp/messages/markAllRead`, plus `DELETE /api/notificationInApp/messages/{messageId}`; see that plugin's Skill for their contract.

## Delivery verification

Verify channels through the normal business flow or a server-side command resolving `notificationServiceToken` and calling `send()` with a complete message. Use the returned notification ID to inspect delivery and attempts through the protected logs API. In-app delivery requires an explicit application user ID; it does not infer a recipient from the current session. See [Sending notifications](sending-notifications.md) for input examples.

The running application documents the log routes under the `Notification` tag at `/api/swagger/docs` (JSON at `/api/swagger`, signed in). Their operation IDs are `notificationsListDispatches` and `notificationsGetDispatch`. The plugin does not expose a generic HTTP send endpoint or test form metadata. An application-owned send endpoint must enforce its business authorization and recipient rules.

Verification creates a real delivery. Scope the channel and recipient before sending, and preserve existing logs, including historical test notifications.

Prefer `type: email` with application mailers. Declare `defineMailersConfig` and explicit `mailerEnvironment` mappings from `@nocobase/app-server/mailers/config`. Validated mailer changes apply on the next submission without a restart. Every email Channel, including legacy inline SMTP/Resend Channels and their mappings, creates an exclusive sender through the application's `MailSenderFactory` and closes it with itself.
