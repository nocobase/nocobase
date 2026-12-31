import type { NotificationChannelRegistry } from '@nocobase/notification';
import { SmtpChannel, ResendChannel, EmailChannel } from './email/index.js';
import {
  FeishuWebhookChannel,
  DingTalkWebhookChannel,
  WeComWebhookChannel,
} from './im/index.js';
import { SmsChannel, type SmsProviderRegistry } from './sms/index.js';
import {
  installLegacyMessageHandlers,
  type NotificationExtensionRegistry,
} from './compatibility.js';

/** `smsServices` is the application's SMS service registry, so channel summaries know services other packages add. */
export function registerBuiltInNotificationProviders(
  registry: NotificationChannelRegistry,
  smsServices?: SmsProviderRegistry,
  legacy?: NotificationExtensionRegistry,
): void {
  installLegacyMessageHandlers(registry, legacy);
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
