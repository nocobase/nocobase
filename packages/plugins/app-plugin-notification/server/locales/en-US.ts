import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  errors: {
    invalidTemplate: 'Unknown variable or invalid template.',
    templateChanged: 'This template changed. Reload before saving.',
    logNotFound: 'Notification log not found.',
    kindNotFound: 'Notification kind not found.',
    channelNotFound: 'No enabled notification channel is named "{{name}}".',
    channelTestUnsupported:
      'The "{{name}}" channel cannot send a test message.',
    channelNoRecipient:
      'The "{{name}}" channel has no address or device for you.',
    deliveryNotFound: 'Notification delivery not found.',
    deliveryNotRetryable:
      'This delivery cannot be retried: only a failed delivery whose channel is unchanged can be.',
    retryReasonRequired: 'Enter a reason for the retry.',
    preferenceUnknown: 'This notification has no such channel.',
    preferenceRequired:
      'This notification is always sent on this channel; it cannot be turned off.',
    channelUnavailable:
      'The "{{name}}" channel is disabled or could not start. Check its configuration in config.yml and the server log.',
    deliveryChannelUnavailable:
      "This delivery's channel is disabled or could not start, so it cannot be retried now.",
    rateLimited:
      'Too many requests. Try again in {{retryAfterSeconds}} seconds.',
  },
  audit: {
    updateKindTemplate: 'Update the text of a notification kind',
  },
  test: {
    title: 'Test notification',
    body: 'This is a test from Settings › Notifications for the "{{channel}}" channel.',
  },
  authorization: {
    section: 'Messages',
    title: 'Notifications',
    read: 'View',
    manage: 'Manage',
  },
  channelIssues: {
    unknownType:
      'No installed plugin provides this channel type. Install the plugin that provides it, or correct the type in config.yml.',
    startFailed:
      'The channel could not start with its configuration. Check its settings in config.yml and the server log.',
  },
};

export type NotificationServerResource = LocaleResource<typeof enUS>;
export default enUS;
