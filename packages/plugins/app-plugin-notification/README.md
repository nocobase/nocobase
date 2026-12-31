# Notification App Plugin

The notification runtime sends complete messages through configured Channels. A Channel is a named configuration, such as `system-email`; its `type` selects a registered class, such as `EmailChannel`. Email (application mailers), legacy SMTP/Resend, in-app, Feishu webhook, DingTalk webhook, WeCom webhook and Web Push are peer channel types supplied by their respective plugins.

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
```

## Send from a server plugin

Install `@nocobase/notification` as a runtime peer in a plugin and as a dependency in the host. Enable this plugin for persistence, background delivery and settings, then enable the plugins that supply the configured channels. Apply database migrations before sending.

Resolve the core service in the contributing provider. Register templates during boot and retain each release callback for shutdown. A template declares its id, contributor, localized metadata, variables, channel policies, defaults by locale and sample data. Send after committing the business transaction.

```ts
import { notificationServiceToken } from '@nocobase/notification';

const notifications = container.resolve(notificationServiceToken);
await notifications.send({
  template: 'orders.created',
  to: { users: [ownerId] },
  data: { number: orderNumber },
  source: { type: 'orders', referenceId: orderId },
  idempotencyKey: 'orders.created:' + orderId,
});
```

For a registered `direct-only` template use `sendDirect({ template, to: { channel, recipients }, data, signal })`. Inspect each recipient result. Direct sends bypass durable storage, retries and deduplication. Keep reset links and codes out of reliable payloads, source metadata and diagnostics.

## Configure and extend

Register a channel class with `notifications.channels.registerChannelType(ChannelClass)`. The class validates configuration, resolves recipients, composes and prepares messages, then submits with the supplied abort signal. Use `notifications.templates.register()` for business events and `notifications.logs.addSink()` for sanitized events. See the [plugin Skill](skills/nocobase-app-plugin-notification/SKILL.md) for contracts and examples.

In System settings, open Notifications to configure channels, edit template text and inspect delivery history. Set `notification.logs.retentionDays` to zero to disable hourly cleanup. The default is 90 days with a batch size of 100. Changes to retention and `notification.logs.pruneBatchSize` (1–500) apply on the next cleanup run.

Set [`channelOverrides`](skills/nocobase-app-plugin-notification/references/template-directory.md#shared-text-with-channel-overrides) to `true` on a template with its own `store` to edit one text shared by every channel and optionally give a channel its own text. Set `byChannel` to `true` instead when every channel keeps its own edition.

## Management API

Under `/api/notifications`, list templates with GET `/templates`, read or update an edition with GET or PUT `/templates/{templateId}`, preview with POST `/templates/{templateId}/preview` and reset with DELETE `/templates/{templateId}`. Pass the current revision when saving. Reload after a conflict before trying again.

Read batches through GET `/dispatches` and GET `/dispatches/{dispatchId}`. Inspect individual attempts through `/deliveries/{deliveryId}`. The legacy `/kinds` and `/logs` aliases return successor links during migration. Use `@nocobase/notification/shared` for client types and `@nocobase/notification/testing` for isolated server tests.
