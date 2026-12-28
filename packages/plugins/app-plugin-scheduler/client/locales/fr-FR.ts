import type { SchedulerResource } from './en-US.js';

const frFR: SchedulerResource = {
  // Titles the server registers with the authorization catalog, which resolve in this plugin's namespace.
  authorization: { title: 'Planifications', read: 'Lire', manage: 'Gérer' },
  nav: { automation: 'Automatisation', schedules: 'Planifications' },
  page: {
    title: 'Planifications',
    description:
      'Surveiller et piloter les tâches métier et de maintenance système enregistrées auprès de @nocobase/jobs.',
    loadFailed: 'Impossible de charger les planifications',
    loading: 'Chargement…',
    retry: 'Réessayer',
    reset: 'Réinitialiser',
    refresh: 'Actualiser',
    filters: 'Filtres',
    newTask: 'Nouvelle tâche (phase 2)',
    newTaskHint:
      'La création de tâches sur cette page arrivera dans une version ultérieure.',
    close: 'Fermer',
    done: 'Terminé',
    copied: 'Copié',
    loadMore: 'Charger plus',
    none: '—',
    tabs: { tasks: 'Tâches', runs: 'Exécutions', config: 'Configuration' },
  },
  visibility: { business: 'Métier', system: 'Maintenance système' },
  scheduleStatus: {
    active: 'Activée',
    paused: 'En pause',
    inactive: 'Retirée du code',
  },
  tasks: {
    attention: {
      title_one: '{{count}} tâche a échoué lors de sa dernière exécution :',
      title_other:
        '{{count}} tâches ont échoué lors de leur dernière exécution :',
      title_many:
        '{{count}} tâches ont échoué lors de leur dernière exécution :',
      first: '{{title}} ({{reason}})',
      open: 'Voir le détail et relancer',
    },
    kpi: {
      all: 'Toutes les tâches',
      allSub: 'Métier {{business}} · Système {{system}}',
      enabled: 'Activées',
      enabledSub: 'En pause {{paused}}',
      attention: 'À vérifier',
      attentionSub: 'Dernière exécution en échec',
      healthy: 'Tout fonctionne correctement',
      next: 'Prochaine exécution',
      nextNone: 'Rien de prévu',
    },
    segments: {
      label: 'Type de tâche',
      all: 'Toutes',
      business: 'Métier',
      system: 'Maintenance système',
    },
    state: {
      label: 'Statut',
      all: 'Tous les statuts',
      enabled: 'Activée',
      paused: 'En pause',
      attention: 'À vérifier',
      inactive: 'Retirée du code',
    },
    search: 'Rechercher par nom, scope ou job',
    columns: {
      task: 'Tâche et portée',
      rule: 'Règle',
      next: 'Prochaine exécution',
      last: 'Dernière exécution',
      actions: 'Actions',
    },
    noMatch: 'Aucune tâche ne correspond à ces filtres',
    neverRan: 'Jamais exécutée',
    readOnly: {
      active: 'Lecture seule · Active',
      paused: 'Lecture seule · En pause',
      inactive: 'Retirée du code',
    },
    readOnlyHint:
      'Son code ne permet pas de la mettre en pause ni de l’exécuter depuis cette page.',
    note: 'Les tâches sont en lecture seule sauf si leur code définit `pausable` ou `manualTrigger`. Les tâches de fond internes qui s’exécutent toutes les quelques secondes ne sont pas listées.',
  },
  empty: {
    title: 'Aucune tâche planifiée pour le moment',
    description:
      'Les tâches apparaissent ici lorsqu’un plugin ou l’application les enregistre avec `scheduleExecutor.addJob()` de `@nocobase/jobs` et définit `meta.visibility`. Redémarrez l’application après en avoir ajouté une.',
  },
  actions: {
    cancel: 'Annuler',
    enable: 'Reprendre « {{title}} »',
    disable: 'Mettre en pause « {{title}} »',
    paused: '« {{title}} » mise en pause.',
    resumed: '« {{title}} » reprise.',
    toggleFailed: 'Impossible de modifier la tâche.',
    pause: {
      title: 'Mettre en pause « {{title}} » ?',
      description:
        'Elle ne s’exécute plus selon sa planification jusqu’à ce que quelqu’un la reprenne. Une exécution en cours n’est pas annulée. La pause persiste après les redémarrages et les redéploiements.',
      confirm: 'Mettre en pause',
    },
    run: {
      label: 'Exécuter maintenant',
      aria: 'Exécuter « {{title}} » maintenant',
      title: 'Exécuter cette tâche maintenant ?',
      description:
        'Exécute « {{title}} » ({{scope}} · {{jobName}}) une fois maintenant. L’exécution est enregistrée comme manuelle et auditée ; la planification ne change pas.',
      confirm: 'Exécuter maintenant',
      started: 'Exécution de « {{title}} » lancée.',
      failed: 'Impossible d’exécuter la tâche.',
    },
    retry: {
      label: 'Relancer',
      again: 'Exécuter à nouveau',
      title: 'Exécuter à nouveau cette tâche ?',
      description:
        'Lance une nouvelle exécution manuelle de « {{title}} ». L’exécution en échec reste telle quelle dans l’historique.',
      confirm: 'Exécuter à nouveau',
      started: 'Nouvelle exécution de « {{title}} » lancée.',
      failed: 'Impossible de relancer l’exécution.',
    },
    errors: {
      alreadyRunning:
        'La tâche est encore en cours et n’autorise pas les exécutions simultanées ; réessayez une fois terminée.',
      operationDisabled: 'Le code de la tâche n’autorise pas cette action.',
      notRetryable:
        'Seule une exécution en échec ou interrompue peut être relancée.',
      inactive: 'La tâche n’est plus enregistrée par le code.',
      unavailable:
        'L’exécuteur de la tâche n’est pas disponible sur cette instance pour le moment.',
    },
  },
  detail: {
    back: 'Retour aux tâches',
    notFound: 'Impossible de charger cette tâche',
    readOnly: 'Lecture seule',
    running: 'En cours d’exécution',
    inactive:
      'Son code n’enregistre plus cette tâche, elle ne s’exécute donc plus. Son historique est conservé.',
    facts: 'Règle et informations d’exécution',
    syncedFromCode: 'Synchronisée depuis le code au démarrage',
    scope: 'Scope / nom du job',
    rule: 'Règle',
    timezone: 'Fuseau horaire',
    backend: 'Backend',
    policy: 'Ce que cette page peut faire',
    policyReadOnly: 'Lecture seule (pause et exécution manuelle impossibles)',
    pausable: 'Peut être mise en pause',
    notPausable: 'Ne peut pas être mise en pause',
    manual: 'Exécution manuelle possible',
    notManual: 'Exécution manuelle impossible',
    overlap: 'Si l’exécution précédente est encore en cours',
    overlaps: { skip: 'Ignorer cette exécution', allow: 'Exécuter quand même' },
    totals: 'Exécutions / réussies',
    totalsValue: '{{runs}} / {{succeeded}}',
    upcoming: '3 prochaines exécutions prévues',
    noUpcoming:
      'Rien de prévu : la tâche est en pause ou n’est plus enregistrée par le code.',
    runs: 'Exécutions de cette tâche',
    runsHint:
      'Ouvrez une exécution pour voir sa chronologie et son résumé expurgé.',
  },
  runs: {
    task: 'Tâche',
    status: 'Statut',
    trigger: 'Déclencheur',
    range: 'Période',
    allTasks: 'Toutes les tâches',
    allStatuses: 'Tous les statuts',
    allTriggers: 'Tous les déclencheurs',
    ranges: {
      day: 'Dernières 24 heures',
      week: '7 derniers jours',
      month: '30 derniers jours',
      quarter: '90 derniers jours',
      all: 'Toute la période',
    },
    columns: {
      time: 'Heure prévue',
      task: 'Tâche',
      trigger: 'Déclencheur',
      status: 'Statut',
      duration: 'Durée',
      summary: 'Résumé / raison',
      actions: 'Actions',
    },
    details: 'Détails',
    detailsOf: 'Détails de l’exécution de {{title}} à {{time}}',
    noRuns: 'Aucune exécution ne correspond à ces filtres',
    kept_one: 'L’historique est conservé {{count}} jour',
    kept_other: 'L’historique est conservé {{count}} jours',
    kept_many: 'L’historique est conservé {{count}} jours',
    loadFailed: 'Impossible de charger les exécutions',
    empty: 'Aucune exécution pour l’instant',
    emptyHint: 'Chaque exécution apparaît ici avec son résultat.',
    emptyInRange: 'Aucune exécution sur cette période',
    emptyInRangeHint:
      'Choisissez une période plus longue pour voir les exécutions antérieures.',
  },
  trigger: {
    scheduled: 'Planifiée',
    manual: 'Manuelle',
    manualBy: 'Manuelle · utilisateur {{user}}',
  },
  status: {
    pending: 'En file d’attente',
    running: 'En cours',
    succeeded: 'Réussie',
    failed: 'Échec',
    skipped: 'Ignorée',
    interrupted: 'Interrompue',
    waiting: 'En attente du résultat',
    cancelled: 'Annulée',
    timed_out: 'Délai dépassé',
    triggered: 'Déclenchée (ancien enregistrement)',
  },
  errors: {
    SCHEDULE_ACCESS_REQUIRED:
      'Vous n’êtes pas autorisé à consulter les planifications.',
    SCHEDULE_MANAGE_REQUIRED:
      'Vous n’êtes pas autorisé à gérer les planifications.',
    SCHEDULE_NOT_FOUND: 'La tâche est introuvable.',
    OCCURRENCE_NOT_FOUND: 'L’exécution est introuvable.',
    SCHEDULER_CONFIG_READ_ONLY:
      'La configuration de cette application ne peut pas être modifiée pendant son fonctionnement.',
  },
  reason: {
    paused: 'Ignorée : la tâche était en pause',
    overlap: 'Ignorée : l’exécution précédente était encore en cours',
    'lease-expired':
      'Interrompue : son instance a cessé de répondre et une autre a pris le relais',
    interrupted: 'Interrompue : l’application s’est arrêtée',
    'handler-not-registered':
      'Aucune instance ne disposait du code de cette tâche',
    'execute-failed': 'La tâche a échoué ; consultez le journal du serveur',
    'never-started': 'Aucune instance n’a pris en charge cette exécution',
  },
  run: {
    timeline: 'Chronologie',
    planned: 'Prévue',
    started: 'Démarrée',
    end: {
      succeeded: 'Réussie',
      failed: 'Échec',
      skipped: 'Ignorée',
      interrupted: 'Interrompue',
      unfinished: 'Pas encore terminée',
      finished: 'Terminée',
    },
    notYet: 'Toujours en cours',
    duration: 'A duré {{duration}}',
    reason: 'Raison (expurgée)',
    summary: 'Ce que la tâche a renvoyé (expurgé)',
    noSummary: 'Rien de renvoyé',
    copyJson: 'Copier le JSON',
    executions_one: 'Livrée {{count}} fois.',
    executions_other:
      'Livrée {{count}} fois : une instance l’a reprise ou relancée.',
    executions_many:
      'Livrée {{count}} fois : une instance l’a reprise ou relancée.',
  },
  config: {
    backend: {
      title: 'Backend de planification (@nocobase/jobs)',
      reachable: 'Backend partagé · joignable',
      unreachable: 'Backend partagé · injoignable',
      unverified: 'Backend partagé · non vérifié',
      single: 'Une seule instance',
      configuration: 'Configuration de Jobs',
      builtIn: 'memory (valeur intégrée par défaut)',
      adapter: 'Adaptateur',
      multiInstance: 'Plusieurs instances',
      supported:
        'Pris en charge (file partagée, chaque exécution sur une instance)',
      unsupported: 'Non pris en charge (mémoire d’un seul processus)',
      stateDirectory: 'Répertoire d’état',
      connection: 'Connexion',
      namespace: 'Espace de noms',
      concurrency: 'Concurrence / tentatives',
      clusterNote:
        'Les règles et les exécutions manuelles sont partagées par toutes les instances, et chaque exécution a lieu sur l’une d’elles.',
      memoryNote:
        'Le mode memory convient au développement et aux déploiements à une seule instance. Pour plusieurs instances, installez `@nocobase/app-plugin-jobs-redis` et changez de backend dans `config.yml` :',
    },
    queues: {
      title: 'État des files',
      empty: 'Aucune file de jobs n’est active sur cette instance.',
      noCounts: 'Ce backend ne fournit pas de compteurs.',
      unreachable:
        'Cette instance n’a pas pu lire les files de tâches à l’instant ; consultez le journal du serveur.',
      waiting: 'En attente {{count}}',
      active: 'Actifs {{count}}',
      delayed: 'Différés {{count}}',
      failed: 'En échec {{count}}',
    },
    retention: {
      title: 'Conservation de l’historique',
      description:
        'Défini par `scheduler.retentionDays` et `scheduler.maxOccurrencesPerSchedule`. La tâche système intégrée « Nettoyer l’historique des planifications » supprime chaque jour les exécutions plus anciennes.',
      label: 'Conserver les exécutions',
      days_one: '{{count}} jour',
      days_other: '{{count}} jours',
      days_many: '{{count}} jours',
      custom: 'Jours',
      maxLabel: 'Exécutions conservées au maximum par tâche',
      maxHint:
        '100 à 50 000 ; les exécutions en échec dans la période de conservation sont gardées en priorité.',
      invalid:
        'Saisissez des nombres entiers : 1 à 3 650 jours et 100 à 50 000 exécutions par tâche.',
      save: 'Enregistrer',
      saved: 'Conservation enregistrée.',
      saveFailed: 'Impossible d’enregistrer la conservation.',
      conflict:
        'Quelqu’un d’autre a modifié la configuration avant vous ; elle a été rechargée. Réessayez.',
      shadowed:
        'Enregistré, mais une variable d’environnement fixe toujours la valeur utilisée.',
      restore: 'Rétablir les valeurs par défaut',
      restored: 'Conservation rétablie aux valeurs du déploiement.',
      source: 'Source : {{source}}',
    },
    sources: {
      default: 'Par défaut',
      config: 'config.yml',
      environment: 'Variable d’environnement',
      environmentNamed: 'Variable d’environnement {{env}}',
      store: 'Enregistrée sur cette page',
      code: 'Code',
    },
    readonly: {
      permission: 'Vous avez besoin de l’autorisation Gérer pour la modifier.',
      storeDisabled:
        'Cette application n’enregistre aucun réglage à l’exécution ; modifiez-le dans config.yml.',
      locked: 'Le déploiement verrouille ce réglage.',
      shadowedByEnv: 'Une variable d’environnement le définit.',
      notWritable:
        'La configuration de l’application ne permet pas à cette page de le modifier ; définissez-le dans config.yml.',
    },
    safety: {
      title: 'Valeurs sûres par défaut et synchronisation automatique',
      declare:
        'Les tâches sont déclarées dans le code avec `scheduleExecutor.addJob()` de `@nocobase/jobs` ; `meta.visibility` les ajoute à cette page.',
      readOnly:
        '**Lecture seule par défaut** (`pausable: false`, `manualTrigger: false`) : seule une tâche dont le code l’autorise affiche un interrupteur ou « Exécuter maintenant », et uniquement aux administrateurs disposant de Gérer.',
      sync: 'Chaque démarrage synchronise les tâches ajoutées, modifiées et supprimées et nettoie leurs règles. Aucune commande n’est nécessaire.',
      idempotent:
        'Une tâche ayant des effets hors de l’application doit être idempotente : dans de rares cas, une exécution peut avoir lieu deux fois.',
      autoPrune:
        'archive les tâches des plugins qui ne sont plus chargés : {{value}} ({{source}}).',
      on: 'activé',
      off: 'désactivé',
    },
  },
  every: {
    milliseconds_one: 'Intervalle de {{count}} ms',
    milliseconds_other: 'Toutes les {{count}} millisecondes',
    milliseconds_many: 'Toutes les {{count}} millisecondes',
    seconds_one: 'Toutes les secondes',
    seconds_zero: 'Toutes les {{count}} secondes',
    seconds_other: 'Toutes les {{count}} secondes',
    seconds_many: 'Toutes les {{count}} secondes',
    minutes_one: 'Toutes les minutes',
    minutes_zero: 'Toutes les {{count}} minutes',
    minutes_other: 'Toutes les {{count}} minutes',
    minutes_many: 'Toutes les {{count}} minutes',
    hours_one: 'Toutes les heures',
    hours_zero: 'Toutes les {{count}} heures',
    hours_other: 'Toutes les {{count}} heures',
    hours_many: 'Toutes les {{count}} heures',
    days_one: 'Tous les jours',
    days_zero: 'Tous les {{count}} jours',
    days_other: 'Tous les {{count}} jours',
    days_many: 'Tous les {{count}} jours',
  },
  cron: {
    everyMinute: 'Toutes les minutes',
    everyMinutes: 'Toutes les {{count}} minutes',
    everyHour: 'Toutes les heures à la minute {{minute}}',
    everyHours: 'Toutes les {{count}} heures',
    daily: 'Tous les jours à {{time}}',
    weekdays: 'Du lundi au vendredi à {{time}}',
    weekly: 'Chaque {{day}} à {{time}}',
    monthly: 'Le {{day}} de chaque mois à {{time}}',
  },
};

export default frFR;
