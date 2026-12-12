import { defineMailChannelsConfig } from '@nocobase/app-plugin-notification-providers/config';
import { type AppConfigFactory } from '@nocobase/app-server/config';
import type { NotificationConfig } from '@nocobase/app-plugin-notification/server';

const notification: AppConfigFactory<NotificationConfig> =
  defineMailChannelsConfig({
    // Browser push reaches only people who turned it on for a browser; it sends nothing until VAPID keys are set.
    defaults: {
      channels: { webPush: { type: 'web-push', provider: 'web-push' } },
    },
  });

export default notification;
