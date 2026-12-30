import { defineMailChannelsConfig } from '@nocobase/app-plugin-notification-providers/config';
import { type AppConfigFactory } from '@nocobase/app-server/config';
import type { NotificationConfig } from '@nocobase/app-plugin-notification/server';

const notification: AppConfigFactory<NotificationConfig> =
  defineMailChannelsConfig({
    writable: ['logs.retentionDays', 'logs.pruneBatchSize'],
    fields: {
      'channels.*.enabled': { type: 'boolean', default: true },
      'channels.*.mailer': { references: 'mailers' },
      'channels.*.host': { required: true },
      'channels.*.port': { type: 'number', required: true },
      'channels.*.secure': { type: 'boolean' },
      'channels.*.replyTo': { advanced: true },
      'channels.*.apiKey': { required: true },
      'channels.*.webhookUrl': { required: true },
      'channels.*.service': { required: true, enum: ['aliyun', 'tencent'] },
      'channels.*.signName': { required: true },
      'channels.*.templates.*.templateId': { required: true },
      'channels.*.aliyun.endpoint': { advanced: true },
      'channels.*.aliyun.regionId': { advanced: true },
      'channels.*.tencent.endpoint': { advanced: true },
      'channels.*.tencent.region': { advanced: true },
    },
    // Browser push reaches only people who turned it on for a browser; it sends nothing until VAPID keys are set.
    defaults: {
      channels: { webPush: { type: 'web-push', provider: 'web-push' } },
    },
  });

export default notification;
