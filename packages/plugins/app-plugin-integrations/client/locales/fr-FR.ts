import type { IntegrationsResource } from './en-US.js';

const frFR: IntegrationsResource = {
  navigation: {
    integrations: 'Intégrations',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connections: 'Connexions',
    connectionsDescription:
      'Identifiants, état et exécutions de chaque connexion à une plateforme externe',
    connectionDetail: 'Connexion',
    connectIntegration: 'Connecter une plateforme',
  },
  page: {
    connectHint: 'Renseignez ses identifiants pour connecter cette plateforme.',
    title: 'Connexions',
    description:
      'Chaque connexion à une plateforme externe : si elle fonctionne, la dernière erreur et ce qu’elle a exécuté.',
    loading: 'Chargement des connexions…',
    loadFailed: 'Impossible de charger les connexions.',
    empty:
      'Aucune plateforme à connecter pour le moment. Une fois qu’un plugin de plateforme, comme Slack ou GitHub, est enregistré dans l’application, il apparaît ici.',
    otherGroup: 'Autres',
    purposeSeparator: ' · ',
    integrationMissing: 'Plugin de la plateforme non enregistré',
  },
  actions: {
    connect: 'Connecter',
    retry: 'Réessayer',
    testConnection: 'Tester la connexion',
    runs: 'Exécutions',
    delete: 'Déconnecter',
    cancel: 'Annuler',
    close: 'Fermer',
    manage: 'Gérer',
    view: 'Voir',
    saveConnection: 'Enregistrer la connexion',
  },
  columns: {
    name: 'Nom',
    account: 'Compte',
    integration: 'Plateforme',
    state: 'État',
    lastError: 'Dernière erreur',
    checkedAt: 'Dernière vérification',
    actions: 'Actions',
  },
  state: {
    notConnected: 'Non connectée',
    disabled: 'Désactivée',
    ok: 'Connectée',
    error: 'Erreur',
    off: 'Non vérifiée',
    unchecked: 'Non vérifiée',
    failures: '{{count}} échecs consécutifs',
    pausedUntil: 'En pause jusqu’à {{time}}',
  },
  test: {
    succeeded: 'La connexion fonctionne.',
    failed: 'Le test de connexion a échoué.',
    skipped: 'Une autre exécution est en cours ; réessayez dans un instant.',
    capabilitiesMissing:
      'Connecté, mais certaines fonctions manquent d’autorisations.',
  },
  form: {
    setupSteps: 'Étapes de configuration',
    integration: 'Plateforme',
    enabled: 'Activée',
    noForm:
      'Le plugin de cette plateforme n’ajoute pas de formulaire de réglages ici : seule l’activation peut être modifiée.',
    saved: 'Connexion enregistrée.',
    savedConnected: 'Enregistrée et connectée.',
    savedTestFailed: 'Enregistrée, mais le test de connexion a échoué.',
    savedCapabilitiesMissing:
      'Enregistré et connecté, mais certaines fonctions manquent d’autorisations.',
    saveBeforeTest:
      'Modifications non enregistrées. Enregistrez pour les tester.',
    saveFailed: 'Impossible d’enregistrer la connexion.',
    forbidden: 'Vous n’êtes pas autorisé à modifier les connexions.',
    invalidSettings: 'Certains réglages ne sont pas valides.',
    secretsNotConfigured:
      'Aucune clé secrète n’est configurée sur le serveur (SECRETS_KEYS) : les identifiants ne peuvent pas être enregistrés.',
    secretUnavailable:
      'Les identifiants enregistrés ne peuvent pas être ouverts avec les clés configurées. Saisissez-les à nouveau.',
  },
  secret: {
    cleared: 'Sera effacé',
    keepPlaceholder: 'Enregistré. Laissez vide pour le conserver.',
    clear: 'Effacer',
    undoClear: 'Conserver',
    required: 'Obligatoire.',
    generate: 'Générer',
    generated:
      'Copiez-le sur la plateforme avant d’enregistrer : une fois enregistré, il n’est plus jamais affiché.',
  },
  runs: {
    title: 'Exécutions de {{name}}',
    description:
      'Les synchronisations et récupérations récentes, conservées 30 jours.',
    loadFailed: 'Impossible de charger les exécutions.',
    empty: 'Rien n’a encore été exécuté.',
    total: '{{total}} exécutions',
    pageOf: 'Page {{page}} sur {{pageCount}}',
    previousPage: 'Page précédente',
    nextPage: 'Page suivante',
    kind: 'Type',
    state: 'État',
    startedAt: 'Début',
    detail: 'Résultat',
    states: {
      running: 'En cours',
      succeeded: 'Réussie',
      failed: 'Échouée',
      skipped: 'Ignorée',
    },
    kinds: {
      test: 'Test',
      sync: 'Synchronisation',
      pull: 'Récupération',
      templates: 'Modèles',
      gateway: 'Connexion persistante',
    },
    counts: {
      read: 'Liens lus : {{value}}',
      lost: 'Liens perdus : {{value}}, plus suivis',
      templates: 'Modèles : {{value}}',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: 'Discussion',
    issues: 'Issues',
    pullRequests: 'Pull requests',
    code: 'Code',
    notifications: 'Notifications',
  },
  capabilities: {
    title: 'Fonctions',
    ok: 'Autorisations en place',
    missing: 'Autorisations manquantes : {{permissions}}',
    missingUnnamed: 'Il manque aux identifiants une autorisation nécessaire.',
    unverified: 'Vérification impossible',
    none: 'Rien n’est activé.',
    missingTag: 'Autorisations manquantes',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}} : {{account}}',
    connection: 'Connexion',
    failures: 'Échecs consécutifs',
    tabFailures_one: '{{count}} échec',
    tabFailures_other: '{{count}} échecs',
    pausedUntil: 'En pause jusqu’à',
    runs: 'Exécutions',
    notFound: "Cette connexion n'existe plus.",
    unknownIntegration: "Aucun plugin n'est activé pour cette plateforme.",
  },
  copyField: {
    copy: 'Copier',
    copied: 'Copié.',
    open: 'Ouvrir',
  },
  webhook: {
    title: 'Webhook',
    addressLater: 'L’adresse s’affiche une fois la connexion enregistrée.',
    description:
      'L’adresse où la plateforme envoie ses événements. Chaque événement signé est enregistré, puis traité quelques secondes plus tard, avec de nouvelles tentatives.',
    loadFailed: 'Impossible de charger le webhook.',
    address: 'Adresse du webhook',
    lastReceivedAt: 'Dernière réception',
    never: 'Jamais',
    pending: 'En attente',
    failed: 'En échec',
    lastError: 'Dernier échec',
  },
  delete: {
    title: 'Déconnecter {{name}} ?',
    description:
      'Les identifiants enregistrés, les exécutions et la boîte de réception des webhooks sont supprimés, et la plateforme redevient non connectée. Cette action est irréversible.',
    done: 'Déconnecté.',
    failed: 'Impossible de déconnecter.',
  },
};

export default frFR;
