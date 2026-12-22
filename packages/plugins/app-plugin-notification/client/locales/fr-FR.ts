import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  templates: {
    add: 'Ajouter un modèle de notification',
    addTitle: 'Ajouter un modèle de notification',
    addHint:
      'Les modèles de notification s’ajoutent dans le code, par le plugin auquel appartient l’événement métier. Donnez ce prompt à un agent de développement pour en ajouter un.',
    agentPrompt:
      'Ajoute un modèle de notification à cette application NocoBase. Lis d’abord la Skill {{skill}}, en particulier {{reference}}.\n\nDans le service provider serveur du plugin auquel appartient l’événement métier, résous {{registry}} depuis {{module}} dans {{boot}} et appelle {{register}} avec : un id stable comme {{id}} ; contributor (le nom du paquet) et contributorLabel ; category, name, trigger, recipients et businessRule ; locales et languagePolicy ; des variables avec leurs descriptions ; des politiques de canal comme {{policies}} ; un {{content}} pur ; et un sample synthétique. Conserve le callback de libération que renvoie {{register}} et appelle-le dans {{shutdown}}.\n\nÉcris chaque texte destiné aux administrateurs sous la forme {{text}}, avec le texte anglais comme defaultValue, et ajoute les clés aux fichiers de langue client du plugin pour chaque langue qu’il fournit.\n\nEnvoie-le depuis le code métier via {{service}} : {{notify}}, en dérivant idempotencyKey de l’événement métier pour qu’un événement répété n’envoie qu’une fois.\n\nAjoute un test à côté des tests serveur existants du plugin qui enregistre le modèle et notifie avec, exécute lint, typecheck et test du plugin, puis liste les fichiers modifiés et indique où apparaît le modèle : Paramètres système › Notifications › Modèles de notification.',
    messageTitle: 'Titre',
    messageBody: 'Corps',
    save: 'Enregistrer',
    invalidTemplate: 'Modèle incorrect ou variable inconnue.',
    templateChanged: 'Le modèle a changé. Rechargez-le.',
    title: 'Modèles de notification',
    filters: 'Filtrer les modèles',
    search: 'Rechercher des modèles de notification',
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
    templateId: 'ID du modèle de notification',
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
    insertVariable: 'Insérer une variable',
    keepEditing: 'Continuer',
    kind: 'Modèle de notification',
    noChannel: 'Aucun canal',
    notEditable:
      'Le texte de ce modèle provient du code de son plugin et ne peut pas être modifié ici.',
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
    done: 'Terminé',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Notifications',
    notificationsDescription:
      'Canaux, modèles de notification, paramètres d’exécution et journal d’envois.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Messages',
    title: 'Notifications',
    read: 'Consulter',
    manage: 'Gérer',
    configure: 'Configurer',
  },
  settings: {
    title: 'Notifications',
    tabs: {
      channels: 'Channels',
      kinds: 'Modèles de notification',
      deliveries: 'Delivery log',
      runtime: 'Paramètres d’exécution',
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
    refresh: 'Actualiser',
    form: {
      discardTitle: 'Abandonner les modifications non enregistrées ?',
      discardDescription:
        'Vos modifications ne sont pas enregistrées. Si vous continuez, elles seront perdues.',
      keepEditing: 'Continuer la modification',
      discard: 'Abandonner les modifications',
      save: 'Enregistrer',
      unsaved: 'Modifications non enregistrées',
      choose: 'Choisir…',
      useDefault: 'Par défaut',
      keepSecret: 'Inchangé',
      notSet: 'Non défini',
      generate: 'Générer',
      advanced: 'Avancé',
      setByEnvironment: 'Défini par la variable d’environnement {{name}}',
      source: {
        config: 'Défini dans config.yml',
        store: 'Enregistré sur cette page',
        default: 'Valeur par défaut',
        code: 'Défini par le code de l’application',
      },
      channelSource: {
        environment:
          'Son service d’envoi est défini par des variables d’environnement.',
        config: 'Ce canal est défini dans config.yml.',
        store: 'Ce canal a été ajouté sur cette page.',
        code: 'Ce canal est défini par le code de l’application.',
      },
      errors: {
        required: 'Obligatoire.',
        range: 'Saisissez une valeur de {{min}} à {{max}}.',
        whole: 'Saisissez un nombre entier.',
        rateLimit:
          'Saisissez au moins 1 requête et une fenêtre de 1 à 86400 secondes, en nombres entiers.',
        name: 'Commencez par une lettre et n’utilisez que des lettres, chiffres, - ou _ ; aucun autre canal ne doit porter ce nom.',
        invalid: 'Vérifiez cette valeur.',
        userNeedsPassword:
          "Saisissez aussi le mot de passe avec le nom d'utilisateur.",
        passwordNeedsUser:
          "Saisissez aussi le nom d'utilisateur avec le mot de passe.",
      },
    },
    change: {
      restart: 'Prend effet après le redémarrage de l’application.',
      shadowed:
        'Pas encore utilisé : la variable d’environnement {{name}} le définit toujours.',
      overridden: 'Pas encore utilisé : le déploiement le définit toujours.',
    },
    runtime: {
      requests: 'requêtes',
      requestsPer: 'fois par',
      window: 'fenêtre',
      seconds: 'secondes',
      saved: 'Paramètres d’exécution enregistrés',
      saveFailed: 'Les paramètres n’ont pas pu être enregistrés.',
      readonly: {
        unavailable:
          'La configuration de cette application ne peut pas être modifiée ici.',
        storeDisabled:
          'L’enregistrement des paramètres ici est désactivé pour cette application. Modifiez-les dans config.yml puis redémarrez.',
        permission:
          'Vous pouvez consulter ces paramètres, mais pas les modifier.',
      },
      generated:
        'Une nouvelle clé est saisie. Après enregistrement, chaque navigateur doit réactiver le push.',
      locked: 'Verrouillé par le déploiement.',
    },
  },
  channels: {
    guideTitle: 'Comment ajouter ou modifier un canal',
    promptTitle: 'Consigne pour un agent de développement',
    copied: 'Prompt copied.',
    manualCopy:
      'Échec de la copie. Sélectionnez le texte et copiez-le manuellement.',
    agentPrompt:
      'Configurez le canal de notification « {{type}} » dans cette application NocoBase. Vérifiez d’abord que le plugin qui le fournit est enregistré, puis définissez {{fields}} via la configuration de l’application. Associez explicitement les secrets à l’environnement de déploiement et gardez les identifiants hors du dépôt. Ensuite, listez les fichiers modifiés et les variables d’environnement nécessaires, et expliquez comment redémarrer, tester et qui reçoit le message de test.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary_one:
      '{{count}} envoi a échoué au cours des dernières 24 heures.',
    failureSummary_many:
      '{{count}} envois ont échoué au cours des dernières 24 heures.',
    failureSummary_other:
      '{{count}} envois ont échoué au cours des dernières 24 heures.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Bot de groupe Feishu',
      'dingtalk-webhook': 'Bot de groupe DingTalk',
      'wecom-webhook': 'Bot de groupe WeCom',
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
      name: 'Nom',
      type: 'Type',
      contributor: 'Provided by',
      last24h: 'Envois des dernières 24 heures',
      status: 'Statut',
      actions: 'Actions',
    },
    failedCount: '{{count}} failed',
    acceptedCount: '{{count}} accepted',
    test: 'Test',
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
    attention: 'À vérifier',
    builtinBadge: 'Intégré',
    config: {
      enabled: 'Activé',
      howToChange: 'Comment modifier',
      name: 'Nom du canal',
      set: 'Défini',
      type: 'Type',
      unset: 'Non défini',
    },
    copy: 'Copier',
    emptyHint:
      'Les canaux e-mail, robot de groupe, SMS et push navigateur apparaissent ici une fois ajoutés.',
    emptyTitle: 'Aucun canal pour l’instant',
    pendingCount: 'En attente ou nouvel essai {{count}}',
    showDeliveries: 'Voir le journal des envois',
    testDisabled: 'Le canal est désactivé.',
    testSending: 'Envoi…',
    testToEmail:
      'Envoie un e-mail de test uniquement à l’adresse de votre compte. Il apparaît dans le journal des envois.',
    testToInbox:
      'Envoie un message de test dans votre propre boîte de réception. Il apparaît dans le journal des envois.',
    testToPhone:
      'Envoie un SMS de test uniquement à votre numéro vérifié. Il apparaît dans le journal des envois.',
    testUnsupported: 'Ce type de canal ne peut pas envoyer de test.',
    yamlCopied: 'Exemple de configuration copié.',
    yamlTitle: 'Exemple de config.yml',
    add: 'Ajouter un canal',
    filters: 'Filtrer les canaux',
    search: 'Rechercher des canaux',
    allTypes: 'Tous les types',
    allStatuses: 'Tous les statuts',
    health: {
      normal: 'Normal',
      attention: 'À vérifier',
      disabled: 'Désactivé',
    },
    total: '{{count}} au total',
    noMatches: 'Aucun canal ne correspond à ces filtres.',
    actionsFor: 'Actions pour {{name}}',
    edit: 'Modifier',
    view: 'Voir',
    delete: 'Supprimer',
    deleted: '{{name}} supprimé',
    deleteFailed: 'Le canal n’a pas pu être supprimé.',
    deleteTitle: 'Supprimer {{name}} ?',
    restore: 'Rétablir les valeurs de config.yml',
    restoreTitle: 'Rétablir {{name}} avec les valeurs de config.yml ?',
    restoreDescription:
      'Ce qui a été enregistré sur cette page est supprimé et les valeurs de config.yml s’appliquent aussitôt.',
    restored: '{{name}} rétabli avec les valeurs de config.yml',
    restoreFailed: 'Les valeurs n’ont pas pu être rétablies.',
    deleteBlocked:
      '« {{entry}} » est encore utilisé par {{users}}. Faites-leur utiliser un autre service d’envoi avant de supprimer ce canal.',
    deleteDescription:
      'Plus aucune notification n’est envoyée par ce canal, dès maintenant. Son journal d’envois est conservé.',
    form: {
      usedBy: 'Également utilisé par : {{users}}',
      addTitle: 'Ajouter un canal',
      editTitle: 'Modifier le canal',
      viewTitle: 'Détails du canal',
      saved: '{{name}} enregistré',
      saveFailed: 'Le canal n’a pas pu être enregistré.',
      readonly: {
        builtin:
          'La boîte de réception intégrée ne nécessite aucune configuration.',
        config: 'Ce canal est défini dans config.yml : il se modifie là.',
        code: 'Ce canal est défini par le code de l’application.',
        permission: 'Vous pouvez consulter ce canal, mais pas le modifier.',
        storeDisabled:
          'L’enregistrement des paramètres ici est désactivé pour cette application. Modifiez ce canal dans config.yml puis redémarrez.',
        locked:
          'Le déploiement verrouille ce canal : il ne peut pas être modifié ici.',
      },
    },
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
    kind: 'Modèle de notification',
    time: 'Time',
    ranges: {
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      all: 'All time',
    },
    search: 'Destinataire, ID de notification, nom ou ID de source (exact)',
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
    allKinds: 'Tous les modèles de notification',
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
};

export default frFR;
