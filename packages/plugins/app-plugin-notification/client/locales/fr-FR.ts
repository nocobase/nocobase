import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  templates: {
    applicationDefault: 'Modèle par défaut de l’application',
    inheritHint: 'Laissez le champ vide pour utiliser le modèle intégré.',
    messageTitle: 'Titre',
    messageBody: 'Corps',
    save: 'Enregistrer',
    invalidTemplate: 'Modèle incorrect ou variable inconnue.',
    templateChanged: 'Le modèle a changé. Rechargez-le.',
    title: 'Modèles de notification',
    coverage:
      'Les notifications que le système envoie automatiquement, et leur apparence. Les notifications envoyées par des workflows ou du code personnalisé peuvent ne pas figurer ici.',
    filters: 'Filtrer les modèles',
    search: 'Rechercher des modèles',
    category: 'Catégorie',
    channel: 'Canal',
    all: 'Tous',
    details: 'Détails du modèle',
    close: 'Fermer',
    providedBy: 'Fourni par {{name}}',
    trigger: 'Quand il est envoyé',
    recipients: 'Qui le reçoit',
    businessRule: "Conditions d'envoi",
    languagePolicy: 'Langue',
    combined:
      'Un seul message contient toutes les langues ({{languages}}). Chaque destinataire reçoit le même contenu.',
    singleLocale: 'Envoyé uniquement en {{language}}.',
    status: "Canaux d'envoi",
    statusHelp:
      'Indique si chaque canal est configuré. Cela ne teste pas la connexion et ne garantit pas que les messages sont remis.',
    configured: 'Configuré',
    unconfigured: 'Non configuré',
    enabled: 'Activé',
    disabled: 'Désactivé',
    variables: 'Variables',
    variablesHelp:
      "Espaces réservés remplacés par les vraies valeurs lors de l'envoi de la notification.",
    language: 'Langue',
    synthetic:
      "Utilise des données d'exemple fictives. L'aperçu n'envoie jamais de notification.",
    definition: 'Modèle avec variables',
    preview: 'Aperçu',
    html: 'Version HTML (affichée sous forme de code)',
    technical: 'Détails techniques',
    templateId: 'ID du modèle',
    package: 'Paquet',
    channelNames: 'Noms des canaux',
    channelTypes: {
      inApp: "Message dans l'application",
      email: 'E-mail',
    },
    loading: 'Chargement…',
    failed: 'Impossible de charger les modèles.',
    forbidden:
      "Vous n'avez pas l'autorisation de consulter les modèles de notification.",
    notFound: "Ce modèle n'existe plus.",
    retry: 'Réessayer',
    empty: "Il n'y a pas encore de modèle de notification.",
    noResults: 'Aucun modèle ne correspond à ces filtres.',
  },
  logs: {
    deliveryOperations: 'Opérations de livraison',
    recipeDescription:
      'Tracez chaque transfert de canal et chaque tentative de fournisseur.',
    redacted:
      'Les corps des messages, les destinataires et les jetons de bail sont expurgés.',
    providerAttempts: 'Tentatives du fournisseur',
    eyebrow: 'Notifications',
    title: 'Journaux de notifications',
    description:
      'Tracez la livraison des notifications et chaque tentative du fournisseur. Les corps des messages, les destinataires et les jetons de bail sont expurgés.',
    refreshing: 'Rafraîchissant…',
    refresh: 'Actualiser',
    deliveriesShown: 'Livraisons affichées',
    needAttention: "Besoin d'attention",
    unavailable: 'Journaux indisponibles',
    recent: 'Notifications récentes',
    loading: "Chargement de l'historique des livraisons…",
    emptyTitle: 'Pas encore de livraisons',
    emptyDescription:
      "Les enregistrements de livraison apparaîtront ici après l'envoi des notifications.",
    expand: 'Développer la notification',
    collapse: "Notification d'effondrement",
    noDeliveries: 'Aucune livraison enregistrée.',
    noAttempts: 'Aucune tentative enregistrée.',
    columns: {
      source: 'Origine',
      notificationId: 'ID de notification',
      status: 'Statut',
      deliveries: 'Livraisons',
      created: 'Créé',
      channel: 'Canal',
      provider: 'Fournisseur',
      attempts: 'Tentatives',
      updated: 'Mis à jour',
    },
  },
  status: {
    pending: 'en attente',
    processing: 'traitement',
    completed: 'terminé',
    partial: 'partiel',
    failed: 'a échoué',
    unknown: 'inconnu',
    preparing: 'préparation',
    submitting: 'soumission',
    retrying: 'nouvelle tentative',
    accepted: 'accepté',
  },
  errors: {
    requestFailed: 'La demande de notification a échoué.',
    inAppRecipientNotFound:
      "Le destinataire des notifications dans l'application n'existe pas.",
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
    read: 'Consulter',
    manage: 'Gérer',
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
      unauthorized: 'Votre session a expiré. Reconnectez-vous pour continuer.',
      network:
        'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.',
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
      sender: 'Au choix de l’expéditeur',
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
    title: 'Notifications',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
    methods: {
      title: 'Comment vous recevez les notifications',
      inApp: 'Activé',
      inAppDetail: 'Cloche de la barre supérieure et boîte de réception',
      noEmail: 'Aucune adresse e-mail',
      emailDetail: 'E-mail du compte',
    },
    tableTitle: 'Préférences de notification',
    tableDescription:
      'Chaque interrupteur est enregistré séparément, sans modifier les autres.',
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Les canaux verrouillés « Toujours envoyé » sont fixés par la règle de la notification et ne peuvent pas être désactivés.',
    notSent: 'Non envoyé sur ce canal',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Les notifications dont les plugins installés vous laissent choisir les canaux apparaissent ici. Celles dont l’expéditeur choisit le canal, comme les invitations, ne sont pas listées.',
    saveFailed: 'Your choice could not be saved.',
    errors: {
      unauthorized:
        'Votre session a expiré. Reconnectez-vous pour voir vos paramètres de notification.',
      forbidden:
        'Vous n’êtes pas autorisé à voir vos paramètres de notification.',
      notFound:
        'Cette application ne propose pas de paramètres de notification personnels.',
      network:
        'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.',
      failed:
        'Impossible de charger vos paramètres de notification. Réessayez.',
    },
  },
};

export default frFR;
