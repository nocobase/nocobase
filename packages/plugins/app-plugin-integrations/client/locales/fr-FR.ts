import type { IntegrationsResource } from './en-US.js';

const frFR: IntegrationsResource = {
  navigation: {
    integrations: 'Intégrations',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: 'Autres',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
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
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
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
    configured: 'Configured',
    notEnabled: 'Not enabled',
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
    saved: 'Saved.',
    savedConnected: 'Enregistrée et connectée.',
    savedTestFailed: 'Enregistrée, mais le test de connexion a échoué.',
    savedCapabilitiesMissing:
      'Enregistré et connecté, mais certaines fonctions manquent d’autorisations.',
    saveBeforeTest:
      'Modifications non enregistrées. Enregistrez pour les tester.',
    saveFailed: 'Impossible d’enregistrer la connexion.',
    enabledSaved: 'Activée.',
    disabledSaved: 'Désactivée.',
    enableFailed: 'Impossible de l’activer.',
    disableFailed: 'Impossible de la désactiver.',
    forbidden: 'Vous n’êtes pas autorisé à modifier les connexions.',
    invalidSettings: 'Certains réglages ne sont pas valides.',
    secretsNotConfigured:
      'Aucune clé secrète n’est configurée sur le serveur (SECRETS_KEYS) : les identifiants ne peuvent pas être enregistrés.',
    secretUnavailable:
      'Les identifiants enregistrés ne peuvent pas être ouverts avec les clés configurées. Saisissez-les à nouveau.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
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
    mail: 'Mail',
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
    tabFailures_many: '{{count}} échecs',
    pausedUntil: 'En pause jusqu’à',
    runs: 'Exécutions',
    notFound: "Cette connexion n'existe plus.",
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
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
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: 'Déconnecter {{name}} ?',
    description:
      'Les identifiants enregistrés, les exécutions et la boîte de réception des webhooks sont supprimés, et la plateforme redevient non connectée. Cette action est irréversible.',
    done: 'Déconnecté.',
    failed: 'Impossible de déconnecter.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    entriesCount_many: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
    connectionsCount_many: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

export default frFR;
