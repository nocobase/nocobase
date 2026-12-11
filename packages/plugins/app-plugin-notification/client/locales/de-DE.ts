import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  templates: {
    applicationDefault: 'Anwendungsstandard',
    inheritHint: 'Ein leeres Feld verwendet die integrierte Vorlage.',
    messageTitle: 'Titel',
    messageBody: 'Text',
    save: 'Speichern',
    invalidTemplate: 'Ungültige Vorlage oder unbekannte Variable.',
    templateChanged: 'Die Vorlage wurde geändert. Bitte neu laden.',
    title: 'Benachrichtigungsvorlagen',
    coverage:
      'Benachrichtigungen, die das System automatisch sendet, und wie sie aussehen. Benachrichtigungen aus Workflows oder eigenem Code werden möglicherweise nicht aufgeführt.',
    filters: 'Vorlagen filtern',
    search: 'Vorlagen durchsuchen',
    category: 'Kategorie',
    channel: 'Kanal',
    all: 'Alle',
    details: 'Vorlagendetails',
    close: 'Schließen',
    providedBy: 'Bereitgestellt von {{name}}',
    trigger: 'Wann sie gesendet wird',
    recipients: 'Wer sie erhält',
    businessRule: 'Versandbedingungen',
    languagePolicy: 'Sprache',
    combined:
      'Eine Nachricht enthält alle Sprachen ({{languages}}). Alle Empfänger erhalten denselben Inhalt.',
    singleLocale: 'Wird nur auf {{language}} gesendet.',
    status: 'Versandkanäle',
    statusHelp:
      'Zeigt, ob jeder Kanal eingerichtet ist. Die Verbindung wird nicht getestet, und es wird nicht bestätigt, dass Nachrichten zugestellt werden.',
    configured: 'Eingerichtet',
    unconfigured: 'Nicht eingerichtet',
    enabled: 'An',
    disabled: 'Aus',
    variables: 'Variablen',
    variablesHelp:
      'Platzhalter, die beim Senden der Benachrichtigung durch echte Werte ersetzt werden.',
    language: 'Sprache',
    synthetic:
      'Verwendet erfundene Beispieldaten. Die Vorschau sendet nie eine Benachrichtigung.',
    definition: 'Vorlage mit Variablen',
    preview: 'Vorschau',
    html: 'HTML-Version (als Code angezeigt)',
    technical: 'Technische Details',
    templateId: 'Vorlagen-ID',
    package: 'Paket',
    channelNames: 'Kanalnamen',
    channelTypes: {
      inApp: 'In-App-Nachricht',
      email: 'E-Mail',
    },
    loading: 'Wird geladen…',
    failed: 'Vorlagen konnten nicht geladen werden.',
    forbidden:
      'Sie haben keine Berechtigung, Benachrichtigungsvorlagen anzuzeigen.',
    notFound: 'Diese Vorlage existiert nicht mehr.',
    retry: 'Erneut versuchen',
    empty: 'Es gibt noch keine Benachrichtigungsvorlagen.',
    noResults: 'Keine Vorlage entspricht diesen Filtern.',
  },
  logs: {
    deliveryOperations: 'Lieferbetriebe',
    recipeDescription:
      'Verfolgen Sie jede Kanalübergabe und jeden Provider-Versuch.',
    redacted: 'Nachrichtentexte, Empfänger und Lease-Tokens werden geschwärzt.',
    providerAttempts: 'Provider-Versuche',
    eyebrow: 'Benachrichtigungen',
    title: 'Benachrichtigungsprotokolle',
    description:
      'Verfolgen Sie die Zustellung der Benachrichtigung und jeden Provider-Versuch. Nachrichtentexte, Empfänger und Lease-Tokens werden geschwärzt.',
    refreshing: 'Erfrischend…',
    refresh: 'Aktualisieren',
    deliveriesShown: 'Lieferungen angezeigt',
    needAttention: 'Brauche Aufmerksamkeit',
    unavailable: 'Protokolle nicht verfügbar',
    recent: 'Aktuelle Benachrichtigungen',
    loading: 'Lieferhistorie wird geladen…',
    emptyTitle: 'Noch keine Lieferungen',
    emptyDescription:
      'Zustellungsdatensätze werden hier angezeigt, nachdem Benachrichtigungen gesendet wurden.',
    expand: 'Benachrichtigung erweitern',
    collapse: 'Kollapsbenachrichtigung',
    noDeliveries: 'Keine Lieferungen verzeichnet.',
    noAttempts: 'Keine Versuche aufgezeichnet.',
    columns: {
      source: 'Quelle',
      notificationId: 'Benachrichtigungs-ID',
      status: 'Status',
      deliveries: 'Lieferungen',
      created: 'Erstellt',
      channel: 'Kanal',
      provider: 'Anbieter',
      attempts: 'Versuche',
      updated: 'Aktualisiert',
    },
  },
  status: {
    pending: 'ausstehend',
    processing: 'Verarbeitung',
    completed: 'abgeschlossen',
    partial: 'teilweise',
    failed: 'fehlgeschlagen',
    unknown: 'unbekannt',
    preparing: 'Vorbereitung',
    submitting: 'Einreichen',
    retrying: 'erneuter Versuch',
    accepted: 'akzeptiert',
  },
  errors: {
    requestFailed: 'Benachrichtigungsanforderung fehlgeschlagen.',
    inAppRecipientNotFound:
      'Der Empfänger der In-App-Benachrichtigung ist nicht vorhanden.',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Benachrichtigungen',
    notificationsDescription:
      'Channels, notification kinds and the delivery log.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Nachrichten',
    title: 'Benachrichtigungen',
    read: 'Anzeigen',
    manage: 'Verwalten',
  },
  settings: {
    title: 'Benachrichtigungen',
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
      unauthorized: 'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an.',
      network:
        'Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
      forbidden: 'You do not have permission to view notification settings.',
      notFound: 'This item no longer exists.',
      failed: 'Could not load. Check your connection and retry.',
    },
  },
  channels: {
    configuration: 'Configuration',
    builtin: 'Built in · no setup required',
    guideTitle: 'Add or change a channel',
    promptTitle: 'Development agent prompt',
    copyPrompt: 'Copy prompt',
    copied: 'Prompt copied.',
    manualCopy: 'Select the prompt and copy it manually.',
    agentPrompt:
      'Configure {{type}} in this NocoBase application. Check the installed notification plugins and use the application configuration mechanism for {{fields}}. Map secrets explicitly from the deployment environment. Keep credentials out of version control. Explain which files and environment variables change, how to restart, and who will receive the channel test.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary: 'Failed deliveries in the last 24 hours: {{count}}.',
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
    showFailures: 'Show failures',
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
      noRetry: 'No automatic retry after failure',
      retryValue: 'Up to {{count}} attempts, {{seconds}} s apart',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Add a channel under notification.channels in config.yml and restart the application. A channel type comes from an installed plugin; secrets belong in environment variables.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent: 'Test request {{id}}',
    testFailed: 'The test could not be sent.',
  },
  kinds: {
    policies: {
      sender: 'Vom Absender gewählt',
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
    search: 'Recipient or source ID',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Attempts',
    },
    directSend: 'Direct send',
    loadMore: 'Load more',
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
  },
  preferences: {
    title: 'Benachrichtigungen',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
    methods: {
      title: 'So erhalten Sie Benachrichtigungen',
      inApp: 'Ein',
      inAppDetail: 'Glocke in der oberen Leiste und Posteingang',
      noEmail: 'Keine E-Mail-Adresse',
      emailDetail: 'E-Mail-Adresse des Kontos',
    },
    tableTitle: 'Benachrichtigungseinstellungen',
    tableDescription:
      'Jeder Schalter wird einzeln gespeichert, ohne die anderen zu beeinflussen.',
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Mit „Immer gesendet“ gesperrte Kanäle legt die Richtlinie der Benachrichtigung fest; sie lassen sich nicht ausschalten.',
    notSent: 'Wird über diesen Kanal nicht gesendet',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Hier erscheinen Benachrichtigungen, für die installierte Plugins Ihnen die Wahl der Kanäle lassen. Benachrichtigungen, deren Kanal der Absender wählt, etwa Einladungen, sind nicht aufgeführt.',
    saveFailed: 'Your choice could not be saved.',
    errors: {
      unauthorized:
        'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an, um Ihre Benachrichtigungseinstellungen zu sehen.',
      forbidden:
        'Sie dürfen Ihre Benachrichtigungseinstellungen nicht ansehen.',
      notFound:
        'Diese Anwendung bietet keine persönlichen Benachrichtigungseinstellungen.',
      network:
        'Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
      failed:
        'Ihre Benachrichtigungseinstellungen konnten nicht geladen werden. Versuchen Sie es erneut.',
    },
  },
};

export default deDE;
