import type { ConfigClientResource } from './en-US.js';

const frFR: ConfigClientResource = {
  access: {
    section: 'Système',
    settings: { application: "Configuration de l'application" },
    actions: { read: 'Consulter', update: 'Modifier' },
  },
  common: { close: 'Fermer', loading: 'Chargement' },
  nav: {
    title: "Configuration de l'application",
    description:
      "Paramètres d'exécution, origine de chaque valeur et synchronisation des instances",
  },
  page: {
    title: "Configuration de l'application",
    precedence:
      "Les valeurs se combinent dans cet ordre : variables d'environnement > modifications en ligne (store) > fichier de configuration (config.yml) > valeurs par défaut intégrées. Les secrets ne sont jamais affichés.",
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed:
      'Impossible d’actualiser. La configuration affichée a été chargée auparavant.',
    refresh: 'Actualiser',
    loadFailed: "La configuration n'a pas pu être chargée.",
    retry: 'Réessayer',
    tabs: { items: 'Paramètres', nodes: 'Synchronisation des instances' },
    single: 'unique',
    pending: {
      title_one:
        '{{count}} paramètre est enregistré et prend effet après un redémarrage',
      title_other:
        '{{count}} paramètres sont enregistrés et prennent effet après un redémarrage',
      title_many:
        '{{count}} paramètres sont enregistrés et prennent effet après un redémarrage',
      all: ' (y compris des paramètres nécessitant le redémarrage de toutes les instances)',
      paths: 'En attente : {{paths}}',
      showOnly: 'Afficher uniquement ceux-ci',
      restart: 'Redémarrer pour appliquer',
    },
    noStore: {
      title:
        "Lecture seule : le stockage de configuration d'exécution est désactivé",
      description:
        'Pour modifier les paramètres ici et garder les instances synchronisées, définissez config.store.type: database dans config.yml, ou APP_CONFIG_STORE=database.',
    },
    readOnly: {
      title: 'Vous pouvez consulter la configuration, mais pas la modifier',
      description:
        "La modification des paramètres et le redémarrage des instances nécessitent l'autorisation « Configuration de l'application · Modifier ».",
    },
    storeErrors:
      "Certaines valeurs stockées n'ont pas pu être utilisées : {{paths}}",
  },
  groups: {
    all: 'Tous les paramètres',
    general: 'Général et apparence',
    apiLogging: 'API et journalisation',
    authMessages: 'Comptes et messages',
    cluster: 'Cluster et concurrence',
    other: 'Autres',
    bootstrap: 'Infrastructure de démarrage',
    descriptions: {
      general:
        'Adresse publique, langue par défaut, image de marque et navigation',
      apiLogging:
        "Limites de requêtes, délais d'expiration et niveaux de journalisation",
      authMessages:
        'Méthodes de connexion, sessions, expéditeurs et canaux de notification',
      cluster:
        'Backends de tâches, verrous et synchronisation de la configuration entre instances',
      other: "Paramètres d'autres plugins, affichés par leur chemin",
      bootstrap:
        "Chargés au démarrage ; modifiez-les dans config.yml ou via les variables d'environnement",
      bootstrapCollapsed:
        'Base de données, clés, ports et autres paramètres chargés au démarrage ; cliquez pour afficher',
    },
    count_one: '{{count}} élément',
    count_other: '{{count}} éléments',
    count_many: '{{count}} éléments',
    bootstrapReadOnly: 'Lecture seule',
  },
  filters: {
    search:
      "Rechercher par nom, chemin, description ou variable d'environnement…",
    clear: 'Effacer',
    all: 'Tous',
    editable: 'Modifiables',
    customized: 'Personnalisés',
    pendingRestart: 'En attente de redémarrage',
    lockedByEnv: 'Environnement',
    empty: 'Aucun paramètre ne correspond à ces filtres.',
    reset: 'Réinitialiser les filtres',
  },
  item: {
    source: {
      store: 'Modifié en ligne',
      deployment: '{{name}}',
      defaults: 'Par défaut',
      runtime: 'Exécution',
      env: 'Environnement',
    },
    pendingRestart: 'En attente de redémarrage',
    needsRestart: 'Redémarrage requis',
    needsRestartAll: 'Redémarrage de toutes les instances requis',
    encrypted: 'Chiffré',
    unsaved: 'Non enregistré',
    on: 'Activé',
    off: 'Désactivé',
    empty: '(vide)',
    secretPlaceholder:
      'Stocké chiffré · laissez vide pour conserver, saisissez pour remplacer',
    arrayPlaceholder: 'Tableau JSON, par exemple ["a", "b"]',
    invalidArray: 'Saisissez un tableau JSON.',
    undo: 'Annuler',
    reset: 'Rétablir la valeur par défaut',
    clearSecret: 'Effacer',
    willReset: 'Sera rétabli à {{value}}',
    builtIn: 'valeur par défaut intégrée',
    running: 'En cours',
    afterRestart: 'après redémarrage',
    shadowed: 'La valeur stockée {{value}} est remplacée par {{variable}}',
    defaultValue: 'Par défaut : {{value}} ({{source}})',
    shadowedRunning: 'En cours : {{value}} depuis {{variable}}',
    stale: {
      title: 'Cette modification ne peut plus être enregistrée :',
      missing: "le paramètre n'est plus listé.",
      action: "le paramètre n'accepte plus cette modification.",
      secret: 'le caractère secret du paramètre a changé.',
      type: 'le type du paramètre a changé.',
      permission: 'vous ne pouvez plus modifier les paramètres.',
      undo: 'Annuler la modification invalide',
    },
    secretNote: 'Stocké chiffré et jamais affiché',
    details: 'Origine et CLI',
    hideDetails: 'Masquer',
    readonly: {
      bootstrap: 'Chargé au démarrage',
      shadowedByEnv: "Défini par une variable d'environnement",
      shadowedByEnvNamed: 'Défini par {{variable}}',
      locked: 'Verrouillé par le déploiement',
      noPermission: 'Consultation uniquement',
      storeDisabled: 'Stockage désactivé',
      notWritable: 'Non modifiable en ligne',
      variantKey: 'Sélectionne une variante',
      unknownPath: 'Non modifiable en ligne',
      default: 'Lecture seule',
    },
    provenance: {
      path: 'Chemin',
      apply: "Prise d'effet",
      base: 'Valeur sans le stockage',
      variable: "Variable d'environnement",
      none: 'Aucune',
      cli: 'Commande CLI équivalente',
      applyValues: {
        live: "live (s'applique immédiatement)",
        restart: 'restart (après le redémarrage de cette instance)',
        'restart-all':
          'restart-all (après le redémarrage de toutes les instances)',
      },
    },
  },
  draft: {
    count_one: '{{count}} modification non enregistrée',
    count_other: '{{count}} modifications non enregistrées',
    count_many: '{{count}} modifications non enregistrées',
    note: "Les modifications sont vérifiées par une simulation avant d'être enregistrées ensemble.",
    stale:
      'Annulez les modifications des paramètres qui ne sont plus proposés comme avant : {{paths}}',
    discard: 'Abandonner',
    discardStale: 'Annuler les modifications invalides',
    review: 'Vérifier et enregistrer ({{count}})',
    checking: 'Vérification…',
  },
  save: {
    title: 'Vérifier les modifications',
    description:
      'Basé sur la révision #{{revision}} du stockage ; {{count}} modification(s) seront enregistrées.',
    effect: {
      now: "Tout prend effet immédiatement ; aucun redémarrage n'est nécessaire.",
      restart:
        'Certaines modifications prennent effet après le redémarrage des instances.',
      restartAll:
        "Certaines modifications ne prennent effet qu'après le redémarrage de toutes les instances.",
      shadowed:
        "Une variable d'environnement remplace certaines modifications ; la valeur en cours est donc conservée.",
    },
    verdict: {
      now: 'Immédiatement',
      restart: 'Après redémarrage',
      restartAll: 'Après le redémarrage de toutes les instances',
      shadowed: "Remplacé par l'environnement",
    },
    set: 'Modifier',
    unset: 'Rétablir',
    secretChanged: 'nouveau secret',
    audit:
      "Le journal d'audit enregistre les chemins, la révision et l'auteur de l'enregistrement, jamais les valeurs secrètes.",
    stale:
      'Les modifications ou la révision du stockage ont changé après la vérification. Vérifiez à nouveau avant d’enregistrer.',
    blocked:
      "Certaines modifications ne peuvent plus être enregistrées telles quelles. Revenez et annulez d'abord les modifications invalides.",
    recheck: 'Vérifier à nouveau',
    back: "Revenir à l'édition",
    confirm: 'Enregistrer',
    saving: 'Enregistrement…',
    savedNow:
      'Révision #{{revision}} enregistrée ; les modifications sont en vigueur.',
    savedRestart:
      'Révision #{{revision}} enregistrée ; certaines modifications prennent effet après un redémarrage.',
    savedShadowed:
      "Révision #{{revision}} enregistrée ; une variable d'environnement conserve la valeur en cours.",
    unchanged: "Rien n'a changé.",
    conflict:
      "Quelqu'un d'autre a enregistré la configuration avant vous (révision #{{revision}} désormais). Actualisez pour voir ses modifications ; vos modifications non enregistrées sont conservées.",
    conflictRefresh: 'Actualiser',
    invalid: 'Les modifications ont été refusées :',
    failed: "Les modifications n'ont pas pu être enregistrées.",
  },
  restart: {
    title: 'Redémarrer les instances pour appliquer les paramètres en attente',
    description:
      "Demande au déploiement de redémarrer les instances de l'application.",
    remote:
      'Sa valeur après le redémarrage n’est connue que des autres instances.',
    allWarning:
      'Ce redémarrage applique un paramètre qui exige de redémarrer toutes les instances : elles redémarreront toutes.',
    nothing: "Aucun paramètre n'est en attente de redémarrage.",
    scope: 'Quelles instances',
    scopes: {
      auto: 'Automatique (recommandé)',
      autoDescription:
        "Toutes les instances à la fois lorsqu'un paramètre l'exige, sinon une par une.",
      rolling: 'Une par une (progressif)',
      rollingDescription:
        "Redémarre les instances l'une après l'autre pour garder l'application disponible.",
      all: 'Toutes à la fois',
      allDescription:
        'Redémarre toutes les instances ensemble, pour les paramètres que toutes doivent partager.',
    },
    cancel: 'Annuler',
    confirm: 'Redémarrer',
    restarting: 'Demande en cours…',
    requested: 'Redémarrage demandé ({{scope}}).',
    unavailable: "Ce déploiement ne peut pas redémarrer les instances d'ici.",
    unavailableHint:
      "Redémarrez manuellement chaque instance de l'application, par exemple via votre gestionnaire de processus.",
    notNeeded: "Aucun paramètre n'est en attente de redémarrage.",
    failed: "Le redémarrage n'a pas pu être demandé.",
  },
  nodes: {
    online: 'Instances en ligne',
    applied: 'Sur le dernier stockage',
    pending: 'En attente de redémarrage',
    notifier: 'Notificateur',
    shared: 'partagé',
    local: 'ce processus uniquement',
    unknown: 'inconnu',
    restart: 'Redémarrer les instances en attente',
    unavailableTitle:
      "Pas d'état de synchronisation des instances dans ce mode",
    unavailable:
      "L'état des instances nécessite un stockage de configuration qui suit les instances, comme APP_CONFIG_STORE=database. Chaque paramètre est ici résolu à partir du config.yml et de l'environnement de cette instance.",
    loadFailed: "L'état des instances n'a pas pu être chargé.",
    warnings: {
      localNotifier:
        'Les instances ne sont pas averties immédiatement des modifications',
      diverged:
        'Les instances fonctionnent avec des paramètres de déploiement différents',
      deploymentDiverged:
        'Certaines instances lisent un config.yml ou une couche de déploiement différents. Vérifiez les fichiers avec lesquels chaque instance est déployée.',
      envDiverged:
        "Certaines instances fonctionnent avec des variables d'environnement différentes. Vérifiez l'environnement de chaque instance.",
    },
    columns: {
      node: 'Instance',
      state: 'État de synchronisation',
      revision: 'Révision du stockage',
      pending: 'En attente de redémarrage',
      layers: 'Déploiement / environnement',
      times: 'Dernière synchro / heartbeat',
    },
    state: {
      synced: 'Synchronisée',
      lagging: 'En retard',
      pending: 'En attente de redémarrage',
      error_one: 'Erreur de chargement',
      error_zero: 'Erreurs de chargement ({{count}})',
      error_other: 'Erreurs de chargement ({{count}})',
      error_many: 'Erreurs de chargement ({{count}})',
      offline: 'Hors ligne',
    },
    none: 'Aucune',
  },
  catalog: {
    publicOrigin: {
      title: 'Origine publique',
      description:
        "L'adresse à laquelle les utilisateurs accèdent à l'application, utilisée pour les callbacks OAuth, les invitations et les liens partagés.",
    },
    defaultLocale: {
      title: 'Langue par défaut',
      description:
        "La langue utilisée lorsque le navigateur n'a aucune préférence enregistrée.",
    },
    appTitle: {
      title: "Nom de l'application",
      description:
        "Affiché dans l'onglet du navigateur et sur la page de connexion.",
    },
    defaultColorScheme: {
      title: 'Thème de couleur par défaut',
      description:
        "Palette de couleurs utilisée avant qu'un utilisateur n'en choisisse une.",
    },
    defaultTheme: {
      title: 'Thème par défaut',
      description:
        "Préréglage de thème utilisé avant qu'un utilisateur n'en choisisse un.",
    },
    appLogoLight: {
      title: 'Logo (mode clair)',
      description:
        'Logo complet de la barre latérale en mode clair : chemin depuis la racine (/assets/...), URL HTTP(S) ou image intégrée.',
    },
    appLogoDark: {
      title: 'Logo (mode sombre)',
      description:
        "Logo complet en mode sombre ; utilise le logo clair s'il n'est pas défini.",
    },
    appLogoMark: {
      title: 'Icône du logo (mode clair)',
      description:
        'Marque carrée pour la barre latérale réduite, la page de connexion et les liens partagés.',
    },
    appLogoMarkDark: {
      title: 'Icône du logo (mode sombre)',
      description:
        'Marque carrée en mode sombre ; se rabat sur la marque claire, le logo sombre ou le logo clair.',
    },
    appFavicon: {
      title: "Icône d'onglet du navigateur",
      description:
        "Chemin depuis la racine (/assets/...), URL HTTP(S) ou image intégrée pour l'icône d'onglet.",
    },
    appWatermark: {
      title: 'Filigrane de fond',
      description:
        "Affiche le motif géométrique NocoBase derrière le contenu ; désactivé par défaut lorsqu'un logo personnalisé est défini.",
    },
    systemSettingsEntry: {
      title: 'Accès aux paramètres système',
      description:
        "D'où s'ouvrent les paramètres système : la barre latérale, l'en-tête ou nulle part.",
    },
    personalSettingsOpenMode: {
      title: "Mode d'ouverture des paramètres personnels",
      description:
        'Ouvrir les paramètres personnels depuis le menu du compte sous forme de page ou de boîte de dialogue.',
    },
    sidebarFooterTitle: {
      title: 'Titre du pied de barre latérale',
      description:
        'Titre personnalisé affiché en bas de la barre latérale à la place du slogan NocoBase.',
    },
    sidebarFooterSubtitle: {
      title: 'Sous-titre du pied de barre latérale',
      description:
        'Ligne secondaire sous le titre personnalisé du pied de barre latérale ; nécessite un titre.',
    },
    sidebarFooterHref: {
      title: 'Lien du pied de barre latérale',
      description:
        'URL HTTP(S) ouverte depuis le titre personnalisé du pied de barre latérale ; nécessite un titre.',
    },
    settingsMenuStyle: {
      title: 'Style du menu des paramètres',
      description:
        'Comment les menus des paramètres regroupent leurs catégories.',
    },
    sidebarVariant: {
      title: 'Style de la barre latérale',
      description: 'Contre le bord, en carte flottante ou en retrait.',
    },
    apiBodyLimit: {
      title: "Taille maximale du corps de l'API",
      description: "Le plus grand corps de requête qu'une route /api accepte.",
    },
    apiTimeout: {
      title: "Délai d'expiration de l'API",
      description:
        "Durée maximale d'une requête hors streaming avant de répondre 503.",
    },
    apiRateLimitMax: {
      title: 'Limite de débit par client',
      description:
        'Requêtes autorisées depuis une même adresse client dans chaque fenêtre.',
    },
    loggingLevel: {
      title: 'Niveau de journalisation',
      description:
        "Le niveau le plus bas écrit dans les journaux ; les modifications s'appliquent sans redémarrage.",
    },
    loggingPretty: {
      title: 'Journaux de console lisibles',
      description: 'Sortie de terminal lisible au lieu de JSON.',
    },
    auditEnabled: {
      title: "Journal d'audit",
      description: "Indique si les événements d'audit sont enregistrés.",
    },
    emailAndPassword: {
      title: 'Connexion par e-mail et mot de passe',
      description:
        "Permet aux membres de se connecter avec un nom d'utilisateur ou une adresse e-mail et un mot de passe.",
    },
    passwordReset: {
      title: 'Réinitialisation du mot de passe en libre-service',
      description: "Nécessite l'origine publique et un expéditeur d'e-mails.",
    },
    concurrencyDefault: {
      title: 'Backend de concurrence',
      description:
        "Le backend de verrous utilisé par défaut par l'application.",
    },
    jobsDefault: {
      title: 'Backend des tâches',
      description:
        "Où s'exécutent les tâches planifiées et en arrière-plan ; plusieurs instances nécessitent redis.",
    },
    queueDefault: {
      title: "Backend de file d'attente",
      description:
        "La file d'attente utilisée par défaut pour le travail en arrière-plan.",
    },
    configPollInterval: {
      title: "Intervalle d'interrogation de la configuration (ms)",
      description:
        "Fréquence à laquelle chaque instance vérifie le stockage lorsqu'une notification ne lui parvient pas.",
    },
    serverPort: {
      title: 'Port du serveur',
      description: 'Le port sur lequel le serveur HTTP écoute.',
    },
    databaseDialect: {
      title: 'Dialecte de la base de données principale',
      description: 'Le type de base de données de la connexion principale.',
    },
  },
};

export default frFR;
