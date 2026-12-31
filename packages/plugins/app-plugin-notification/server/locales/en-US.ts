import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  errors: {
    invalidTemplate: 'Unknown variable or invalid template.',
    templateChanged: 'This template changed. Reload before saving.',
    logNotFound: 'Notification log not found.',
    kindNotFound: 'Notification template not found.',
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
      'The "{{name}}" channel is disabled or could not start. Check its settings and the server log.',
    deliveryChannelUnavailable:
      "This delivery's channel is disabled or could not start, so it cannot be retried now.",
    rateLimited:
      'Too many requests. Try again in {{retryAfterSeconds}} seconds.',
    settingsReadOnly:
      "This application's configuration cannot be changed here.",
    settingInvalid: '"{{field}}" is not a valid value.',
    settingRequired: 'Fill in "{{field}}".',
    channelEntryTaken:
      'A sender named "{{name}}" already exists. Choose another name.',
    channelEntryInUse:
      '"{{entry}}" is still used by {{users}}, so the channel cannot be deleted. Point them at another sender first.',
    channelNameTaken: 'A channel named "{{name}}" already exists.',
    channelNotDeletable:
      'The "{{name}}" channel comes from config.yml or the application code, so it can only be disabled.',
    smtpConfigLoadFailed:
      'The current configuration failed to load. You can’t change the mail server until this is fixed. Check the server logs, correct the configuration, and try again.',
    settingsChanged:
      'The settings changed since you opened them. The latest values are loaded; review them and save again.',
    settingsStoreDisabled:
      'Saving settings here is turned off for this application.',
    settingsSecretsUnavailable:
      'This value cannot be saved here because the application cannot store secrets yet. Set it in config.yml or an environment variable.',
    settingsLocked:
      'This value is set by config.yml or an environment variable, so it cannot be changed here.',
    settingsRejected: 'The settings could not be saved.',
  },
  audit: {
    previewTemplate: 'Preview a notification template',
    updateKindTemplate: 'Update the text of a notification template',
    resetTemplate: 'Restore the built-in text of a notification template',
  },
  test: {
    title: 'Test notification',
    body: 'This is a test from System settings › Notifications for the "{{channel}}" channel.',
  },
  authorization: {
    section: 'Messages',
    title: 'Notifications',
    read: 'View',
    manage: 'Manage',
    configure: 'Configure',
  },
  channelIssues: {
    unknownType:
      'No installed plugin provides this channel type. Install the plugin that provides it, or correct the type.',
    startFailed:
      'The channel could not start with its configuration. Check its settings and the server log.',
    restartToStart: 'Saved. The channel starts once the application restarts.',
    restartToApply: 'Saved changes take effect once the application restarts.',
    restartToRemove:
      'Deleted. The channel goes away once the application restarts.',
  },
  settings: {
    usedByChannel: 'Notification channel {{name}}',
    runtime: {
      groups: {
        delivery: 'Delivery',
        logs: 'Delivery log',
        rateLimits: 'Rate limits',
      },
      maxAttempts: 'Attempts per delivery',
      attemptsUnit: 'attempts',
      retryInterval: 'Time between attempts',
      secondsUnit: 'seconds',
      jobs: 'Job queue',
      retentionDays: 'Keep records for',
      retentionDaysHint:
        'Finished notifications older than this are deleted automatically. Enter 0 to keep them forever.',
      daysUnit: 'days',
      pruneBatchSize: 'Notifications deleted in one batch',
      pruneBatchSizeHint: 'Lower this if cleanup slows the database down.',
      rateLimits: {
        channelTest: 'Channel tests',
        deliveryRetry: 'Delivery retries',
        kindPreview: 'Template previews',
        preferencesUpdate: 'Preference changes',
      },
    },
  },
};

export type NotificationServerResource = LocaleResource<typeof enUS>;
export default enUS;
