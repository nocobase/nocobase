---
name: nocobase-app-plugin-notification
description: 'Use when agents need to integrate, configure, send, inspect, or diagnose NocoBase notifications based on app-plugin-notification.'
argument-hint: '[action: explain|integrate|configure|send|inspect|diagnose] [channel-or-notification-id]'
allowed-tools: Bash, Read, Write, Grep, Glob
owner: notification
version: 2.0.0
last-reviewed: 2026-10-21
risk-level: medium
metadata:
  domain-owner: '@nocobase/app-plugin-notification'
  current-scope: 'applications that install the notification runtime and the required Channel packages'
---

# Notification development

Inspect the application's registered plugins and effective notification configuration before changing integration code. Missing required input blocks an actual send; use the recipient and Channel scope already authorized in the conversation and ask only for missing information.

1. Read [Notification concepts](references/notification-concepts.md) for package ownership and delivery status semantics.
2. For plugin registration, configuration, migrations, or log APIs, read [Integration and configuration](references/integration-and-configuration.md). Configure a Channel name mapped to one flat configuration with `type` (`provider` remains a compatibility alias).
3. Import `notificationServiceToken` from `@nocobase/notification` on the server. Resolve it from the application container, register each business template with `notifications.templates.register()` during provider boot, and call `notifications.send({ to: { users: userIds }, template, data })` after the business transaction commits. Use `@nocobase/notification/shared` for browser types and `@nocobase/notification/testing` for isolated tests. See [Sending notifications](references/sending-notifications.md) for address and credential handling.
4. For failures and retries, read [Delivery diagnostics](references/delivery-diagnostics.md). Preserve Notification, Delivery, Attempt, and retry-audit history; distinguish accepted submission from final delivery.
5. For custom transports, read [Channel type extensions](references/channel-and-provider-extensions.md). Register a class through `notifications.channels.registerChannelType(ChannelClass)` before activation.
6. For built-in channel configuration (email transports, SMS with Alibaba Cloud or Tencent Cloud, Feishu, DingTalk), read the `nocobase-app-plugin-notification-providers` Skill. Its package may be absent from the application: inspect the registered plugins first.
7. Verify changed packages and consumers with lint, typecheck, tests, and build. Cover atomic validation, independent delivery, recipient rules, and retries bound to original identities.

Read [Template registration](references/template-directory.md) before changing message text or personal preferences. Reuse the plugin settings pages and inbox.

For delivery diagnostics, exercise the normal business notification flow or use a server-side script resolving `notificationServiceToken` with complete message input. Use an authorized recipient and inspect the returned notification ID in the logs. Credentials stay on the server.

## High-impact actions and rollback

For bulk sends and live configuration changes, establish the intended recipients, Channels, and external effect from the user's authorization. An unknown result may already have reached its recipient; confirm the external effect before creating a new logical send.

Rollback source/configuration through the application's normal deployment process. A submitted notification cannot be recalled by this plugin. Preserve its history and report the observed status. Keep message bodies, recipient snapshots, credentials, and Webhook URLs out of logs and reports.

### Sensitive messages

Use the Verification plugin for verification codes and step-up credentials. Mark sensitive templates `deliveryMode: 'direct-only'`.

Call `notifications.sendDirect({ to: { channel, recipients }, template, data })` for a single submission without a dispatch, queue, persistent idempotency or automatic retry. Inspect each outcome in `results`. Never log credential values.

## Ejecting pages and API routes

Run `pnpm nocobase plugin eject notification --list` to see the units this plugin publishes. Copy a unit into your application with `pnpm nocobase plugin eject notification notificationSettings notificationsListDispatches`. The application loads its copy in place of the original.

Pages: `notificationSettings`, `notificationPreferences`.
