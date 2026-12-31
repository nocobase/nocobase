import type { LocaleResource } from '@nocobase/i18n';

/**
 * The plugin's own pages, their navigation and the permissions it registers (`shared/access.ts`), spread into the
 * client locales; `access` is also spread into the server locales, which the permission workspace reads its titles
 * from.
 */
const pagesEnUS = {
  navigation: {
    mail: 'Mailboxes',
    mailTeam: 'Team mailboxes',
    mailAccounts: 'Mail settings',
    mailAccountsDescription:
      'Connect your mailboxes and manage signatures, templates and labels.',
    mailSettings: 'Mailboxes',
    mailAdministration: 'Mail administration',
    mailSettingsDescription:
      'Mail Providers, every account’s status, sync and send logs.',
  },
  access: {
    denied: 'You do not have permission to view this mail data.',
    workspace: {
      title: 'Mailboxes',
      actions: { use: 'Use mailbox', send: 'Send mail' },
    },
    section: 'Mailboxes',
    team: {
      title: 'Team mailboxes',
      description: "Members' synchronized mail, except unsent drafts.",
      actions: {
        view: 'View',
        process: 'Process',
        processDescription:
          'Mark read or unread, star, archive; move or delete through the API',
      },
    },
    settings: {
      title: 'Mailboxes',
      actions: {
        read: 'View',
        manage: 'Manage',
        manageDescription: "Retry and cancel members' syncs and sends",
      },
    },
    configuration: {
      title: 'Mailbox configuration',
      actions: {
        manage: 'Change settings',
        manageDescription: 'Change Providers and runtime settings',
      },
    },
  },
  pages: {
    loading: 'Loading…',
    empty: 'Nothing to show.',
    member: 'Member',
    allMembers: 'All members',
    workspace: {
      reauthorizationNotice:
        '{{addresses}} must be reconnected: it does not synchronize or send until then.',
      reauthorize: 'Reconnect in Mail settings',
      needsReauthorization: 'Needs reauthorization',
    },
    accounts: {
      title: 'Mail settings',
      description:
        'Connect your mailboxes to send and receive mail. Members who can view Team mailboxes can read your synchronized mail, except unsent drafts. Members who can process it can also change its read status and stars, archive it, and move or delete it through the API.',
      reauthorizationNotice:
        'The authorization of {{addresses}} is no longer accepted: it does not synchronize or send until you connect it again with the same Provider.',
      reauthorize: 'Reconnect',
      tabs: {
        accounts: 'Accounts',
        signatures: 'Signatures',
        templates: 'Templates',
        labels: 'Labels',
        activity: 'Activity',
      },
    },
    activity: {
      sends: 'Sends',
      syncs: 'Synchronizations',
      emptySends: 'No sends yet',
      emptySendsHint:
        'Messages you send from this app appear here with their result.',
      emptySyncs: 'No synchronizations yet',
      emptySyncsHint:
        'Each synchronization of your accounts appears here with its result.',
    },
    logs: {
      started: 'Started',
      time: 'Time',
      account: 'Account',
      accountMember: 'Account · member',
      mode: 'Mode',
      initial: 'First sync',
      incremental: 'Incremental',
      result: 'Result',
      allResults: 'All results',
      detail: 'Detail',
      reason: 'Reason',
      processed_one: '{{count}} message',
      processed_other: '{{count}} messages',
      subject: 'Subject',
      recipients: 'Recipients',
      recipientCount: 'Recipients',
      bulk: 'Bulk send',
      bulkCount: '{{count}} (bulk)',
      showRecipients: 'Show recipients',
      hideRecipients: 'Hide recipients',
      scheduled: 'Scheduled',
      retry: 'Retry',
      cancel: 'Cancel',
      window: 'Time',
      windows: {
        day: 'Last 24 hours',
        week: 'Last 7 days',
        month: 'Last 30 days',
        all: 'All time',
      },
    },
    team: {
      anyFolder: 'All folders',
      anyReadState: 'Read and unread',
      attachments: 'Attachments ({{count}})',
      batchActions: 'Actions for selected messages',
      cancel: 'Cancel',
      cc: 'Cc',
      clearSelection: 'Clear selection',
      confirmArchive_one: 'Archive {{count}} message?',
      confirmArchive_other: 'Archive {{count}} messages?',
      confirmDescription:
        'This changes the members’ own mailboxes. The changes are sent to their mail providers right away.',
      confirmMarkRead_one: 'Mark {{count}} message as read?',
      confirmMarkRead_other: 'Mark {{count}} messages as read?',
      download: 'Download {{name}}',
      folder: 'Folder',
      from: 'From',
      hasAttachments: 'Has attachments',
      nextMessage: 'Next message',
      participantInvalid:
        'Enter a full email address or @domain. The list is not filtered until it is valid.',
      position: '{{index}} of {{total}}',
      previousMessage: 'Previous message',
      read: 'Read',
      readState: 'Read status',
      received: 'Received',
      resetFilters: 'Reset filters',
      filter: 'Filter',
      removeFilter: 'Remove filter {{value}}',
      selectedCount: '{{count}} selected',
      sent: 'Sent',
      starredOnly: 'Starred only',
      to: 'To',
      unread: 'Unread',
      title: 'Team mailboxes',
      description:
        'Read the mail members have synchronized, for handovers and compliance checks. Opening a message does not mark it read and you cannot reply.',
      account: 'Account',
      allAccounts: 'All accounts',
      participant: 'Address or @domain',
      keyword: 'Subject keyword',
      memberAccount: 'Member · account',
      counterpart: 'With',
      selectAll: 'Select all on this page',
      empty: 'No synchronized mail matches',
      readOnly: 'Read only. Opening it does not mark it read.',
      applied: '{{succeeded}} updated, {{failed}} failed.',
      actions: {
        markUnread: 'Mark unread',
        unstar: 'Unstar',
        markRead: 'Mark read',
        star: 'Star',
        archive: 'Archive',
      },
    },
    settings: {
      title: 'Mailboxes',
      description:
        'The mail Providers members can connect, and the connection, synchronization and sending status of every account. No message content is shown here.',
      refresh: 'Refresh',
      retry: 'Retry',
      close: 'Close',
      copy: 'Copy',
      copied: 'Copied',
      copyItem: 'Copy {{item}}',
      callbackUrl: 'OAuth redirect URL',
      copyCallbackUrl: 'Copy the OAuth redirect URL',
      howToChange: 'How to change',
      set: 'Set',
      notSet: 'Not set',
      on: 'On',
      off: 'Off',
      clearSearch: 'Clear search',
      clearFilters: 'Clear filters',
      locked:
        'Set by the deployment, so it can only be changed in its configuration.',
      noMatches: 'No matches',
      tabs: {
        providers: 'Providers',
        accounts: 'Accounts',
        syncRuns: 'Sync logs',
        submissions: 'Send logs',
        runtime: 'Runtime configuration',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo Mail',
        'icloud-mail': 'iCloud Mail',
        'zoho-mail': 'Zoho Mail',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent Exmail',
        'aliyun-qiye': 'Alibaba Mail',
        'qq-mail': 'QQ Mail',
      },
      outlookNote:
        'Outlook.com and Hotmail no longer accept passwords over IMAP/SMTP. To connect them, choose the Microsoft 365 (OAuth) type instead.',
      alerts: {
        reauthorization_one:
          '{{count}} account needs reauthorization and will not sync or send until its member reconnects',
        reauthorization_other:
          '{{count}} accounts need reauthorization and will not sync or send until their members reconnect',
        syncFailures_one:
          '{{count}} synchronization failed in the last 24 hours',
        syncFailures_other:
          '{{count}} synchronizations failed in the last 24 hours',
        sendFailures_one: '{{count}} send failed in the last 24 hours',
        sendFailures_other: '{{count}} sends failed in the last 24 hours',
        separator: '; ',
        join: '{{items}}.',
        showAccounts: 'View accounts',
        showSyncFailures: 'View failed synchronizations',
        showSendFailures: 'View failed sends',
        dismiss: 'Dismiss failures',
      },
      notes: {
        certificateCheckOff:
          'TLS certificate verification is turned off (rejectUnauthorized: false). Use it only for self-signed certificates on an internal network; otherwise connections can be intercepted.',
        reauthorization_one:
          '{{count}} account needs its member to reauthorize.',
        reauthorization_other:
          '{{count}} accounts need their members to reauthorize.',
        disabledWithAccounts_one:
          'Disabled; {{count}} connected account has stopped syncing and sending.',
        disabledWithAccounts_other:
          'Disabled; {{count}} connected accounts have stopped syncing and sending.',
        secretMissing: '{{secret}} is not set, so members cannot connect.',
        noPushTopic:
          'No pushTopicName: new mail is checked at the sync interval.',
      },
      providers: {
        disabled: 'Disabled',
        accountCount_one: '{{count}} account',
        accountCount_other: '{{count}} accounts',
        view: 'View',
        howToAdd: 'How to add a Provider',
        emptyTitle: 'No mail Providers yet',
        add: 'Add Provider',
        search: 'Search Providers',
        allTypes: 'All types',
        allStatuses: 'All statuses',
        actionsFor: 'Actions for {{name}}',
        edit: 'Edit',
        enable: 'Enable',
        disable: 'Disable',
        delete: 'Delete',
        saved: '{{name}} saved',
        enabledDone: '{{name}} enabled',
        disabledDone: '{{name}} disabled',
        deleted: '{{name}} deleted',
        disableTitle: 'Disable {{name}}?',
        deleteTitle: 'Delete {{name}}?',
        deleteDescription:
          'Members can no longer connect mailboxes through it.',
        inUseTitle: '{{name}} is in use',
        disableDescription_one:
          '{{count}} connected account stops synchronizing and sending until you enable it again.',
        disableDescription_other:
          '{{count}} connected accounts stop synchronizing and sending until you enable it again.',
        inUseDescription_one:
          '{{count}} account is still connected. Its member has to remove it first.',
        inUseDescription_other:
          '{{count}} accounts are still connected. Their members have to remove them first.',
        emptyHint:
          'Members can connect their mailboxes once a Provider is added.',
      },
      provider: {
        title: 'Provider configuration',
        name: 'Name',
        type: 'Type',
        status: 'Status',
        enabled: 'Enabled',
        accounts: 'Connected accounts',
        settings: 'Settings',
        capabilities: 'Capabilities',
        key: 'Configuration key',
        copyKey: 'Copy the configuration key',
        sentCopyServer: 'Saved by the mail server',
        sentCopyClient: 'Saved by the application to {{folder}}',
        noPushTopic: 'Not set; new mail is checked at the sync interval',
        quotaPerUser_one: '{{count}} unit per user per minute',
        quotaPerUser_other: '{{count}} units per user per minute',
        quotaPerProject_one: '{{count}} unit per project per minute',
        quotaPerProject_other: '{{count}} units per project per minute',
        defaultQuota: 'Gmail defaults',
        noSettings: 'This Provider has no settings to show.',
        fields: {
          imap: 'IMAP server',
          smtp: 'SMTP server',
          certificateCheck: 'Certificate verification',
          sentCopy: 'Sent copies',
          clientId: 'Client ID',
          clientSecret: 'Client Secret',
          pushTopic: 'Push topic',
          quota: 'Quota',
          tenant: 'Tenant',
          password: 'Password',
          apiKey: 'API key',
          secret: 'Secret',
        },
      },
      guide: {
        title: 'Configure in config.yml',
        description:
          'Settings written in config.yml take effect after the application restarts.',
        configYml: 'config.yml',
        environment: 'Environment variables',
        prompt: 'Prompt for a development agent',
        'imap-smtp': {
          step1:
            'Look up the IMAP and SMTP server addresses, ports and encryption of your mail service.',
          step2:
            'Add an instance under mail.providers in config.yml as below and restart the application.',
          step3:
            'Members connect with their own mailbox address and password in Mailboxes › Mail settings; no shared secret is stored here.',
          prompt:
            'Add an IMAP / SMTP mail Provider to this NocoBase 3 application:\n- Add an instance under mail.providers in config.yml with type: imap-smtp\n- Fill in the imap and smtp host, port and secure settings of our mail service; keep certificate verification on\n- If the SMTP server does not keep sent mail, set sentCopyMode: client and sentFolder\nCheck that the configuration passes startup validation afterwards.',
        },
        gmail: {
          step1:
            'In Google Cloud Console, enable the Gmail API and create an OAuth client of the "Web application" type.',
          step2:
            'Register the OAuth redirect URL below as an authorized redirect URI.',
          step3:
            'Write the Client ID and Client Secret into config.yml as below and restart the application. config.yml is a private server file: keep it out of the repository.',
          prompt:
            'Add Gmail as a mail Provider to this NocoBase 3 application:\n- Add an instance gmail under mail.providers in config.yml with type: gmail\n- Write the clientId and clientSecret values into config.yml; it is a private server file, so never commit it to the repository. If this application keeps its server settings another way, map the values through that mechanism instead\n- Tell me the OAuth redirect URL to register in Google Cloud Console: {{callbackUrl}}\n- For real-time push, explain how pushTopicName and mail.pushWebhookUrl must be set\nCheck that the configuration passes startup validation afterwards.',
        },
        microsoft: {
          step1:
            'In Microsoft Entra admin center, register an application and add a Web platform.',
          step2:
            'Register the OAuth redirect URL below as a redirect URI, then create a client secret.',
          step3:
            'Write the Application (client) ID and the secret into config.yml as below and restart the application. config.yml is a private server file: keep it out of the repository.',
          prompt:
            'Add Microsoft 365 as a mail Provider to this NocoBase 3 application:\n- Add an instance microsoft under mail.providers in config.yml with type: microsoft\n- Write the clientId and clientSecret values into config.yml; it is a private server file, so never commit it to the repository. If this application keeps its server settings another way, map the values through that mechanism instead\n- Set tenant to common, organizations or our directory (tenant) ID\n- Tell me the OAuth redirect URL to register in Microsoft Entra: {{callbackUrl}}\nCheck that the configuration passes startup validation afterwards.',
        },
        runtime: {
          step1:
            'Set runtime settings directly under mail in config.yml, or with the MAIL_* environment variables below; an environment variable wins over config.yml.',
          step2:
            'Keep the push webhook secret in an environment variable only.',
          step3: 'Restart the application for the change to take effect.',
          prompt:
            'Adjust the mail runtime configuration of this NocoBase 3 application:\n- Change the settings under mail in config.yml, or the matching MAIL_* environment variables\n- Keep secrets such as MAIL_PUSH_WEBHOOK_SECRET in environment variables only\nCheck that the configuration passes startup validation afterwards, and list what changed.',
        },
        custom: {
          step1:
            "{{title}} is registered by a plugin of this application. See that plugin's documentation for its settings.",
          step2:
            'Add an instance under mail.providers in config.yml with type: {{type}} and restart the application.',
          step3: '',
          prompt:
            'Add a mail Provider of type {{type}} ({{title}}) to this NocoBase 3 application:\n- Add an instance under mail.providers in config.yml with type: {{type}}\n- Fill in the settings the plugin that registers it requires; config.yml is a private server file, so never commit it to the repository\nCheck that the configuration passes startup validation afterwards.',
        },
      },
      accounts: {
        filter: {
          all: 'All',
        },
        statuses: {
          active: 'Active',
          reauthorizationRequired: 'Needs reauthorization',
          connecting: 'Connecting',
          suspended: 'Deactivated',
          revoked: 'Authorization revoked',
          removing: 'Removing',
          removalFailed: 'Removal failed',
        },
        provider: 'Provider',
        allProviders: 'All Providers',
        search: 'Member or address',
        lastSynced: 'Last synchronized',
        status: 'Status',
        showRuns: 'Sync logs',
        showRunsOf: 'Sync logs of {{address}}',
        empty: 'No member has connected an account yet',
        note: 'Administrators cannot authorize or remove members’ accounts. A member reconnects their own account in Mailboxes › Mail settings.',
        emptyHint: 'Accounts appear here once members connect their mailboxes.',
      },
      logs: {
        accountFilter: 'Account: {{address}}',
        removeAccountFilter: 'Remove the account filter',
        asOf: 'As of {{time}}; paging keeps it',
        empty: 'No records in this period',
        keep: 'Back',
        retrySyncTitle: 'Retry this synchronization?',
        retrySyncDescription:
          'A new synchronization run starts for this member’s account.',
        retrySyncDone: 'Synchronization started again.',
        cancelSyncTitle: 'Cancel this synchronization?',
        cancelSyncDescription:
          'The run stops. Messages already imported are kept, and the next automatic synchronization continues from there.',
        cancelSync: 'Cancel synchronization',
        cancelSyncDone: 'Synchronization cancelled.',
        retrySendTitle: 'Send this message again?',
        retrySendDescription:
          'The message is handed to the Provider again from this member’s account.',
        retryUnknownDescription:
          'It is not known whether the Provider accepted the first attempt, so recipients may receive this message twice.',
        retrySend: 'Send again',
        retrySendDone: 'The message was queued to send again.',
        cancelSendTitle: 'Cancel this send?',
        cancelSendDescription:
          'The message is not sent. The member can still find it in their send history.',
        cancelSend: 'Cancel send',
        cancelSendDone: 'Send cancelled.',
        emptyHint: 'Choose a longer time range to see earlier records.',
      },
      runtime: {
        groups: {
          sync: 'Synchronization and logs',
          oauth: 'Connecting Gmail and Microsoft 365',
          push: 'Instant new mail',
        },
        automaticSyncInterval: 'Automatic sync interval',
        automaticSyncIntervalEffect:
          'How often each mailbox is checked for new mail.',
        syncBatchSize: 'Messages per sync batch',
        syncBatchSizeEffect:
          'How many messages are fetched at a time. Lower it if a Provider limits your requests.',
        logRetention: 'Log retention',
        logRetentionEffect:
          'How long sync and send logs are kept; 0 keeps them forever. Mail itself is never deleted.',
        oauthCallbackUrl: 'OAuth redirect URL',
        oauthCallbackUrlEffect:
          'Enter it in the Google or Microsoft console when you add a Gmail or Microsoft 365 Provider.',
        oauthReturnUrl: 'Page after connecting',
        oauthReturnUrlEffect:
          'Where members land after they connect a mailbox.',
        minutes_one: '{{count}} minute',
        minutes_other: '{{count}} minutes',
        days_one: '{{count}} day',
        days_other: '{{count}} days',
        keepForever: 'Kept forever',
        minutesUnit: 'minutes',
        messagesUnit: 'messages',
        daysUnit: 'days',
        saved: 'Settings saved',
        push: 'Receive new mail instantly',
        pushEffect:
          'Gmail and Microsoft 365 report new mail at once instead of at the next check. Needs a public HTTPS address.',
        pushAddress: 'Address that receives the notifications',
        pushGmailAddress: 'Address to enter in Google Cloud',
        pushGmailTokenHint:
          'Use it as the endpoint of an authenticated Pub/Sub push subscription that signs as the configured service account.',
        pushGmailHint:
          'Copy it into your Pub/Sub push subscription before saving; it is not shown again.',
        pushGmailTopic:
          '{{name}} also needs a push topic, under Advanced when you edit it.',
        pushRegenerate: 'Generate a new address',
        pushGmailNeedsAddress:
          'Enter a valid address above to get the address for Google Cloud.',
        copyPushGmailAddress: 'Copy the address for {{name}}',
        copyPushAddress: 'Copy the address that receives the notifications',
        setByEnvironment: 'Set by the environment variable {{name}}',
      },
      change: {
        reverted: 'Emptied fields use the value set by the deployment.',
        shadowed:
          'Not in use yet: the environment variable {{name}} still sets it.',
        overridden: 'Not in use yet: the deployment still sets it.',
        restart: 'Takes effect after the application restarts.',
      },
      form: {
        addTitle: 'Add Provider',
        editTitle: 'Edit Provider',
        save: 'Save',
        discard: 'Discard changes',
        unsaved: 'Unsaved changes',
        cancel: 'Cancel',
        keepSecret: 'Unchanged',
        conflict:
          'Someone else changed the configuration first. It has been loaded again; save once more to apply your changes.',
        preset: 'Preset',
        presetCustom: 'Custom',
        presetHints: {
          'gmail-imap':
            'Members turn on 2-Step Verification and connect with an app password. For a team or Google Workspace, prefer the Gmail (OAuth) type.',
          'yahoo-mail':
            'Members connect with an app password generated in their Yahoo account security settings.',
          'icloud-mail':
            'SMTP works only on port 587 with STARTTLS, already filled in. Members connect with an Apple app-specific password.',
          'zoho-mail':
            'These are the servers for US (.com) accounts. For accounts in the EU, India or China, change the host suffix to .eu, .in or .com.cn.',
          fastmail:
            'Members connect with an app password created for third-party apps in Fastmail settings.',
          'tencent-exmail':
            'Members first turn on IMAP/SMTP in their webmail, then connect with an authorization code or a client-specific password.',
          'aliyun-qiye':
            'Members first turn on IMAP/SMTP in their webmail, then connect with an authorization code or a client-specific password.',
          'qq-mail':
            'Members first turn on IMAP/SMTP in their webmail, then connect with an authorization code or a client-specific password.',
          custom:
            'Enter the server addresses, ports and encryption your mail service gives.',
        },
        typeFixed: 'The type cannot be changed once added.',
        advanced: 'Advanced',
        port: 'Port',
        encryption: 'Encryption',
        sentCopyServer: 'Saved by the mail server',
        sentCopyClient: 'Saved by the application',
        sentFolder: 'Sent folder',
        verifyCertificate: 'Verify the server certificate',
        quotaProject: 'Quota project',
        quotaPerUser: 'Units per user per minute',
        quotaPerProject: 'Units per project per minute',
        errors: {
          required: 'This field is required.',
          nameTaken: 'This name is already in use.',
          port: 'Enter a port from 1 to 65535.',
          positiveInteger: 'Enter a whole number above 0.',
          range: 'Enter a whole number from {{min}} to {{max}}.',
          https: 'Enter a public address starting with https://.',
          returnPage:
            'Enter a path such as /main/mailboxes/accounts, or a full address.',
          tooLong: 'Enter at most {{max}} characters.',
          secretMissing:
            'No Client Secret is saved, so members cannot connect. Enter one.',
        },
      },
    },
  },
};

export type MailPagesResource = LocaleResource<typeof pagesEnUS>;

export default pagesEnUS;
