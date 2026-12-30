import {
  NotificationRegistry as LegacyRegistry,
  type NotificationExtensionRegistry,
} from '@nocobase/app-plugin-notification';
import type { NotificationChannelRegistry } from '@nocobase/notification';
import { SmtpChannel, ResendChannel, EmailChannel } from './email/index.js';
import {
  FeishuWebhookChannel,
  DingTalkWebhookChannel,
  WeComWebhookChannel,
} from './im/index.js';
import { SmsChannel, type SmsProviderRegistry } from './sms/index.js';
import { installLegacyMessageHandlers } from './compatibility.js';

/** `smsServices` is the application's SMS service registry, so channel summaries know services other packages add. */
export function registerBuiltInNotificationProviders(
  registry: NotificationChannelRegistry,
  smsServices?: SmsProviderRegistry,
  legacy?: NotificationExtensionRegistry,
): void {
  const handlers =
    legacy ?? (registry instanceof LegacyRegistry ? registry : undefined);
  if (handlers) installLegacyMessageHandlers(handlers);
  registry
    .registerChannelType(EmailChannel)
    .registerChannelType(SmtpChannel)
    .registerChannelType(ResendChannel)
    .registerChannelType(FeishuWebhookChannel)
    .registerChannelType(DingTalkWebhookChannel)
    .registerChannelType(WeComWebhookChannel)
    .registerChannelType(
      smsServices ? SmsChannel.forServices(smsServices) : SmsChannel,
    );
}
