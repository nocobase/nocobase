import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  templates: {
    add: 'Ajouter un modèle de notification',
    addTitle: 'Ajouter un modèle de notification',
    addHint:
      'Les modèles de notification s’ajoutent dans le code, par le plugin auquel appartient l’événement métier. Donnez ce prompt à un agent de développement pour en ajouter un.',
    agentPrompt:
      'Ajoute un modèle de notification à cette application NocoBase. Lis d’abord la Skill {{skill}}, en particulier {{reference}}.\n\nDans le service provider serveur du plugin auquel appartient l’événement métier, résous {{service}} depuis {{module}} dans {{boot}} et appelle {{register}} avec : un id stable comme {{id}} ; contributor (le nom du paquet) et contributorLabel ; category, name, trigger, recipients et businessRule ; languagePolicy ; des variables avec leurs descriptions ; des politiques de canal comme {{policies}} ; {{defaults}} avec le titre et le corps dans chaque langue ; et un exemple de données fictives (sample). Conserve le callback de désinscription que renvoie {{register}} et appelle-le dans {{shutdown}}.\n\nÉcris chaque texte destiné aux administrateurs sous la forme {{text}}, avec le texte anglais comme defaultValue, et ajoute les clés aux fichiers de langue client du plugin pour chaque langue qu’il fournit.\n\nEnvoie-le depuis le code métier via {{service}} : {{send}}, en dérivant idempotencyKey de l’événement métier pour qu’un événement répété n’envoie qu’une fois. Pour un lien ou un code à usage unique, déclare {{directOnly}} et envoie-le plutôt avec {{sendDirect}}, afin qu’il n’entre jamais dans le journal d’envoi.\n\nAjoute un test à côté des tests serveur existants du plugin qui enregistre le modèle et l’utilise pour envoyer une notification, exécute lint, typecheck et test du plugin, puis liste les fichiers modifiés et indique où apparaît le modèle : Paramètres système › Notifications › Modèles de notification.',
    messageTitle: 'Titre',
    messageBody: 'Corps',
    save: 'Enregistrer',
    invalidTemplate: 'Variable inconnue ou modèle non valide.',
    directOnly: 'Envoi direct uniquement',
    directOnlyHint:
      'Envoyé uniquement en direct et de façon synchrone, jamais consigné dans le journal d’envoi.',
    conflictTitle: 'Une autre personne a modifié ce texte',
    conflictHint:
      'Rien n’a été enregistré. Copiez les modifications à conserver, puis chargez le texte le plus récent.',
    loadLatest: 'Abandonner mes modifications et charger la dernière version',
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
    businessRule: 'Conditions d’envoi',
    languagePolicy: 'Langue',
    combined:
      'Un seul message contient toutes les langues ({{languages}}). Chaque destinataire reçoit le même contenu.',
    singleLocale: 'Envoyé uniquement en {{language}}.',
    status: 'Canaux d’envoi',
    configured: 'Configuré',
    unconfigured: 'Non configuré',
    enabled: 'Activé',
    disabled: 'Désactivé',
    variables: 'Variables',
    variablesHelp:
      'Variables remplacées par les valeurs réelles lors de l’envoi de la notification.',
    language: 'Langue',
    synthetic: 'Utilise des données fictives et n’envoie jamais.',
    preview: 'Aperçu',
    technical: 'Détails techniques',
    templateId: 'ID du modèle de notification',
    package: 'Paquet',
    channelTypes: {
      inApp: 'Message dans l’application',
      email: 'E-mail',
    },
    loading: 'Chargement…',
    failed: 'Impossible de charger les modèles.',
    forbidden:
      'Vous n’avez pas l’autorisation de consulter les modèles de notification.',
    notFound: 'Ce modèle n’existe plus.',
    retry: 'Réessayer',
    empty: 'Aucun modèle de notification pour l’instant',
    noResults: 'Aucun modèle ne correspond à ces filtres',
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
    discardTitle: 'Abandonner les modifications non enregistrées ?',
    editForbidden:
      'L’autorisation de gestion est nécessaire pour modifier ce texte.',
    insertVariable: 'Insérer une variable',
    keepEditing: 'Continuer la modification',
    kind: 'Modèle de notification',
    noChannel:
      'Aucun canal configuré. Ajoutez-en ou activez-en un dans l’onglet Canaux.',
    notEditable:
      'Le texte de ce modèle provient du code de son plugin et ne peut pas être modifié ici.',
    restore: 'Rétablir le texte intégré',
    restoreDescription:
      'Le titre et le corps personnalisés en {{language}} sont supprimés et le texte intégré est rétabli.',
    restoreTitle: 'Rétablir le texte intégré ?',
    restored: 'Texte intégré rétabli',
    saveFailed: 'Le texte n’a pas pu être enregistré.',
    saved: 'Texte enregistré',
    text: 'Texte',
    unknownVariables:
      'Variables inconnues {{variables}}. Corrigez-les avant d’enregistrer.',
    fillDefault: 'Insérer le texte par défaut',
    fillShared: 'Insérer le texte partagé',
    blankText:
      'Saisissez un texte ou videz le champ pour utiliser le texte par défaut.',
    unmatchedBraces:
      'Accolades non appariées : {{braces}}. Écrivez les variables sous la forme {{example}}.',
    searchVariables: 'Rechercher des variables',
    noMatchingVariables: 'Aucune variable correspondante',
    lastChangedBy: 'Dernière modification par {{name}}, {{time}}',
    lastChanged: 'Dernière modification : {{time}}',
    unsaved: 'Modifications non enregistrées',
    emptyHint:
      'Les modèles apparaissent ici dès qu’un plugin les enregistre dans son code.',
    statusFilter: 'État du modèle',
    allTemplates: 'Tous les modèles',
    customizedOnly: 'Modifiés uniquement',
    channelOverridesOnly: 'Avec modèles par canal',
    templateMode: 'Modèle',
    sharedDefaultAll: 'Partagé sur tous les canaux',
    sharedDefaultLabel: 'Modèle commun',
    modifiedBadge: 'Modifié',
    sharedDefaultTab: 'Commun (par défaut)',
    addChannelOverride: 'Ajouter un modèle de canal',
    removeChannelOverride: 'Retirer ce canal',
    removeChannelTitle: 'Retirer le modèle de canal ?',
    removeChannelDescription:
      'Le modèle personnalisé pour {{channel}} en {{language}} sera retiré et suivra à nouveau le modèle commun.',
    channelOverrideRemoved: 'Modèle de canal retiré.',
    channelOverrideHint:
      'Remplace uniquement {{channel}}. Le retirer rétablit le modèle commun.',
    policySummary:
      'Politique par défaut et canaux (les modifications s’appliquent aux éléments héritant du modèle global)',
    showDetails: 'Déplier',
    hideDetails: 'Replier',
    emailAutoLinkHint:
      'Les e-mails ajoutent automatiquement le lien si aucune variable de lien ne figure dans le corps.',
  },
  logs: {
    deliveryOperations: 'Suivi des envois',
    recipeDescription:
      'Suivez chaque transmission à un canal et chaque tentative auprès du fournisseur.',
    redacted:
      'Le corps des messages, les destinataires et les jetons de verrouillage sont masqués.',
    providerAttempts: 'Tentatives auprès du fournisseur',
    eyebrow: 'Notifications',
    title: 'Journal des notifications',
    description:
      'Suivez l’envoi des notifications et chaque tentative auprès du fournisseur. Le corps des messages, les destinataires et les jetons de verrouillage sont masqués.',
    refreshing: 'Actualisation…',
    refresh: 'Actualiser',
    deliveriesShown: 'Envois affichés',
    needAttention: 'À vérifier',
    unavailable: 'Journal indisponible',
    recent: 'Notifications récentes',
    loading: 'Chargement du journal d’envoi…',
    emptyTitle: 'Aucun envoi pour l’instant',
    emptyDescription:
      'Les envois apparaissent ici une fois les notifications envoyées.',
    expand: 'Développer la notification',
    collapse: 'Réduire la notification',
    noDeliveries: 'Aucun envoi enregistré',
    noAttempts: 'Aucune tentative enregistrée',
    columns: {
      source: 'Source',
      notificationId: 'ID de notification',
      status: 'Statut',
      deliveries: 'Envois',
      created: 'Création',
      channel: 'Canal',
      provider: 'Fournisseur',
      attempts: 'Tentatives',
      updated: 'Mise à jour',
    },
  },
  status: {
    pending: 'en attente',
    processing: 'en cours',
    completed: 'terminé',
    partial: 'partiel',
    failed: 'échec',
    unknown: 'inconnu',
    preparing: 'en préparation',
    submitting: 'en cours d’envoi',
    retrying: 'nouvelle tentative',
    accepted: 'accepté',
  },
  errors: {
    requestFailed: 'La requête de notification a échoué.',
    inAppRecipientNotFound:
      'Le destinataire du message dans l’application n’existe pas.',
  },
  common: {
    close: 'Fermer',
    done: 'Terminé',
    cancel: 'Annuler',
  },
  nav: {
    notifications: 'Notifications',
    notificationsDescription:
      'Canaux, modèles de notification, paramètres d’exécution et journal d’envoi.',
    preferencesDescription:
      'Choisissez comment recevoir chaque type de notification.',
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
      channels: 'Canaux',
      kinds: 'Modèles de notification',
      deliveries: 'Journal d’envoi',
      runtime: 'Paramètres d’exécution',
    },
    loading: 'Chargement…',
    retryLoad: 'Réessayer',
    errors: {
      unauthorized: 'Votre session a expiré. Reconnectez-vous pour continuer.',
      network:
        'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.',
      forbidden:
        'Vous n’avez pas l’autorisation de consulter les paramètres de notification.',
      notFound: 'Cet élément n’existe plus.',
      failed: 'Chargement impossible. Vérifiez votre connexion et réessayez.',
    },
    refresh: 'Actualiser',
    form: {
      discardTitle: 'Abandonner les modifications non enregistrées ?',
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
        name: 'Commencez par une lettre et n’utilisez que des lettres, chiffres, - ou _ ; aucun autre canal ne doit porter ce nom.',
        invalid: 'Vérifiez cette valeur.',
        userNeedsPassword:
          'Saisissez aussi le mot de passe avec le nom d’utilisateur.',
        passwordNeedsUser:
          'Saisissez aussi le nom d’utilisateur avec le mot de passe.',
      },
    },
    change: {
      restart: 'Prend effet après le redémarrage de l’application.',
      shadowed:
        'Pas encore appliqué : la variable d’environnement {{name}} impose toujours sa valeur.',
      overridden:
        'Pas encore appliqué : le déploiement impose toujours sa valeur.',
    },
    runtime: {
      requests: 'requêtes',
      requestsPer_one: 'fois par',
      requestsPer_many: 'fois par',
      requestsPer_other: 'fois par',
      window: 'fenêtre',
      seconds_one: 'seconde',
      days_one: 'jour',
      seconds_many: 'secondes',
      days_many: 'jours',
      seconds_other: 'secondes',
      days_other: 'jours',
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
      attempts_one: 'tentative',
      attempts_many: 'tentatives',
      attempts_other: 'tentatives',
    },
  },
  channels: {
    guideTitle: 'Comment ajouter ou modifier un canal',
    promptTitle: 'Prompt pour un agent de développement',
    copied: 'Prompt copié',
    manualCopy:
      'Échec de la copie. Sélectionnez le texte et copiez-le manuellement.',
    agentPrompt:
      'Configure le canal de notification « {{type}} » dans cette application NocoBase. Vérifie d’abord que le plugin qui le fournit est enregistré, puis définis {{fields}} via la configuration de l’application. Associe explicitement les secrets à partir de l’environnement de déploiement et garde les identifiants hors du dépôt. Ensuite, liste les fichiers modifiés et les variables d’environnement nécessaires au déploiement, et explique comment redémarrer, comment tester et qui reçoit le message de test.',
    retryPrompt:
      'Examine notification.retry dans config.yml. Règle maxAttempts (première tentative comprise) et intervalMs sur les valeurs demandées. Explique le nombre de nouvelles tentatives qui en résulte et comment appliquer la configuration.',
    failureSummary_one:
      '{{count}} envoi a échoué au cours des dernières 24 heures.',
    failureSummary_many:
      '{{count}} envois ont échoué au cours des dernières 24 heures.',
    failureSummary_other:
      '{{count}} envois ont échoué au cours des dernières 24 heures.',
    guideTypes: {
      email: 'E-mail',
      'feishu-webhook': 'Bot de groupe Feishu',
      'dingtalk-webhook': 'Bot de groupe DingTalk',
      'wecom-webhook': 'Bot de groupe WeCom',
      'web-push': 'Push navigateur',
      sms: 'SMS',
      retry: 'Nouvelles tentatives',
    },
    title: 'Canaux',
    failing:
      'Envois en échec sur {{channel}} au cours des dernières 24 heures : {{count}}.',
    showFailures: 'Voir les échecs',
    empty:
      'Aucun canal n’est configuré. Ajoutez-en un sous notification.channels dans config.yml.',
    columns: {
      name: 'Nom',
      type: 'Type',
      contributor: 'Fourni par',
      last24h: 'Envois des dernières 24 heures',
      status: 'Statut',
      actions: 'Actions',
    },
    failedCount: 'Échecs : {{count}}',
    acceptedCount: 'Acceptés : {{count}}',
    test: 'Tester',
    howTo: 'Guide de configuration des canaux',
    howToHint:
      'Ajoutez un canal sous notification.channels dans config.yml et redémarrez l’application. Seuls les types de canal des plugins installés sont listés ; gardez les secrets dans des variables d’environnement.',
    testTitle: 'Tester {{channel}}',
    testToYou:
      'Envoie une notification de test à vous seul, sur votre compte ou vos appareils. Elle apparaît dans le journal d’envoi.',
    testToGroup:
      'Envoie un message de test au groupe ou à l’adresse configurés pour ce canal. Il apparaît dans le journal d’envoi.',
    testSend: 'Envoyer le test',
    testSent:
      'Test accepté, enregistrement {{id}}. Les compteurs des dernières 24 heures sont à jour.',
    testFailed: 'Impossible d’envoyer le test.',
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
    pendingCount: 'En attente ou nouvelle tentative : {{count}}',
    showDelivery: 'Voir les détails de l’envoi',
    testPending:
      'Le test est encore en cours d’envoi. Le résultat figurera dans les détails de l’envoi.',
    testRetrying:
      'La première tentative a échoué. Un nouvel envoi aura lieu automatiquement.',
    showDeliveries: 'Voir le journal d’envoi',
    testDisabled: 'Le canal est désactivé.',
    testSending: 'Envoi…',
    testToEmail:
      'Envoie un e-mail de test uniquement à l’adresse de votre compte. Il apparaît dans le journal d’envoi.',
    testToInbox:
      'Envoie un message de test dans votre propre boîte de réception. Il apparaît dans le journal d’envoi.',
    testToPhone:
      'Envoie un SMS de test uniquement à votre numéro vérifié. Il apparaît dans le journal d’envoi.',
    testUnsupported: 'Ce type de canal ne peut pas envoyer de test.',
    yamlCopied: 'Exemple de configuration copié',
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
    noMatches: 'Aucun canal ne correspond à ces filtres',
    actionsFor: 'Actions pour {{name}}',
    edit: 'Modifier',
    view: 'Voir',
    delete: 'Supprimer',
    deleted: '{{name}} supprimé',
    deleteFailed: 'Le canal n’a pas pu être supprimé.',
    deleteTitle: 'Supprimer {{name}} ?',
    restore: 'Rétablir les valeurs de config.yml',
    restoreTitle: 'Rétablir {{name}} avec les valeurs de config.yml ?',
    restoreDescription:
      'Ce qui a été enregistré sur cette page est supprimé et les valeurs de config.yml s’appliquent aussitôt.',
    restored: '{{name}} rétabli avec les valeurs de config.yml',
    restoreFailed: 'Les valeurs n’ont pas pu être rétablies.',
    deleteBlocked:
      '« {{entry}} » est encore utilisé par : {{users}}. Associez-les à un autre service d’envoi avant de supprimer ce canal.',
    deleteDescription:
      'Plus aucune notification n’est envoyée par ce canal, dès maintenant. Son journal d’envoi est conservé.',
    form: {
      usedBy: 'Également utilisé par : {{users}}',
      addTitle: 'Ajouter un canal',
      editTitle: 'Modifier le canal',
      viewTitle: 'Détails du canal',
      saved: '{{name}} enregistré',
      saveFailed: 'Le canal n’a pas pu être enregistré.',
      readonly: {
        builtin:
          'La boîte de réception intégrée ne nécessite aucune configuration.',
        config: 'Ce canal est défini dans config.yml : il se modifie là.',
        code: 'Ce canal est défini par le code de l’application.',
        permission: 'Vous pouvez consulter ce canal, mais pas le modifier.',
        storeDisabled:
          'L’enregistrement des paramètres ici est désactivé pour cette application. Modifiez ce canal dans config.yml puis redémarrez.',
        locked:
          'Le déploiement verrouille ce canal : il ne peut pas être modifié ici.',
      },
    },
  },
  kinds: {
    policies: {
      sender: 'Au choix de l’expéditeur',
      required: 'Toujours',
      on: 'Activé par défaut',
      off: 'Désactivé par défaut',
    },
    adjustable: 'Modifiable par chacun : {{channels}}',
    notAdjustable: 'Non modifiable par les utilisateurs',
    sentDirectly: 'Envoi direct aux canaux configurés',
    sentLast7Days: 'Envois sur 7 jours : {{count}}',
    policyTitle: 'Règle des canaux',
    personCanChange: 'modifiable par chacun',
    adjustableShort: 'Modifiable par chacun',
    notAdjustableShort: 'Non modifiable',
    senderSelects:
      'L’expéditeur choisit les canaux et envoie directement aux canaux configurés',
  },
  channelTypes: {
    'in-app': 'Messages dans l’application',
    email: 'E-mail',
    'web-push': 'Push navigateur',
    sms: 'SMS',
    im: 'Discussion de groupe',
  },
  deliveries: {
    filters: 'Filtrer les envois',
    outcome: 'Résultat',
    all: 'Tous',
    outcomes: {
      failed: 'Échec',
      retrying: 'Nouvelle tentative',
      unknown: 'Résultat inconnu',
      pending: 'En attente',
      accepted: 'Accepté',
      skipped: 'Ignoré',
    },
    skipped: {
      search: 'ID de notification, nom ou ID de la source (exact)',
      reasonsColumn: 'Motifs d’exclusion',
      back: 'Retour aux détails de l’envoi',
      deliveriesColumn: 'Envois',
      view: 'Voir les destinataires ignorés',
      title: 'Destinataires ignorés',
      hint: 'Personnes à qui cette notification n’a pas été envoyée, et pourquoi.',
      empty: 'Personne n’a été ignoré pour cette notification.',
      limited: 'Affichage des {{shown}} premiers sur {{total}}.',
      emptyTitle: 'Aucune notification ignorée',
      noResults: 'Aucune notification ignorée ne correspond à ces filtres',
      nobody:
        'Personne n’a reçu cette notification : tous les destinataires ont été ignorés.',
      reasons: {
        preference: 'Désactivé par le destinataire',
        no_channel: 'Aucun canal disponible',
        no_recipient: 'Aucune adresse sur ce canal',
      },
      reasonHints: {
        preference:
          'La personne a désactivé ce canal dans ses paramètres de notification.',
        no_channel:
          'Aucun canal de ce type n’est configuré et activé. Ajoutez-en ou activez-en un dans l’onglet Canaux.',
        no_recipient:
          'Le compte de la personne n’a ni adresse ni appareil utilisable par ce canal.',
      },
    },
    channel: 'Canal',
    kind: 'Modèle de notification',
    time: 'Date',
    ranges: {
      '24h': 'Dernières 24 heures',
      '7d': '7 derniers jours',
      '30d': '30 derniers jours',
      all: 'Toute la période',
    },
    search: 'Destinataire, ID de notification, nom ou ID de source (exact)',
    columns: {
      time: 'Date',
      notification: 'Notification',
      channel: 'Canal',
      recipient: 'Destinataire',
      result: 'Résultat',
      attempts: 'Tentatives',
    },
    directSend: 'Envoi direct',
    empty: 'Aucun envoi ne correspond à ces filtres',
    details: 'Détails de l’envoi',
    source: 'Source',
    idempotencyKey: 'Clé d’idempotence',
    nextRun: 'Prochaine tentative',
    lastError: 'Dernière erreur',
    howToFix: 'Comment corriger',
    unknownHint:
      'Le fournisseur n’a pas confirmé le résultat. Le message a peut-être été remis ; une nouvelle tentative pourrait l’envoyer deux fois.',
    attempts: 'Tentatives',
    attempt: 'Tentative {{sequence}}',
    noAttempts: 'Aucune tentative pour l’instant',
    audits: 'Historique des relances',
    retry: 'Relancer',
    retryHint: 'Seuls les envois en échec peuvent être relancés.',
    retryTitle: 'Relancer l’envoi',
    retryDescription:
      'Relance cet envoi sur {{channel}}. Le motif est conservé dans l’historique des relances.',
    reason: 'Motif',
    retryFailed: 'Impossible de relancer l’envoi.',
    allChannels: 'Tous les canaux',
    allKinds: 'Tous les modèles de notification',
    clearFilters: 'Effacer les filtres',
    clearSearch: 'Effacer la recherche',
    copied: 'Copié',
    copy: 'Copier {{value}}',
    deliveryId: 'ID d’envoi',
    notificationId: 'ID de notification',
    emptyHint:
      'Les envois apparaissent ici une fois les notifications envoyées.',
    emptyTitle: 'Aucun envoi pour l’instant',
    noResults: 'Aucun envoi ne correspond à ces filtres',
    reasonPlaceholder: 'Par exemple : mot de passe SMTP mis à jour',
    recipientLabel: 'à',
    retried: 'L’envoi a été soumis à nouveau',
    total: '{{count}} au total',
    errors: {
      authentication: 'Échec de l’authentification',
      channel: 'Canal indisponible',
      configuration: 'Configuration du canal non valide',
      content: 'Contenu du message refusé',
      interrupted: 'Traitement interrompu, résultat du fournisseur inconnu',
      network: 'Erreur réseau',
      provider: 'Fournisseur indisponible',
      providerTimeout: 'Délai dépassé, résultat du fournisseur inconnu',
      rateLimit: 'Limite de fréquence du fournisseur atteinte',
      recipient: 'Destinataire refusé',
      storage: 'Erreur de stockage',
      timeout: 'Délai de la requête dépassé',
      unknown: 'Échec de l’envoi',
    },
    emptyInRange: 'Aucun envoi sur cette période',
    emptyInRangeHint:
      'Choisissez une période plus longue pour voir les envois antérieurs.',
  },
  preferences: {
    title: 'Notifications',
    description:
      'Choisissez où recevoir chaque type de notification. Les modifications sont enregistrées automatiquement.',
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
    required: 'Toujours envoyé',
    requiredHint:
      'Les canaux marqués « Toujours envoyé » sont fixés par la règle de la notification et ne peuvent pas être désactivés.',
    notSent: 'Non envoyé sur ce canal',
    empty: 'Aucune notification à régler pour l’instant',
    emptyHint:
      'Les notifications dont les plugins installés vous laissent choisir les canaux apparaissent ici. Celles dont l’expéditeur choisit le canal, comme les invitations, ne sont pas listées.',
    saveFailed: 'Impossible d’enregistrer votre choix.',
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
    selectedCount: 'Lignes sélectionnées : {{selected}} sur {{total}}',
  },
};

export default frFR;
