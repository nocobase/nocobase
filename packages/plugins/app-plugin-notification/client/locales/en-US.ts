import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  templates: {
    inheritHint: 'Clear a field to use its built-in text again.',
    messageTitle: 'Title',
    messageBody: 'Body',
    save: 'Save',
    invalidTemplate: 'Unknown variable or invalid template.',
    templateChanged: 'This template changed. Reload before saving.',
    title: 'Notification kinds',
    coverage:
      'Notifications the system sends automatically, and what they look like. Notifications sent directly by workflows or custom code are not listed.',
    filters: 'Filter templates',
    search: 'Search notification kinds',
    category: 'Category',
    channel: 'Channel',
    all: 'All',
    details: 'Template details',
    close: 'Close',
    providedBy: 'Provided by {{name}}',
    trigger: 'When it is sent',
    recipients: 'Who receives it',
    businessRule: 'Sending conditions',
    languagePolicy: 'Language',
    combined:
      'One message contains all languages ({{languages}}). Every recipient receives the same content.',
    singleLocale: 'Sent in {{language}} only.',
    status: 'Delivery channels',
    statusHelp:
      'The plugin declares the channel policy; it is read only here. "Set up" only means config.yml has an enabled channel of the family, not that delivery will succeed.',
    configured: 'Set up',
    unconfigured: 'Not set up',
    enabled: 'On',
    disabled: 'Off',
    variables: 'Variables',
    variablesHelp:
      'Placeholders replaced with real values when the notification is sent.',
    language: 'Language',
    synthetic: 'Uses fictional sample data and never sends.',
    preview: 'Preview',
    technical: 'Technical details',
    templateId: 'Notification kind ID',
    package: 'Package',
    channelTypes: {
      inApp: 'In-app message',
      email: 'Email',
    },
    loading: 'Loading…',
    failed: 'Templates could not be loaded.',
    forbidden: 'You do not have permission to view notification templates.',
    notFound: 'This template no longer exists.',
    retry: 'Retry',
    empty: 'There are no notification templates yet.',
    noResults: 'No templates match these filters.',
    allCategories: 'All categories',
    allChannels: 'All channels',
    builtIn: 'Using the built-in text',
    customized: 'Using custom text',
    discard: 'Discard changes',
    discardOnClose: 'Your changes to the text will be lost when you close.',
    discardOnChannel: 'Switching channels will discard your unsaved changes.',
    discardOnLanguage:
      'Unsaved changes in the current language will be lost when you switch.',
    discardTitle: 'Discard unsaved changes?',
    editForbidden: 'You need the manage permission to change this text.',
    insertVariable: 'Insert variable:',
    keepEditing: 'Keep editing',
    kind: 'Notification kind',
    noChannel: 'No channel set up',
    notEditable:
      "This kind's text comes from its plugin's code and cannot be changed here.",
    reload: 'Reload',
    restore: 'Restore built-in text',
    restoreDescription:
      'The custom title and body in {{language}} are removed and the built-in text is used again.',
    restoreTitle: 'Restore the built-in text?',
    restored: 'Built-in text restored.',
    saveFailed: 'The text could not be saved.',
    saved: 'Text saved.',
    text: 'Text',
    unknownVariables:
      'Unknown variables {{variables}}. Fix them before saving.',
    unsaved: 'Unsaved changes',
  },
  logs: {
    deliveryOperations: 'Delivery operations',
    recipeDescription: 'Trace each channel handoff and every provider attempt.',
    redacted: 'Message bodies, recipients, and lease tokens are redacted.',
    providerAttempts: 'Provider attempts',
    eyebrow: 'Notifications',
    title: 'Notification logs',
    description:
      'Trace notification delivery and every provider attempt. Message bodies, recipients, and lease tokens are redacted.',
    refreshing: 'Refreshing…',
    refresh: 'Refresh',
    deliveriesShown: 'Deliveries shown',
    needAttention: 'Need attention',
    unavailable: 'Logs unavailable',
    recent: 'Recent notifications',
    loading: 'Loading delivery history…',
    emptyTitle: 'No deliveries yet',
    emptyDescription:
      'Delivery records will appear here after notifications are sent.',
    expand: 'Expand notification',
    collapse: 'Collapse notification',
    noDeliveries: 'No deliveries recorded.',
    noAttempts: 'No attempts recorded.',
    columns: {
      source: 'Source',
      notificationId: 'Notification ID',
      status: 'Status',
      deliveries: 'Deliveries',
      created: 'Created',
      channel: 'Channel',
      provider: 'Provider',
      attempts: 'Attempts',
      updated: 'Updated',
    },
  },
  status: {
    pending: 'pending',
    processing: 'processing',
    completed: 'completed',
    partial: 'partial',
    failed: 'failed',
    unknown: 'unknown',
    preparing: 'preparing',
    submitting: 'submitting',
    retrying: 'retrying',
    accepted: 'accepted',
  },
  errors: {
    requestFailed: 'Notification request failed.',
    inAppRecipientNotFound: 'In-app notification recipient does not exist.',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Notifications',
    notificationsDescription:
      'Channels, notification kinds and the delivery log.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Messages',
    title: 'Notifications',
    read: 'View',
    manage: 'Manage',
  },
  settings: {
    title: 'Notifications',
    description:
      'The channels notifications go out on, the kinds the system sends, and every delivery. Channels are set in config.yml.',
    tabs: {
      channels: 'Channels',
      kinds: 'Notification kinds',
      deliveries: 'Delivery log',
    },
    loading: 'Loading…',
    retryLoad: 'Retry',
    errors: {
      unauthorized: 'Your session has expired. Sign in again to continue.',
      network: 'Could not reach the server. Check your connection and retry.',
      forbidden: 'You do not have permission to view notification settings.',
      notFound: 'This item no longer exists.',
      failed: 'Could not load. Check your connection and retry.',
    },
    failedBadge: '{{count}} failed',
    refresh: 'Refresh',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'How to add or change a channel',
    promptTitle: 'Prompt for a development agent',
    copied: 'Prompt copied.',
    manualCopy: 'Copying failed. Select the text and copy it manually.',
    agentPrompt:
      'Configure the "{{type}}" notification channel in this NocoBase application. First confirm the plugin that provides it is registered, then set {{fields}} through the application configuration. Map secrets explicitly from the deployment environment and keep credentials out of the repository. Afterwards list the files you changed and the environment variables the deployment needs, and explain how to restart, how to test, and who the test message goes to.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary: '{{count}} deliveries failed in the last 24 hours.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: 'Retry policy',
    },
    title: 'Channels',
    failing:
      'Failed deliveries on {{channel}} in the last 24 hours: {{count}}.',
    showFailures: 'Show failed deliveries',
    empty:
      'No channels are configured. Add one under notification.channels in config.yml.',
    columns: {
      name: 'Channel',
      type: 'Type and configuration',
      contributor: 'Provided by',
      last24h: 'Last 24 hours',
    },
    reachesUsers: 'Reaches users',
    groupOnly: 'Group or address only',
    disabled: 'Disabled',
    failedCount: '{{count}} failed',
    acceptedCount: '{{count}} accepted',
    test: 'Test',
    fromConfig: 'From config.yml',
    fromDefault: 'Default',
    delivery: {
      title: 'Delivery',
      retry: 'Retries',
      noRetry: 'Delivery retry: none after a failure',
      retryValue:
        'Delivery retry: up to {{count}} attempts after a failure, {{seconds}} s apart',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Add a channel under notification.channels in config.yml and restart the application. Only the channel types the installed plugins provide are listed; keep secrets in environment variables.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent:
      'Test accepted · record {{id}}. The last 24 hours counts are updated.',
    testFailed: 'The test could not be sent.',
    acceptedLabel: '· accepted',
    attention: 'Needs attention',
    builtinBadge: 'Built-in',
    config: {
      audience: 'Sends to',
      description:
        'From notification.channels.{{name}} in config.yml, read only. Changes take effect after a restart.',
      disabled: 'Disabled (enabled: false)',
      enabled: 'Enabled',
      howToChange: 'How to change',
      name: 'Channel name',
      secretHint:
        'Secrets show only whether they are set, never their content.',
      set: 'Set',
      settings: 'Settings',
      status: 'Status',
      type: 'Type',
      unset: 'Not set',
    },
    configured: 'Configured channels',
    configuredHint:
      'From notification.channels in config.yml; changes take effect after a restart',
    copy: 'Copy',
    emptyHint:
      'Email, group bots, SMS and browser push are added under notification.channels in config.yml and show here after a restart.',
    emptyTitle: 'No other channels yet',
    howToAdd: 'How to add a channel',
    noFailures: 'No failures',
    pendingCount: 'Waiting or retrying {{count}}',
    showDeliveries: 'Show delivery log',
    testDisabled: 'The channel is disabled in config.yml.',
    testSending: 'Sending…',
    testToEmail:
      'Sends one test email to your account email address only. It appears in the delivery log.',
    testToInbox:
      'Sends one test message to your own in-app inbox. It appears in the delivery log.',
    testToPhone:
      'Sends one test text message to your verified phone number only. It appears in the delivery log.',
    testUnsupported: 'This channel type cannot send a test.',
    unknownCount: 'Result unknown {{count}}',
    viewConfig: 'View the configuration of {{channel}}',
    yamlCopied: 'Configuration example copied.',
    yamlTitle: 'config.yml example',
  },
  kinds: {
    policies: {
      sender: 'Selected by sender',
      required: 'Always',
      on: 'On by default',
      off: 'Off by default',
    },
    adjustable: 'People can change: {{channels}}',
    notAdjustable: 'People cannot change it',
    sentDirectly: 'Sent directly to configured channels',
    sentLast7Days: 'Sent {{count}} in 7 days',
    policyTitle: 'Channel policy',
    personCanChange: 'each person can change it',
    adjustableShort: 'People can change it',
    notAdjustableShort: 'People cannot change it',
    policyHint:
      'Always: people cannot turn it off. On or off by default: people can change it under Personal settings › Notifications. The plugin that registers each kind declares its channel policy.',
    senderSelects:
      'The sender selects the channels and sends to configured channels directly',
  },
  channelTypes: {
    'in-app': 'In-app messages',
    email: 'Email',
    'web-push': 'Browser push',
    sms: 'SMS',
    im: 'Group chat',
  },
  deliveries: {
    filters: 'Filter deliveries',
    outcome: 'Result',
    all: 'All',
    outcomes: {
      failed: 'Failed',
      retrying: 'Retrying',
      unknown: 'Result unknown',
      pending: 'Pending',
      accepted: 'Accepted',
    },
    channel: 'Channel',
    kind: 'Notification kind',
    time: 'Time',
    ranges: {
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      all: 'All time',
    },
    search: 'Recipient, notification ID or source ID (exact)',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Attempts',
    },
    directSend: 'Direct send',
    empty: 'No deliveries match these filters.',
    details: 'Delivery details',
    source: 'Source',
    idempotencyKey: 'Idempotency key',
    nextRun: 'Next attempt',
    lastError: 'Last error',
    unknownHint:
      'The provider did not confirm the result. It may have been delivered; retrying could send it twice.',
    attempts: 'Attempts',
    attempt: 'Attempt {{sequence}}',
    noAttempts: 'No attempts yet.',
    audits: 'Retry audit',
    retry: 'Retry',
    retryHint: 'Only failed deliveries can be retried.',
    retryTitle: 'Retry delivery',
    retryDescription:
      'Sends this delivery again on {{channel}}. The reason is kept in the retry audit.',
    reason: 'Reason',
    retryFailed: 'The delivery could not be retried.',
    allChannels: 'All channels',
    allKinds: 'All notification kinds',
    clearFilters: 'Clear filters',
    clearSearch: 'Clear search',
    copied: 'Copied.',
    copy: 'Copy {{value}}',
    deliveryId: 'Delivery ID',
    notificationId: 'Notification ID',
    emptyHint: 'Deliveries appear here once notifications are sent.',
    emptyTitle: 'No deliveries yet',
    noResults: 'No deliveries match these filters.',
    reasonPlaceholder: 'For example: updated the SMTP password',
    recipientLabel: 'to',
    retried: 'The delivery was submitted again.',
    total: '{{count}} in total',
  },
  preferences: {
    title: 'Notifications',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
    methods: {
      title: 'How you receive notifications',
      inApp: 'On',
      inAppDetail: 'Top bar bell and inbox page',
      noEmail: 'No email address',
      emailDetail: 'Account email',
    },
    tableTitle: 'Notification preferences',
    tableDescription:
      'Each switch saves on its own without affecting the others.',
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Channels marked “Always sent” are set by the notification’s policy and cannot be turned off.',
    notSent: 'Not sent on this channel',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Notifications that installed plugins let you choose channels for appear here. Notifications whose sender chooses the channel, such as member invitations, are not listed.',
    saveFailed: 'Your choice could not be saved.',
    errors: {
      unauthorized:
        'Your session has expired. Sign in again to see your notification settings.',
      forbidden: 'You are not allowed to view your notification settings.',
      notFound: 'Notification settings are not available in this application.',
      network: 'Could not reach the server. Check your connection and retry.',
      failed: 'Could not load your notification settings. Try again.',
    },
  },
  dataTable: {
    firstPage: 'Go to first page',
    lastPage: 'Go to last page',
    nextPage: 'Go to next page',
    previousPage: 'Go to previous page',
    pageOf: 'Page {{page}} of {{pageCount}}',
    rowsPerPage: 'Rows per page',
    selectedCount: '{{selected}} of {{total}} row(s) selected.',
  },
  configForms: {
    section: {
      title: 'Notification channels',
      description:
        'The channels notifications go out on; the in-app inbox is built in',
      channels: 'Notification channels',
    },
    builtIn: {
      title: 'Built-in channels',
      description: 'Always available. They cannot be changed or removed here.',
      protected: 'Built in and protected',
      plugin: 'Provided by a plugin and configured in its own section',
      view: 'View',
    },
    variants: {
      email: {
        title: 'Email',
        description: 'Sends through a system mail sender',
        hint: 'Choose a sender from System mail senders (mailers). Senders are added and changed in that section; this channel only refers to one.',
      },
      smtp: {
        title: 'SMTP',
        description: 'An SMTP server of its own',
        hint: 'For a channel with its own SMTP server. When several features send mail, prefer an Email channel with a shared mail sender.',
      },
      resend: {
        title: 'Resend',
        description: 'The Resend email API',
        hint: 'Create an API key in the Resend dashboard and verify the domain of the From address.',
      },
      sms: {
        title: 'SMS',
        description: 'Alibaba Cloud or Tencent Cloud SMS',
        hint: 'Choose the service, then fill in its credentials under aliyun or tencent. Each notification kind needs an approved template: set templates.<kind>.templateId, and templates.<kind>.params.<name> to fill the template’s parameters.',
      },
      'feishu-webhook': {
        title: 'Feishu webhook',
        description: 'A Feishu group bot',
        hint: 'Add a custom bot to the Feishu group and paste its webhook URL. Set the signing secret when signature verification is on.',
      },
      'dingtalk-webhook': {
        title: 'DingTalk webhook',
        description: 'A DingTalk group robot',
        hint: 'Add a custom robot to the DingTalk group and paste its webhook URL. Set the signing secret when the robot uses signing.',
      },
      'wecom-webhook': {
        title: 'WeCom webhook',
        description: 'A WeCom group robot',
        hint: 'Add a group robot in WeCom and paste its webhook URL, which starts with https://qyapi.weixin.qq.com/.',
      },
    },
    fields: {
      enabled: {
        title: 'Enabled',
        description: 'Notifications are sent on this channel.',
      },
      mailer: {
        title: 'Mail sender',
        description:
          'The entry of System mail senders this channel sends through.',
      },
      from: {
        title: 'From',
        description: 'The sender, such as NocoBase <noreply@example.com>.',
      },
      replyTo: {
        title: 'Reply-to',
      },
      host: {
        title: 'SMTP host',
      },
      port: {
        title: 'SMTP port',
      },
      secure: {
        title: 'Direct TLS',
        description: 'Connect with TLS from the start, usually on port 465.',
      },
      authUser: {
        title: 'Username',
      },
      authPass: {
        title: 'Password',
        description:
          'Stored encrypted. When editing, leave it empty to keep the current one.',
      },
      apiKey: {
        title: 'API key',
        description:
          'Stored encrypted. When editing, leave it empty to keep the current one.',
      },
      service: {
        title: 'SMS service',
        description: 'aliyun or tencent; fill in the matching credentials.',
      },
      signName: {
        title: 'Signature',
        description: 'The approved SMS signature.',
      },
      templateId: {
        title: 'Template ID',
        description: 'The approved template for this notification kind.',
      },
      templateParam: {
        title: 'Template parameter',
        description: 'Fills a template parameter from the notification.',
      },
      aliyunAccessKeyId: {
        title: 'Alibaba Cloud AccessKey ID',
      },
      aliyunAccessKeySecret: {
        title: 'Alibaba Cloud AccessKey secret',
      },
      aliyunEndpoint: {
        title: 'Alibaba Cloud endpoint',
      },
      aliyunRegionId: {
        title: 'Alibaba Cloud region',
      },
      tencentSecretId: {
        title: 'Tencent Cloud SecretId',
      },
      tencentSecretKey: {
        title: 'Tencent Cloud SecretKey',
      },
      tencentSdkAppId: {
        title: 'SMS SdkAppId',
        description: 'The SMS application ID from the Tencent Cloud console.',
      },
      tencentEndpoint: {
        title: 'Tencent Cloud endpoint',
      },
      tencentRegion: {
        title: 'Tencent Cloud region',
      },
      webhookUrl: {
        title: 'Webhook URL',
        description: 'Stored encrypted, since it carries the bot’s token.',
      },
      secret: {
        title: 'Signing secret',
        description: 'Only when the bot verifies signatures.',
      },
    },
  },
};

export type NotificationResource = LocaleResource<typeof enUS>;

export default enUS;
