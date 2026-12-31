import auditLabels from '../../locales/fr-FR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  reminderTemplates: {
    expiry: 'Clé API bientôt expirée',
    idle: 'Clé API inactive',
    expiring: 'Une clé va bientôt expirer.',
    disabling: 'Une clé inactive sera bientôt désactivée.',
    owner: 'Le propriétaire de la clé.',
    rule: 'Le propriétaire reçoit toujours un rappel dans l’application.',
    language: 'Utilise la langue préférée du propriétaire.',
    name: 'Nom de la clé',
    date: 'Date d’expiration',
    disable: 'Date de désactivation',
  },
  navigation: {
    personal: 'Clés API personnelles',
    system: 'Clés API',
  },
  permissions: {
    apiKeys: 'Clés API',
    personalApiKeys: 'Clés API personnelles',
    read: 'Voir les clés',
    readDescription:
      'Voir les clés système, les clés des membres et les règles des clés',
    manage: 'Gérer les clés',
    manageDescription:
      'Gérer les clés système, révoquer les clés des membres et modifier les règles',
    create: 'Créer des clés personnelles',
    createDescription:
      'Autoriser les membres à créer leurs propres clés API personnelles',
  },
  templates: {
    readOnly: 'Lecture seule',
  },
  common: {
    sameAsMe: 'Comme moi',
    custom: 'Personnalisé',
    never: 'N’expire jamais',
    neverUsed: 'Jamais utilisée',
    expired: 'Expirée',
    disabled: 'Désactivée',
    daysLeft_one: '{{count}} jour restant',
    daysLeft_many: '{{count}} jours restants',
    daysLeft_other: '{{count}} jours restants',
    expiresSoon_one: 'Expire dans {{count}} jour',
    expiresSoon_many: 'Expire dans {{count}} jours',
    expiresSoon_other: 'Expire dans {{count}} jours',
    createdOn: 'Créée le {{date}}',
    permissionsCount_one: '{{count}} autorisation',
    permissionsCount_many: '{{count}} autorisations',
    permissionsCount_other: '{{count}} autorisations',
    objectsCount_one: 'sur {{count}} objet',
    objectsCount_many: 'sur {{count}} objets',
    objectsCount_other: 'sur {{count}} objets',
    recordsLimited_one: '{{count}} enregistrement sélectionné',
    recordsLimited_many: '{{count}} enregistrements sélectionnés',
    recordsLimited_other: '{{count}} enregistrements sélectionnés',
    cancel: 'Annuler',
    done: 'Terminé',
    copy: 'Copier',
    copied: 'Copié',
    copyFailed:
      'Copie impossible. Sélectionnez le texte et copiez-le vous-même.',
    loadFailed: 'Chargement impossible. Réessayez.',
    retry: 'Réessayer',
    notFound: 'Cette clé n’existe pas ou ne vous appartient pas.',
    signedOut: 'Session expirée',
    signedOutHint: 'Reconnectez-vous pour voir ces clés.',
    forbidden: 'Accès refusé',
    forbiddenHint:
      'Vous n’avez pas l’autorisation de voir ces clés. Contactez un administrateur.',
  },
  personal: {
    title: 'Clés API personnelles',
    description:
      'Une clé personnelle agit en votre nom, sans jamais avoir plus d’autorisations que vous. Elle cesse de fonctionner si vous quittez l’équipe ou si votre compte est désactivé. Pour une intégration durable, utilisez une clé système.',
    myKeys: 'Clés personnelles',
    count_one: '{{count}} clé',
    count_many: '{{count}} clés',
    count_other: '{{count}} clés',
    newKey: 'Nouvelle clé personnelle',
    empty: 'Vous n’avez pas encore de clé API',
    emptyCannotCreate: 'Votre rôle ne vous permet pas d’en créer.',
    cannotCreate:
      'Votre rôle ne vous permet pas de créer des clés. Vous pouvez toujours consulter et révoquer celles que vous avez.',
    columns: {
      name: 'Nom',
      scope: 'Autorisations',
      expiry: 'Validité',
      lastUsed: 'Dernière utilisation',
    },
    rotate: 'Renouveler',
    revoke: 'Révoquer',
    open: 'Ouvrir',
    reminderSameAsMe:
      '“{{name}}” — Toute personne détenant cette clé peut appeler l’API avec toutes vos autorisations actuelles et futures, mais ne peut pas s’en servir pour se connecter ou gérer votre compte. Révoquez-la si vous n’en avez plus besoin.',
    reminderIdle:
      '« {{name}} » n’a pas été utilisée depuis {{days}} jours. Révoquez-la si elle n’est plus nécessaire.',
    revokeTitle: 'Révoquer « {{name}} » ?',
    revokeDescription:
      'Tout ce qui utilise cette clé cesse immédiatement de fonctionner. Cette action est irréversible.',
    revoked: 'Clé révoquée',
    revokeFailed: 'Impossible de révoquer la clé.',
    rotateTitle: 'Renouveler « {{name}} » ?',
    rotateDescription:
      'L’ancienne valeur cesse immédiatement de fonctionner. Le nom et les autorisations sont conservés. La durée de validité repart de zéro et peut être réduite par la limite actuelle.',
    rotateFailed: 'Impossible de renouveler la clé.',
    rotated: 'Nouvelle valeur de « {{name}} »',
    emptyHint:
      'Créez-en une pour appeler l’API en votre nom depuis un script ou un outil.',
  },
  system: {
    title: 'Clés API',
    refresh: 'Actualiser',
    description:
      'Gérez les clés système, contrôlez les clés des membres et définissez les règles des clés. Pour vos propres appels, utilisez « Clés API personnelles ».',
    descriptionWithLink:
      'Gérez les clés système, contrôlez les clés des membres et définissez les règles des clés. Pour vos propres appels : {{link}}.',
    tabs: {
      system: 'Clés système',
    },
    personalKeys: 'Clés API personnelles',
    more: 'Plus d’actions',
    memberReview: 'Contrôler les clés des membres',
    keyRules: 'Règles des clés',
    newKey: 'Nouvelle clé système',
    search: 'Rechercher une clé',
    clearSearch: 'Effacer la recherche',
    empty: 'Aucune clé système pour l’instant',
    columns: {
      status: 'Statut',
    },
    ownedBy: 'Responsable : {{name}}',
    noOwner: 'Aucun responsable',
    managedTag: 'Gérée · {{title}}',
    statusEnabled: 'Activée',
    enable: 'Activer',
    disable: 'Désactiver',
    enabled: 'Clé activée',
    disabled: 'Clé désactivée',
    delete: 'Supprimer',
    deleted: 'Clé supprimée',
    failed: 'Impossible d’enregistrer la modification.',
    disableTitle: 'Désactiver « {{name}} » ?',
    disableDescription:
      'Les appels avec cette clé échouent immédiatement, jusqu’à sa réactivation. Ses autorisations et son historique sont conservés.',
    disableManaged:
      'Les appels avec cette clé échouent immédiatement et {{title}} est informé de la désactivation.',
    deleteTitle: 'Supprimer « {{name}} » ?',
    deleteDescription:
      'La clé, son compte de service et ses autorisations sont supprimés. Tout ce qui l’utilise cesse de fonctionner. Cette action est irréversible.',
    deleteManaged:
      'La clé, son compte de service et ses autorisations sont supprimés, et {{title}} en est informé. Cette action est irréversible.',
    create: {
      title: 'Nouvelle clé système',
      breadcrumb: 'Nouvelle clé système',
      namePlaceholder: 'Par exemple : synchronisation ERP',
      descriptionPlaceholder: 'Facultatif : qui l’utilise et pourquoi',
      owner: 'Responsable',
      ownerHint:
        'Reçoit le rappel avant expiration et les avis concernant la clé. La clé n’agit pas en son nom et continue de fonctionner si cette personne part.',
      expiryHint:
        'Renouvelez la clé avant son expiration : son compte de service et ses autorisations sont conservés.',
      dataRules:
        'La clé accède à tous les enregistrements ou à ceux sélectionnés : une clé système n’est pas un membre, donc « les miens » et les autres périmètres liés à une personne ne s’appliquent pas. Les règles de restriction s’appliquent toujours.',
    },
    created: {
      title: 'Clé système créée',
      identity: 'Son propre compte de service',
    },
    detail: {
      breadcrumb: 'Clé système',
      edit: 'Modifier',
      check: 'Vérification des autorisations',
      permissions: 'Autorisations',
      activity: 'Historique des modifications',
      save: 'Enregistrer',
      saved: 'Autorisations enregistrées',
      discard: 'Abandonner les modifications',
      saveHint:
        'Les modifications prennent effet dès l’enregistrement. L’historique des modifications montre les autorisations avant et après.',
      managed:
        'Gérée par {{title}} : c’est là que se gèrent ses autorisations et son renouvellement. Ici, vous pouvez la consulter, la désactiver ou la supprimer.',
      rotateDescription:
        'La clé reçoit une nouvelle valeur et l’ancienne cesse immédiatement de fonctionner. Son compte de service, son nom, ses autorisations et son historique sont conservés.',
    },
    activity: {
      create: 'Création',
      update: 'Modification',
      permissions: 'Modification des autorisations',
      rotate: 'Renouvellement',
      disable: 'Désactivation',
      enable: 'Activation',
      delete: 'Suppression',
      adopt: 'Importation',
      system: 'Système',
      before: 'Avant',
      after: 'Après',
      nothing: 'Rien',
      showAll: 'Afficher toutes les modifications',
      collapse: 'Réduire',
      more: '+{{count}} de plus',
      summary: '{{before}} avant · {{after}} après',
      addedCount: 'Ajouts : {{count}}',
      removedCount: 'Retraits : {{count}}',
      changedCount: 'Modifications : {{count}}',
      expiryDays_one: 'Expire dans {{count}} jour',
      expiryDays_many: 'Expire dans {{count}} jours',
      expiryDays_other: 'Expire dans {{count}} jours',
      expiryNever: 'N’expire jamais',
      initialPermissions: 'Autorisations initiales',
      nameChanged: 'Nom : {{before}} → {{after}}',
      descriptionChanged: 'Description : {{before}} → {{after}}',
      ownerAssigned: 'Responsable désigné',
      ownerRemoved: 'Responsable retiré',
      ownerReassigned: 'Responsable modifié',
      rotatedPrefix: 'Nouveau préfixe de la clé :',
      disabledIdle:
        'Désactivée automatiquement après {{days}} jours sans utilisation',
    },
    emptyHint:
      'Créez-en une pour qu’une intégration appelle l’API sans le compte d’une personne.',
  },
  members: {
    hint: 'Consultez le résumé des autorisations et la dernière utilisation des clés personnelles de tous les membres. Les utilisateurs ayant l’autorisation de gestion peuvent révoquer des clés. Les valeurs des clés sont masquées et leurs autorisations ne sont pas modifiables.',
    inheritsMember: 'Mêmes autorisations que le membre',
    search: 'Rechercher une clé ou un membre',
    filter: 'Afficher',
    filters: {
      all: 'Toutes',
      sameAsMember: 'Mêmes autorisations que le membre',
      idle: 'Inutilisées depuis {{count}} jours',
    },
    reset: 'Réinitialiser',
    columns: {
      member: 'Membre',
    },
    empty: 'Aucune clé de membre pour l’instant',
    previous: 'Précédent',
    next: 'Suivant',
    revokeTitle: 'Révoquer « {{name}} » de {{member}} ?',
    revokeDescription:
      'Tout ce qui utilise cette clé cesse immédiatement de fonctionner, et {{member}} ne pourra pas la rétablir. Cette action est irréversible.',
    revoked: 'Clé révoquée',
    emptyHint:
      'Les clés personnelles créées par les membres apparaissent ici pour contrôle.',
  },
  rules: {
    newKeysOnly:
      'Les règles ne s’appliquent qu’aux clés créées ou renouvelées à partir de maintenant ; les clés existantes conservent leur date d’expiration.',
    whoMay: 'Aller à « Rôles et autorisations »',
    sameAsMe: {
      title: 'Autorisations des clés personnelles',
      description:
        'Si l’option est activée, les membres peuvent créer des clés personnelles « Comme moi ». Toute personne détenant une telle clé peut appeler l’API avec toutes les autorisations du titulaire, mais ne peut pas s’en servir pour se connecter ou gérer le compte. Si elle est désactivée, il faut choisir les autorisations de chaque nouvelle clé personnelle.',
      allow:
        'Autoriser les membres à créer des clés avec toutes leurs autorisations',
    },
    maxDays: {
      title: 'Durée maximale des clés personnelles',
      description:
        'Les clés personnelles aux autorisations choisies ne peuvent pas durer plus longtemps.',
    },
    defaultDays: {
      title: 'Durée par défaut des nouvelles clés personnelles',
      description: 'Durée proposée au départ lorsqu’un membre crée une clé.',
    },
    idle: {
      title: 'Désactiver les clés inutilisées depuis',
      description:
        'S’applique aux clés personnelles et système créées ou renouvelées à partir de maintenant ; les clés antérieures gardent leur règle. Le titulaire ou le responsable est prévenu une semaine avant.',
      off: 'Désactivé',
    },
    noLimit: 'Sans limite',
    readOnly:
      'Seules les personnes qui gèrent les clés système peuvent modifier les règles.',
    saved: 'Règles enregistrées',
    restored: 'Règle rétablie',
    failed: 'Impossible d’enregistrer les règles.',
    allowed: 'autorisé',
    notAllowed: 'non autorisé',
    sourceLabel: 'Source :',
    source: {
      default: 'Par défaut',
      config: 'config.yml',
      environment: 'Variable d’environnement',
      store: 'Enregistré ici',
      code: 'Code de l’application',
    },
    reason: {
      environment: 'Modifiez {{name}} pour changer cette règle.',
      locked: 'Verrouillée par le déploiement (config.locked).',
      notWritable: 'Définie par le déploiement ; modifiez-la dans config.yml.',
    },
    restoreConfig: 'Rétablir la valeur de config.yml ({{value}})',
    restoreDefault: 'Rétablir la valeur par défaut ({{value}})',
    storeDisabled:
      'Cette application n’enregistre pas de paramètres pendant son exécution (config.store.type: none). Modifiez les règles dans config.yml ou les variables d’environnement API_KEYS_*, puis redémarrez.',
    shadowed:
      'Enregistré, mais une variable d’environnement impose toujours sa valeur : {{names}}.',
    errors: {
      conflict:
        'Quelqu’un d’autre a modifié les paramètres avant vous. Les règles les plus récentes sont chargées ; vérifiez-les et enregistrez à nouveau.',
      conflictPending:
        'Quelqu’un d’autre a modifié les paramètres avant vous et ce serveur n’a pas encore chargé sa modification. Vos changements sont conservés ; enregistrez à nouveau dans un instant.',
      readOnly:
        'Cette application ne peut pas enregistrer les règles pendant son exécution.',
      locked: 'Le déploiement verrouille une règle que vous avez modifiée.',
      invalid:
        'Une règle est hors limites. Vérifiez les valeurs et enregistrez à nouveau.',
      forbidden: 'Vous ne pouvez pas modifier les règles.',
      failed: 'Impossible d’enregistrer les règles.',
    },
    leave: {
      title: 'Abandonner les modifications non enregistrées ?',
      description:
        'Vos modifications des règles des clés n’ont pas été enregistrées.',
      keep: 'Continuer la modification',
      discard: 'Abandonner les modifications',
    },
  },
  check: {
    systemKey: 'Clé système',
    personalKey: 'Clé personnelle',
    systemIdentity: 'Clé système',
    search: 'Rechercher',
    change: 'Changer',
    none: 'Aucun résultat',
    loadMore: 'Charger plus ({{shown}} sur {{total}})',
    loading: 'Chargement…',
  },
  create: {
    title: 'Nouvelle clé personnelle',
    breadcrumb: 'Nouvelle clé personnelle',
    name: 'Nom',
    namePlaceholder: 'Par exemple : synchronisation des rapports',
    description: 'Description',
    descriptionPlaceholder:
      'Facultatif : la machine ou le pipeline qui l’utilise',
    scope: 'Autorisations',
    custom: 'Personnalisé (recommandé)',
    customHint:
      'Choisissez parmi vos autorisations actuelles ; elles ne pourront plus être modifiées après la création. Sélectionnez vous-même les actions sensibles et à haut risque.',
    sameAsMe: 'Comme moi',
    highRisk: 'Haut risque',
    sameAsMeHint:
      'Via l’API, la clé peut faire tout ce que vos rôles autorisent, et ses autorisations évoluent avec eux.',
    sameAsMeKeeps:
      'Inclut toutes les actions de l’API que vos rôles autorisent, y compris les actions sensibles et à haut risque. Toutes vos règles de données s’appliquent.',
    sameAsMeNever:
      'N’inclut ni l’accès aux pages ni l’approbation des codes d’appareil dans le navigateur.',
    sameAsMeOff:
      'Option désactivée par votre administrateur : les autorisations des clés personnelles doivent être choisies explicitement. Contactez-le si vous avez besoin de cette option.',
    sameAsMeOffManager:
      'Option désactivée : les autorisations des clés personnelles doivent être choisies explicitement. Pour l’activer, allez dans « Paramètres système → Clés API → Règles des clés » et activez « Autoriser les membres à créer des clés avec toutes leurs autorisations ».',
    goToKeyRules: 'Aller aux règles des clés',
    sameAsMeWarning:
      'Toute personne détenant cette clé peut appeler l’API avec toutes vos autorisations actuelles et futures, mais ne peut pas s’en servir pour se connecter ou gérer votre compte. Utilisez-la uniquement dans des scripts de confiance sur votre appareil.',
    expiry: 'Durée de validité',
    days_one: '{{count}} jour',
    days_many: '{{count}} jours',
    days_other: '{{count}} jours',
    never: 'Illimitée',
    neverDiscouraged: 'Une clé sans expiration est déconseillée.',
    maxDays_one: 'Votre administrateur autorise {{count}} jour au maximum.',
    maxDays_many: 'Votre administrateur autorise {{count}} jours au maximum.',
    maxDays_other: 'Votre administrateur autorise {{count}} jours au maximum.',
    template: 'Partir d’un modèle…',
    quick: 'Réglages rapides',
    everything: 'Tout ce que je peux faire',
    readOnly: 'Lecture seule',
    clear: 'Effacer',
    dataRules:
      'Les enregistrements finalement visibles par la clé dépendent aussi des règles de données (accès par défaut, règles de partage et de restriction), exactement comme pour vous.',
    records: 'Enregistrements :',
    allRecords: 'Tous',
    selectedRecords_one: '{{count}} sélectionné',
    selectedRecords_many: '{{count}} sélectionnés',
    selectedRecords_other: '{{count}} sélectionnés',
    noneSelected: 'Aucune sélection',
    pickRecords: 'Limiter à certains enregistrements',
    moreRecords: 'Afficher plus',
    searchRecords: 'Rechercher',
    noRecords: 'Aucun enregistrement à choisir',
    useAll: 'Tous les enregistrements',
    nothingSelected: 'Choisissez au moins une autorisation.',
    pickRequired: 'Choisissez les enregistrements pour {{name}}.',
    submit: 'Créer une clé',
    submitting: 'Création…',
    failed: 'Impossible de créer la clé.',
    errors: {
      API_KEY_CREATION_FORBIDDEN:
        'Votre rôle ne vous permet pas de créer des clés.',
      SAME_AS_ME_DISABLED:
        'Les clés ayant les mêmes autorisations que vous sont désactivées. Choisissez ce que la clé peut faire.',
      KEY_SCOPE_EXCEEDS_YOURS:
        'La clé aurait plus d’autorisations que vous actuellement. Rechargez la page et refaites votre choix.',
      KEY_ACTION_HUMAN_ONLY: 'L’une de ces actions est réservée aux personnes.',
      EXPIRY_REQUIRED: 'Choisissez quand la clé expire.',
      INVALID_EXPIRY:
        'Choisissez une durée autorisée par votre administrateur.',
      NAME_REQUIRED: 'Saisissez un nom.',
      INVALID_NAME: 'Donnez à la clé un nom de 100 caractères au maximum.',
      EMPTY_SCOPE: 'Choisissez au moins une autorisation.',
      SYSTEM_KEY_SCOPE:
        'Une clé système ne représente aucun membre : donnez-lui tous les enregistrements ou une sélection, pas un périmètre lié à une personne.',
      INVALID_OWNER: 'Choisissez un membre actif comme responsable.',
      SYSTEM_KEY_MANAGED:
        'Cette clé est gérée ailleurs : modifiez-y ses autorisations et renouvelez-la là-bas.',
    },
  },
  created: {
    title: 'Clé créée',
    onceOnly:
      'La clé n’est affichée que cette fois-ci. Copiez-la maintenant : une fois la page quittée, elle ne peut plus être consultée, seulement renouvelée.',
    secret: 'Clé',
    name: 'Nom',
    identity: 'Agit en tant que',
    you: 'Vous ({{name}})',
    expires: 'Expiration',
    example: 'Essayer',
    done: 'Je l’ai enregistrée',
  },
  detail: {
    breadcrumb: 'Clé',
    key: 'Clé',
    expires: 'Expiration',
    lastUsed: 'Dernière utilisation',
    description: 'Description',
    what: 'Autorisations',
    sameAsMe:
      'Cette clé peut effectuer toutes les actions de l’API que vos rôles autorisent, y compris les actions sensibles et à haut risque, ainsi que celles que vous recevrez plus tard, avec les mêmes règles de données que vous. Elle n’inclut ni l’accès aux pages ni l’approbation des codes d’appareil dans le navigateur.',
    lapsed_one:
      '{{count}} autorisation n’est plus valable : vous ne l’avez plus, la clé l’a donc perdue aussi. Elle reviendra si vous l’obtenez de nouveau.',
    lapsed_many:
      '{{count}} autorisations ne sont plus valables : vous ne les avez plus, la clé les a donc perdues aussi. Elles reviendront si vous les obtenez de nouveau.',
    lapsed_other:
      '{{count}} autorisations ne sont plus valables : vous ne les avez plus, la clé les a donc perdues aussi. Elles reviendront si vous les obtenez de nouveau.',
    fixed:
      'Les autorisations d’une clé personnelle ne peuvent pas être modifiées. Pour en accorder davantage, créez une nouvelle clé et révoquez celle-ci.',
    records: 'Enregistrements : {{records}}',
  },
};

export default frFR;
