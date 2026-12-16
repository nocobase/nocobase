import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  templates: {
    inheritHint: 'Videz un champ pour revenir à son texte intégré.',
    messageTitle: 'Titre',
    messageBody: 'Corps',
    save: 'Enregistrer',
    invalidTemplate: 'Modèle incorrect ou variable inconnue.',
    templateChanged: 'Le modèle a changé. Rechargez-le.',
    title: 'Modèles de notification',
    coverage:
      'Notifications envoyées automatiquement par le système et leur contenu. Celles envoyées directement par des workflows ou du code personnalisé n’y figurent pas.',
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
      'Le plugin déclare la politique de canaux ; elle est en lecture seule ici. « Configuré » indique seulement que config.yml a un canal actif, pas que l’envoi réussira.',
    configured: 'Configuré',
    unconfigured: 'Non configuré',
    enabled: 'Activé',
    disabled: 'Désactivé',
    variables: 'Variables',
    variablesHelp:
      "Espaces réservés remplacés par les vraies valeurs lors de l'envoi de la notification.",
    language: 'Langue',
    synthetic: 'Utilise des données fictives et n’envoie jamais.',
    preview: 'Aperçu',
    technical: 'Détails techniques',
    templateId: 'ID du modèle',
    package: 'Paquet',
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
    allCategories: 'Toutes les catégories',
    allChannels: 'Tous les canaux',
    builtIn: 'Texte intégré utilisé',
    customized: 'Texte personnalisé utilisé',
    discard: 'Abandonner les modifications',
    discardOnClose: 'En fermant, vos modifications du texte seront perdues.',
    discardOnChannel:
      'Si vous changez de canal, vos modifications non enregistrées seront perdues.',
    discardOnLanguage:
      'En changeant de langue, les modifications non enregistrées seront perdues.',
    discardTitle: 'Abandonner les modifications non enregistrées ?',
    editForbidden:
      'La permission de gestion est nécessaire pour modifier ce texte.',
    insertVariable: 'Insérer une variable :',
    keepEditing: 'Continuer',
    kind: 'Type de notification',
    noChannel: 'Aucun canal',
    notEditable:
      'Le texte de ce type vient du code du plugin et ne peut pas être modifié ici.',
    reload: 'Recharger',
    restore: 'Rétablir le texte intégré',
    restoreDescription:
      'Le titre et le corps personnalisés en {{language}} sont supprimés et le texte intégré est rétabli.',
    restoreTitle: 'Rétablir le texte intégré ?',
    restored: 'Texte intégré rétabli.',
    saveFailed: 'Le texte n’a pas pu être enregistré.',
    saved: 'Texte enregistré.',
    text: 'Texte',
    unknownVariables:
      'Variables inconnues {{variables}}. Corrigez-les avant d’enregistrer.',
    unsaved: 'Modifications non enregistrées',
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
    failedBadge: '{{count}} échecs',
    refresh: 'Actualiser',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'Comment ajouter ou modifier un canal',
    promptTitle: 'Consigne pour un agent de développement',
    copied: 'Prompt copied.',
    manualCopy:
      'Échec de la copie. Sélectionnez le texte et copiez-le manuellement.',
    agentPrompt:
      'Configurez le canal de notification « {{type}} » dans cette application NocoBase. Vérifiez d’abord que le plugin qui le fournit est enregistré, puis définissez {{fields}} via la configuration de l’application. Associez explicitement les secrets à l’environnement de déploiement et gardez les identifiants hors du dépôt. Ensuite, listez les fichiers modifiés et les variables d’environnement nécessaires, et expliquez comment redémarrer, tester et qui reçoit le message de test.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary:
      '{{count}} envois ont échoué au cours des dernières 24 heures.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: 'Nouvelles tentatives',
    },
    title: 'Channels',
    failing:
      'Failed deliveries on {{channel}} in the last 24 hours: {{count}}.',
    showFailures: 'Voir les échecs',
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
      noRetry: 'Nouvelle tentative : aucune après un échec',
      retryValue:
        'Nouvelle tentative : jusqu’à {{count}} essais après un échec, toutes les {{seconds}} s',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Ajoutez un canal sous notification.channels dans config.yml et redémarrez l’application. Seuls les types de canal des plugins installés sont listés ; gardez les secrets dans des variables d’environnement.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent:
      'Test accepté · enregistrement {{id}}. Les compteurs des dernières 24 heures sont à jour.',
    testFailed: 'The test could not be sent.',
    acceptedLabel: '· acceptées',
    attention: 'À vérifier',
    builtinBadge: 'Intégré',
    config: {
      audience: 'Destinataires',
      description:
        'Issu de notification.channels.{{name}} dans config.yml, en lecture seule. Les modifications s’appliquent après un redémarrage.',
      disabled: 'Désactivé (enabled: false)',
      enabled: 'Activé',
      howToChange: 'Comment modifier',
      name: 'Nom du canal',
      secretHint:
        'Les secrets indiquent seulement s’ils sont définis, jamais leur contenu.',
      set: 'Défini',
      settings: 'Paramètres',
      status: 'Statut',
      type: 'Type',
      unset: 'Non défini',
    },
    configured: 'Canaux configurés',
    configuredHint:
      'Issu de notification.channels dans config.yml ; les modifications s’appliquent après un redémarrage',
    copy: 'Copier',
    emptyHint:
      'L’e-mail, les bots de groupe, les SMS et les notifications push s’ajoutent sous notification.channels dans config.yml et apparaissent ici après un redémarrage.',
    emptyTitle: 'Aucun autre canal pour l’instant',
    howToAdd: 'Comment ajouter un canal',
    noFailures: 'Aucun échec',
    pendingCount: 'En attente ou nouvel essai {{count}}',
    showDeliveries: 'Voir le journal des envois',
    testDisabled: 'Le canal est désactivé dans config.yml.',
    testSending: 'Envoi…',
    testToEmail:
      'Envoie un e-mail de test uniquement à l’adresse de votre compte. Il apparaît dans le journal des envois.',
    testToInbox:
      'Envoie un message de test dans votre propre boîte de réception. Il apparaît dans le journal des envois.',
    testToPhone:
      'Envoie un SMS de test uniquement à votre numéro vérifié. Il apparaît dans le journal des envois.',
    testUnsupported: 'Ce type de canal ne peut pas envoyer de test.',
    unknownCount: 'Résultat inconnu {{count}}',
    viewConfig: 'Voir la configuration de {{channel}}',
    yamlCopied: 'Exemple de configuration copié.',
    yamlTitle: 'Exemple de config.yml',
  },
  kinds: {
    policies: {
      sender: 'Au choix de l’expéditeur',
      required: 'Toujours',
      on: 'On by default',
      off: 'Off by default',
    },
    adjustable: 'People can change: {{channels}}',
    notAdjustable: 'People cannot change it',
    sentDirectly: 'Sent directly to configured channels',
    sentLast7Days: 'Sent {{count}} in 7 days',
    policyTitle: 'Channel policy',
    personCanChange: 'each person can change it',
    adjustableShort: 'Modifiable par chacun',
    notAdjustableShort: 'Non modifiable',
    policyHint:
      'Toujours : impossible à désactiver. Activé ou désactivé par défaut : modifiable dans Paramètres personnels › Notifications. Le plugin qui enregistre chaque type déclare sa politique de canaux.',
    senderSelects:
      'L’expéditeur choisit les canaux et envoie directement aux canaux configurés',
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
    search: 'Destinataire, ID de notification ou de source (exact)',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Essais',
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
    allChannels: 'Tous les canaux',
    allKinds: 'Tous les types',
    clearFilters: 'Effacer les filtres',
    clearSearch: 'Effacer la recherche',
    copied: 'Copié.',
    copy: 'Copier {{value}}',
    deliveryId: 'ID d’envoi',
    notificationId: 'ID de notification',
    emptyHint:
      'Les envois apparaissent ici une fois les notifications envoyées.',
    emptyTitle: 'Aucun envoi pour l’instant',
    noResults: 'Aucun envoi ne correspond à ces filtres.',
    reasonPlaceholder: 'Par exemple : mot de passe SMTP mis à jour',
    recipientLabel: 'à',
    retried: 'L’envoi a été soumis à nouveau.',
    total: '{{count}} au total',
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
  dataTable: {
    firstPage: 'Première page',
    lastPage: 'Dernière page',
    nextPage: 'Page suivante',
    previousPage: 'Page précédente',
    pageOf: 'Page {{page}} sur {{pageCount}}',
    rowsPerPage: 'Lignes par page',
    selectedCount: '{{selected}} ligne(s) sur {{total}} sélectionnée(s).',
  },
  configForms: {
    section: {
      title: 'Canaux de notification',
      description:
        'Les canaux par lesquels partent les notifications ; la boîte de réception de l’application est intégrée',
      channels: 'Canaux de notification',
    },
    builtIn: {
      title: 'Canaux intégrés',
      description:
        'Toujours disponibles. Ils ne peuvent pas être modifiés ni supprimés ici.',
      protected: 'Intégré et protégé',
      plugin: 'Fourni par un plugin et configuré dans sa propre section',
      view: 'Afficher',
    },
    variants: {
      email: {
        title: 'E-mail',
        description: 'Envoie via un expéditeur de messagerie système',
        hint: 'Choisissez un expéditeur parmi les Expéditeurs de messagerie système (mailers). Ils s’ajoutent et se modifient dans cette section ; ce canal n’y fait que référence.',
      },
      smtp: {
        title: 'SMTP',
        description: 'Un serveur SMTP à lui',
        hint: 'Pour un canal avec son propre serveur SMTP. Quand plusieurs fonctionnalités envoient des e-mails, préférez un canal E-mail avec un expéditeur partagé.',
      },
      resend: {
        title: 'Resend',
        description: 'L’API e-mail de Resend',
        hint: 'Créez une clé d’API dans le tableau de bord Resend et vérifiez le domaine de l’adresse d’expédition.',
      },
      sms: {
        title: 'SMS',
        description: 'SMS Alibaba Cloud ou Tencent Cloud',
        hint: 'Choisissez le service puis renseignez ses identifiants sous aliyun ou tencent. Chaque type de notification nécessite un modèle approuvé : définissez templates.<kind>.templateId, et templates.<kind>.params.<name> pour ses paramètres.',
      },
      'feishu-webhook': {
        title: 'Webhook Feishu',
        description: 'Un bot de groupe Feishu',
        hint: 'Ajoutez un bot personnalisé au groupe Feishu et collez son URL de webhook. Définissez le secret de signature si la vérification est activée.',
      },
      'dingtalk-webhook': {
        title: 'Webhook DingTalk',
        description: 'Un robot de groupe DingTalk',
        hint: 'Ajoutez un robot personnalisé au groupe DingTalk et collez son URL de webhook. Définissez le secret de signature si le robot signe.',
      },
      'wecom-webhook': {
        title: 'Webhook WeCom',
        description: 'Un robot de groupe WeCom',
        hint: 'Ajoutez un robot de groupe dans WeCom et collez son URL de webhook, qui commence par https://qyapi.weixin.qq.com/.',
      },
    },
    fields: {
      enabled: {
        title: 'Activé',
        description: 'Les notifications sont envoyées sur ce canal.',
      },
      mailer: {
        title: 'Expéditeur de messagerie',
        description:
          'L’entrée des expéditeurs de messagerie système utilisée par ce canal.',
      },
      from: {
        title: 'Expéditeur',
        description: 'Par exemple NocoBase <noreply@example.com>.',
      },
      replyTo: {
        title: 'Adresse de réponse',
      },
      host: {
        title: 'Hôte SMTP',
      },
      port: {
        title: 'Port SMTP',
      },
      secure: {
        title: 'TLS direct',
        description:
          'Se connecte en TLS dès le départ, généralement sur le port 465.',
      },
      authUser: {
        title: 'Nom d’utilisateur',
      },
      authPass: {
        title: 'Mot de passe',
        description:
          'Stocké chiffré. En modification, laissez vide pour garder l’actuel.',
      },
      apiKey: {
        title: 'Clé d’API',
        description:
          'Stockée chiffrée. En modification, laissez vide pour garder l’actuelle.',
      },
      service: {
        title: 'Service SMS',
        description:
          'aliyun ou tencent ; renseignez les identifiants correspondants.',
      },
      signName: {
        title: 'Signature',
        description: 'La signature SMS approuvée.',
      },
      templateId: {
        title: 'ID du modèle',
        description: 'Le modèle approuvé pour ce type de notification.',
      },
      templateParam: {
        title: 'Paramètre du modèle',
        description:
          'Remplit un paramètre du modèle avec une valeur de la notification.',
      },
      aliyunAccessKeyId: {
        title: 'AccessKey ID Alibaba Cloud',
      },
      aliyunAccessKeySecret: {
        title: 'Secret AccessKey Alibaba Cloud',
      },
      aliyunEndpoint: {
        title: 'Endpoint Alibaba Cloud',
      },
      aliyunRegionId: {
        title: 'Région Alibaba Cloud',
      },
      tencentSecretId: {
        title: 'SecretId Tencent Cloud',
      },
      tencentSecretKey: {
        title: 'SecretKey Tencent Cloud',
      },
      tencentSdkAppId: {
        title: 'SdkAppId SMS',
        description: 'L’ID de l’application SMS dans la console Tencent Cloud.',
      },
      tencentEndpoint: {
        title: 'Endpoint Tencent Cloud',
      },
      tencentRegion: {
        title: 'Région Tencent Cloud',
      },
      webhookUrl: {
        title: 'URL du webhook',
        description: 'Stockée chiffrée, car elle contient le jeton du bot.',
      },
      secret: {
        title: 'Secret de signature',
        description: 'Uniquement si le bot vérifie les signatures.',
      },
    },
  },
};

export default frFR;
