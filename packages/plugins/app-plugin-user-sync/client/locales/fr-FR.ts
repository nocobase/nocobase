import type { UserSyncClientLocale } from './en-US.js';

const frFR: UserSyncClientLocale = {
  title: 'Synchronisation des utilisateurs',
  description:
    'Synchronisez les utilisateurs et les services depuis des annuaires externes.',
  permission: {
    title: 'Synchronisation des utilisateurs',
    manage: 'Gérer la synchronisation des utilisateurs',
    manageDescription:
      'Permet de créer et d’associer des comptes et de modifier tous les services.',
  },
  sources: {
    add: 'Ajouter une source',
    list: 'Sources de synchronisation',
    total: 'Total : {{count}}',
    columns: {
      name: 'Source',
      type: 'Type de source',
      mode: 'Mode de connexion',
      scope: 'Contenu',
      result: 'Résultat',
      lastRun: 'Dernière synchronisation',
    },
    never: 'Jamais synchronisé',
    syncing: 'Synchronisation en cours',
    writing: 'Cette source est en cours de synchronisation. Réessayez ensuite.',
    moreOf: 'Actions pour {{name}}',
    readOnly:
      'Cette application ne peut pas enregistrer de paramètres : impossible d’ajouter, de modifier ou de supprimer des sources ici.',
    readOnlyShort: 'Cette application ne peut pas enregistrer de paramètres.',
    emptyTitle: 'Aucune source pour le moment',
    emptyDescription:
      'Ajoutez une source pour synchroniser ses utilisateurs et services.',
  },
  empty: {
    title: 'Aucune source disponible',
    description:
      'Activez d’abord un plugin prenant en charge la synchronisation des utilisateurs, comme le plugin LDAP.',
    plugins: 'Aller aux plugins',
    docs: 'Voir la documentation',
  },
  mode: {
    authenticator: 'Associer une méthode de connexion existante',
    authenticatorHint:
      'Réutilise les paramètres de connexion de l’authentification. Les utilisateurs synchronisés peuvent se connecter avec cette méthode.',
    standalone: 'Indépendante',
    standaloneHint:
      'Utilise ses propres paramètres de connexion. Synchronise uniquement les utilisateurs et les services, sans méthode de connexion.',
    recommended: 'Recommandé',
    linkedTo: 'Méthode de connexion - {{name}}',
  },
  scope: {
    both: 'Utilisateurs et services',
    users: 'Utilisateurs uniquement',
    departments: 'Services uniquement',
  },
  result: {
    success: 'Réussie',
    partial: 'Partiellement réussie',
    failed: 'Échec',
  },
  problem: {
    of: 'Problèmes de {{name}}',
    pluginDisabled: 'Le plugin de cette source n’est pas activé',
    authenticatorMissing: 'La méthode de connexion a été supprimée',
    parentMissing:
      'Le service parent a été supprimé. Choisissez-en un autre dans les paramètres.',
    departmentPluginOff:
      'Le plugin des services n’est pas activé. Vous pouvez désactiver « Synchroniser les services » dans les paramètres.',
    departmentPluginOffOnly: 'Le plugin des services n’est pas activé',
  },
  form: {
    addTitle: 'Ajouter une source de synchronisation',
    editTitle: 'Modifier la source de synchronisation',
    connection: 'Source et connexion',
    scope: 'Périmètre',
    name: 'Nom de la source',
    type: 'Type de source',
    typeFixed: 'Le type de source ne peut plus être modifié après l’ajout.',
    mode: 'Mode de connexion',
    authenticator: 'Méthode de connexion',
    choose: 'Choisir',
    chooseAuthenticator: 'Choisissez une méthode de connexion',
    disabledOption: '{{label}} (désactivée)',
    manageAuthenticator: 'Gérer la connexion dans Authentification',
    goToAuth: 'Aller à Authentification',
    noAuthenticator:
      'Aucune méthode de connexion disponible. Ajoutez-en une dans Authentification, puis revenez ici.',
    identityLocked:
      'Des données ont été écrites : ce réglage ne peut plus être modifié.',
    secretKept: 'Déjà défini. Laissez vide pour le conserver.',
    secretDefault:
      'La méthode de connexion a une valeur qui ne peut pas être affichée. Saisissez-la ici.',
    onePerLine: 'Un par ligne.',
    connectionFormFailed: 'Le formulaire de connexion n’a pas pu être chargé.',
    users: 'Synchroniser les utilisateurs',
    linkByUsername: 'Associer par nom d’utilisateur',
    linkByUsernameHint:
      'Associe automatiquement les comptes existants si le nom d’utilisateur et le nom correspondent ; sinon, vous confirmez avant la synchronisation.',
    linkByEmail: 'Associer par e-mail',
    linkByEmailHint:
      'Associe automatiquement les comptes existants si l’e-mail et le nom correspondent ; sinon, vous confirmez avant la synchronisation.',
    createAccounts: 'Créer des comptes pour les nouveaux utilisateurs',
    createAccountsHint:
      'Si désactivé, seuls les comptes existants sont mis à jour.',
    createAccountsLocked:
      'Reste activé tant que les deux modes d’association sont désactivés.',
    departments: 'Synchroniser les services',
    departmentsUnavailable:
      'Les services ne peuvent pas être synchronisés, car le plugin des services n’est pas activé.',
    parent: 'Service parent',
    parentHint:
      'Sans service parent, les services synchronisés sont placés au premier niveau.',
    createDepartment: 'Créer un service',
    createDepartmentHint:
      'Si activé, la première synchronisation crée ce service sous le service parent et y place les services de la source.',
    createDepartmentNeedsParent: 'Choisissez d’abord un service parent.',
    departmentName: 'Nom du service',
    save: 'Enregistrer',
    saving: 'Enregistrement',
    saved: '« {{name}} » enregistrée',
    added: '« {{name}} » ajoutée',
    loadFailed: 'Les paramètres n’ont pas pu être chargés.',
    pluginDisabled:
      'Le plugin de cette source n’est pas activé : ses paramètres ne peuvent être ni consultés ni modifiés. Ils s’appliqueront de nouveau une fois le plugin activé.',
  },
  test: {
    action: 'Tester la connexion',
    running: 'Test en cours',
    succeeded: 'Connexion réussie',
  },
  parent: {
    title: 'Choisir un service parent',
    choose: 'Choisir un service parent',
    clear: 'Effacer le service parent',
    missing: 'Service supprimé',
    search: 'Rechercher des services',
    noMatch: 'Aucun service correspondant',
    empty: 'Aucun service pour le moment',
    failed: 'Les services n’ont pas pu être chargés.',
    expand: 'Déplier {{name}}',
    collapse: 'Replier {{name}}',
    syncedBySource:
      'Synchronisé par cette source : il ne peut pas être le parent.',
  },
  validation: {
    required: 'Renseignez « {{label}} ».',
    nothingToSync:
      'Activez « Synchroniser les utilisateurs » ou « Synchroniser les services ».',
  },
  delete: {
    title: 'Supprimer « {{name}} » ?',
    description:
      'Seuls les paramètres et les associations sont supprimés. Les utilisateurs, les services et l’historique sont conservés.',
    done: '« {{name}} » supprimée',
  },
  errors: {
    failed: 'Une erreur s’est produite. Réessayez.',
    denied:
      'Vous n’avez pas l’autorisation de gérer la synchronisation des utilisateurs.',
    invalid:
      'Certains paramètres ne sont pas valides. Vérifiez-les et réessayez.',
  },
  actions: {
    close: 'Fermer',
    done: 'Terminé',
  },
  common: {
    actions: 'Actions',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    delete: 'Supprimer',
    discard: 'Abandonner',
    discardConfirm: 'Abandonner les modifications non enregistrées ?',
    discardHint: 'Les modifications non enregistrées seront perdues.',
    edit: 'Modifier',
    loading: 'Chargement',
    refresh: 'Actualiser',
    view: 'Afficher',
  },
  dataTable: {
    filters: 'Filtres',
    filtersApplied: 'Filtres ({{count}})',
    firstPage: 'Aller à la première page',
    hideColumn: 'Masquer',
    lastPage: 'Aller à la dernière page',
    nextPage: 'Aller à la page suivante',
    pageOf: 'Page {{page}} sur {{pageCount}}',
    previousPage: 'Aller à la page précédente',
    rowsPerPage: 'Lignes par page',
    selectPage: 'Tout sélectionner sur cette page',
    selectedCount: '{{selected}} ligne(s) sélectionnée(s) sur {{total}}.',
    sort: 'Trier',
    sortAscending: 'Croissant',
    sortBy: 'Trier par',
    sortDefault: 'Ordre par défaut',
    sortDescending: 'Décroissant',
  },
  listFeedback: {
    clear: 'Effacer les filtres',
    forbidden: 'Accès refusé',
    unauthenticated: 'Session expirée',
    listChanged: 'La liste a changé. Réessayez.',
    loading: 'Chargement',
    refreshFailed:
      'Échec de l’actualisation ; affichage des données précédentes',
    retry: 'Réessayer',
    retrying: 'Nouvelle tentative…',
    signIn: 'Se connecter',
  },
  pendingFeedback: {
    longWait:
      'Cela prend plus de temps que d’habitude. Vous pouvez continuer à patienter.',
    working: 'Traitement…',
  },
  routeOverlay: {
    close: 'Fermer',
  },
  status: {
    loading: 'Chargement',
    refreshing: 'Actualisation',
  },
};

export default frFR;
