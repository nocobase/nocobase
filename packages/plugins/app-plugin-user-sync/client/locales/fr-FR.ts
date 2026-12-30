import type { UserSyncClientLocale } from './en-US.js';

const frFR: UserSyncClientLocale = {
  title: 'Synchronisation des utilisateurs',
  description:
    'Synchronisez les utilisateurs et les services depuis des annuaires externes.',
  tabs: {
    sources: 'Sources',
    records: 'Historique',
  },
  permission: {
    title: 'Synchronisation des utilisateurs',
    manage: 'Gérer la synchronisation des utilisateurs',
    manageDescription:
      'Permet de créer et d’associer des comptes et de modifier tous les services.',
  },
  sources: {
    add: 'Ajouter une source',
    start: 'Démarrer la synchronisation',
    writingElsewhere:
      '« {{name}} » est en cours d’écriture. Vous pourrez démarrer ensuite.',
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
    identityChanged:
      'L’attribut d’ID externe a été modifié. Rétablissez-le ou ajoutez une source avec une nouvelle méthode de connexion.',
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
    noAuthenticator: 'Aucune méthode de connexion disponible',
    addAuthenticatorOrStandalone:
      'Ajoutez-en d’abord une dans Authentification ou choisissez « Indépendante ».',
    addAuthenticator: 'Ajoutez-en d’abord une dans Authentification.',
    usedBy: 'Utilisée par la source « {{name}} »',
    usedByAnother: 'Utilisée par une autre source',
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
    saveOnly: 'Enregistrer seulement',
    saveAndStart: 'Enregistrer et synchroniser',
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
  ignored: {
    title: 'Toujours ignorés',
    hint: 'Ignorés sans question à chaque synchronisation de cette source. Une fois rétablis, ils sont de nouveau vérifiés à la prochaine synchronisation.',
    setBy: 'Défini par',
    by: '{{name}}, {{time}}',
    restore: 'Rétablir',
    restoreOne: 'Rétablir « {{name}} »',
    restored: '« {{name}} » rétabli',
  },
  step: {
    label: 'Étapes de la synchronisation',
    of: 'Étape {{step}} sur {{total}}',
    completed: 'Terminée',
    read: 'Lire les données',
    users: 'Vérifier les utilisateurs',
    usersNone: 'Vérifier les utilisateurs (aucun)',
    preview: 'Aperçu des modifications',
    done: 'Terminé',
    departments: 'Vérifier les services',
    departmentsNone: 'Vérifier les services (aucun)',
  },
  sync: {
    title: 'Synchronisation en cours',
    description:
      'Source : {{name}} ({{type}}, {{scope}}). Rien n’est modifié avant votre confirmation.',
    descriptionConfirmed: 'Source : {{name}} ({{type}}, {{scope}}).',
    blocked: 'La synchronisation ne peut pas démarrer',
    reading: 'Lecture de « {{name}} »',
    readHint:
      'L’étape suivante s’ouvre automatiquement. Quitter cette page annule la synchronisation.',
    longRead: 'Les données sont nombreuses. Gardez cette page ouverte.',
    disconnected:
      'Impossible de charger la progression. Nouvelle tentative en cours.',
    readFailed: 'Impossible de lire « {{name}} »',
    readFailedHint: 'Rien n’a été modifié.',
    readStopped: 'La lecture s’est arrêtée. Relancez la synchronisation.',
    openSettings: 'Ouvrir les paramètres de la source',
    backToList: 'Retour à la synchronisation',
    partialRead:
      'Certains éléments n’ont pas pu être lus ; les éléments absents ne sont donc pas vérifiés cette fois',
    partialItems: 'Non lus : {{items}}',
    partialItemsMore: 'Non lus : {{items}} et d’autres',
    next: 'Suivant',
    back: 'Retour',
    confirm: 'Confirmer et écrire',
    confirmNoWrite: 'Confirmer',
    submitting: 'Envoi en cours',
    configBusy:
      'D’autres paramètres sont en cours d’enregistrement. Cliquez de nouveau sur « Confirmer et écrire ».',
    write: 'Écrire les modifications',
    writeHint: 'Vous pouvez quitter cette page. L’écriture continue.',
    writing: 'Écriture des modifications de « {{name}} »',
    cancel: 'Annuler la synchronisation',
    continue: 'Continuer la synchronisation',
    cancelTitle: 'Annuler cette synchronisation ?',
    cancelDescription:
      'Rien n’a été modifié. Vos choix ne seront pas conservés.',
    cancelled: 'Synchronisation annulée. Rien n’a été modifié.',
    superseded:
      '{{name}} a démarré une nouvelle synchronisation, celle-ci n’est donc plus valide',
    supersededUnknown: 'Cette synchronisation n’est plus valide',
    sourceChanged:
      'La source a été modifiée, cette synchronisation n’est donc plus valide',
    sourceDeleted:
      'La source a été supprimée, cette synchronisation n’est donc plus valide',
    nothingChanged: 'Rien n’a été modifié. Relancez la synchronisation.',
    interruptedTitle: 'L’écriture de « {{name}} » a été interrompue',
    interruptedDescription:
      'Éléments écrits : {{value}}. Ils sont conservés et ne seront pas créés deux fois. Relancez une synchronisation depuis la liste des sources si nécessaire.',
    toastFinished: 'Synchronisation de « {{name}} » terminée',
    toastErrors: 'Synchronisation de « {{name}} » terminée avec des erreurs',
    toastPartial: 'Synchronisation de « {{name}} » partiellement réussie',
    viewDetails: 'Voir les détails',
  },
  review: {
    description:
      'Utilisateurs en double : {{value}}. Choisissez une action pour chacun ; par défaut, ils sont ignorés cette fois.',
    bulkHint:
      '« Associer en lot » s’applique uniquement aux comptes ayant la même adresse e-mail.',
    namesHint:
      'Vérifiez les utilisateurs dont le nom diffère avant de les associer en lot.',
    source: 'Données de la source',
    existing: 'Données existantes',
    reason: 'Raison',
    action: 'Traitement',
    noName: 'Aucun nom dans la source',
    noNameReason:
      'La source ne fournit pas de nom confirmant qu’il s’agit de la même personne',
    nameDiffers:
      'Les noms diffèrent. Vérifiez qu’il s’agit de la même personne.',
    shared: 'Plusieurs utilisateurs de la source correspondent à ce compte',
    disabled: 'Désactivé',
    match: {
      username: 'Même nom d’utilisateur',
      email: 'Même adresse e-mail',
      both: 'Même nom d’utilisateur et même adresse e-mail',
      split:
        'Le nom d’utilisateur et l’adresse e-mail correspondent à deux comptes différents',
    },
    blocked: {
      deleted: 'Un compte supprimé ne peut pas être associé',
      service: 'Un compte de service ne peut pas être associé',
      unrestricted:
        'Un compte d’administrateur système ne peut pas être associé',
      linkedOther: 'Déjà associé à un autre utilisateur de cette source',
    },
    filter: {
      label: 'Filtrer les doublons',
      all: 'Tous les doublons',
      manual: 'Choix individuel requis',
      chosen: 'Action choisie',
    },
    linkInBulk: 'Associer en lot',
    linkedInBulk: 'Utilisateurs à associer : {{value}}',
    ignoreAll: 'Toujours tout ignorer',
    ignoredAll: 'Utilisateurs à toujours ignorer : {{value}}',
  },
  departments: {
    description:
      'Services dont le nom est déjà pris : {{value}}. Choisissez une action pour chacun ; par défaut, ils sont ignorés cette fois. Les services situés sous un service ignoré ne sont pas synchronisés, mais ses utilisateurs le sont.',
    bulkHint:
      '« Tout renommer » ne concerne pas les services synchronisés par d’autres sources.',
    source: 'Service dans la source',
    existing: 'Service existant portant ce nom',
    hint: 'Les services en gris n’ont pas de conflit. Ils indiquent seulement où se trouvent les autres.',
    syncedBy: 'Synchronisé par « {{name}} »',
    syncedBefore: 'Synchronisé auparavant par cette source',
    renameInBulk: 'Tout renommer',
    renamedInBulk: 'Services existants ayant reçu un nouveau nom : {{value}}',
    ignoredAll: 'Services définis comme toujours ignorés : {{value}}',
    fate: {
      synced: 'Synchronisé',
      once: 'Non synchronisé cette fois',
      always: 'Jamais synchronisé',
    },
    newName: 'Nouveau nom du service existant « {{name}} »',
    newNamePlaceholder: 'Nouveau nom du service existant',
    problem: {
      empty: 'Saisissez un nouveau nom.',
      slash: 'Le nom ne peut pas contenir « / ».',
      long: 'Utilisez 100 caractères au maximum.',
      same: 'Utilisez un nom différent de celui du service dans la source.',
      taken: 'Un service porte déjà ce nom au même endroit.',
    },
  },
  action: {
    of: 'Action pour « {{name}} »',
    link: 'Associer à un compte existant',
    linkBy: {
      username: 'Associer par nom d’utilisateur',
      email: 'Associer par adresse e-mail',
      both: 'Associer par nom d’utilisateur et adresse e-mail',
    },
    linkTaken: 'Déjà choisi pour un autre utilisateur',
    linkDisabled:
      'Reste désactivé. Activez-le pour permettre la connexion et la mise à jour.',
    linkKept: 'Le nom et l’adresse e-mail restent mis à jour par « {{name}} »',
    linkTakenOver:
      'Le nom et l’adresse e-mail seront mis à jour par « {{name}} »',
    create: 'Créer un compte',
    createWithoutUsername:
      'Le nom d’utilisateur est déjà pris, le nouveau compte n’en aura donc pas',
    createWithoutEmail:
      'L’adresse e-mail est déjà prise ; le nouveau compte reçoit une adresse provisoire qui ne peut pas recevoir de messages',
    createWithoutBoth:
      'Le nom d’utilisateur et l’adresse e-mail sont déjà pris. Le nom d’utilisateur reste vide et l’adresse est provisoire.',
    ignoreOnce: 'Ignorer cette fois',
    ignoreOnceNote:
      'Non écrit maintenant. La prochaine synchronisation redemandera.',
    ignoreAlways: 'Toujours ignorer',
    ignoreAlwaysNote: 'Les synchronisations suivantes l’ignorent sans demander',
    rename: 'Renommer l’existant',
    renameNote:
      'Le service est synchronisé. Le service existant reçoit un nouveau nom et conserve ses membres et ses autorisations.',
    renameBlocked:
      'Synchronisé par « {{name}} », il ne peut pas être renommé. Pour conserver les deux, définissez un service parent pour l’une des sources.',
    departmentOnce:
      'Ni ce service ni ceux situés en dessous ne sont synchronisés cette fois. La prochaine synchronisation redemandera.',
    departmentAlways:
      'Ni ce service ni ceux situés en dessous ne seront synchronisés, maintenant ou plus tard',
    stayOnce:
      'Conserve son nom et sa position cette fois. Les nouveaux services en dessous ne sont pas synchronisés. La prochaine synchronisation redemandera.',
    stayAlways:
      'Conserve toujours son nom et sa position. Les nouveaux services en dessous ne sont pas synchronisés.',
  },
  preview: {
    willWrite: 'Éléments à écrire : {{value}} ({{summary}}).',
    willSkip: 'Éléments non écrits : {{value}} ({{summary}}).',
    onlyAlways:
      'Rien à écrire. Confirmez pour enregistrer les éléments toujours ignorés.',
    nothing: 'Rien à écrire. Confirmez pour terminer cette synchronisation.',
    outdated:
      'L’aperçu a été mis à jour dans un autre onglet. Vérifiez-le de nouveau.',
  },
  done: {
    finished: 'Synchronisation terminée',
    withErrors: 'Synchronisation terminée. Éléments en erreur : {{value}}',
    upToDate: 'Tout est à jour',
    onlyReminders: 'Rien à écrire. Rappels : {{value}}',
    written: 'Les modifications de « {{name}} » ont été écrites.',
    same: 'Ce système correspond à « {{name}} ».',
    nothingWritten: 'Rien n’a été écrit.',
    savedAlways:
      'Rien n’a été écrit. Les éléments toujours ignorés ont été enregistrés.',
    errorsHint:
      'Ces éléments n’ont pas été écrits. Corrigez-les selon les remarques, puis synchronisez de nouveau.',
    ignoredHint:
      'Ignorés cette fois. La prochaine synchronisation redemandera.',
    remindersHint:
      'Non modifiés par cette synchronisation. Vérifiez s’il faut les désactiver, les activer ou les supprimer.',
    more: 'Autres éléments dans « Voir les détails » : {{value}}',
    departmentsNotWritten: 'Services non écrits',
    departmentsNotWrittenHint:
      'Comptes écrits sans leurs services : {{value}}. Corrigez le problème indiqué, puis synchronisez de nouveau.',
  },
  records: {
    columns: {
      time: 'Date',
      source: 'Source',
      result: 'Résultat',
      outcome: 'Bilan',
      actor: 'Lancée par',
    },
    moreOf: 'Actions pour la synchronisation du {{time}}',
    allSources: 'Toutes les sources',
    unknownSource: 'Source inconnue',
    allResults: 'Tous les résultats',
    deleted: 'Supprimée',
    unchanged: 'Aucune modification',
    nothingWritten: 'Rien n’a été écrit',
    incomplete: 'L’écriture n’est pas terminée',
    incompleteHint:
      'Ce qui a été écrit est conservé et ne sera pas créé deux fois.',
    emptyTitle: 'Aucune synchronisation',
    emptyDescription:
      'Les synchronisations lancées depuis « Sources » sont répertoriées ici.',
    noMatch: 'Aucune synchronisation correspondante',
    noMatchHint: 'Essayez une autre source ou un autre résultat.',
  },
  record: {
    title: 'Détails de la synchronisation',
    finished: 'Terminée le',
    read: 'Lus',
    usersRead: 'Utilisateurs : {{value}}',
    departmentsRead: 'Services : {{value}}',
    gone: 'Cette synchronisation n’existe plus.',
    failed: 'La synchronisation n’a pas pu être chargée.',
  },
  tree: {
    name: 'Services après la synchronisation',
    change: 'Modification',
    hint: 'Affichés selon leur organisation après la synchronisation. Les services en gris ne changent pas.',
    hintRecord:
      'Affichés selon leur organisation. Les services en gris n’ont pas changé.',
    showAll: 'Afficher les services inchangés ({{value}})',
    showChanged: 'Afficher uniquement les modifications',
    renamed: 'Renommé',
    moved: 'Déplacé',
    was: 'Ancien nom : {{name}}',
    wasUnder: 'Auparavant sous : {{name}}',
    top: 'premier niveau',
    renames:
      'Service existant « {{name}} » (membres : {{value}}), renommé car il porte le même nom',
    renamedBefore: 'Ancien nom : {{name}} (renommé car il portait le même nom)',
    container: 'Tous les services de cette source sont placés sous celui-ci',
  },
  item: {
    name: 'Nom',
    outcome: 'Action effectuée',
    expected: 'Action prévue',
    notes: 'Remarques',
    users: 'Utilisateurs',
    total: 'Total : {{count}}',
    search: 'Rechercher un nom, un nom d’utilisateur ou une adresse e-mail',
    empty: 'Aucune modification',
    noMatch: 'Aucun résultat',
    noMatchHint: 'Essayez un autre mot-clé ou filtre.',
    department: 'Service',
    departments: 'Services',
  },
  outcome: {
    all: 'Toutes les actions',
    create: 'Créé',
    link: 'Associé',
    update: 'Mis à jour',
    error: 'Erreur',
    ignore: 'Ignoré',
    reminder: 'Rappel',
    count: '{{outcome}} {{value}}',
    option: '{{outcome}} ({{value}})',
    separator: ', ',
  },
  change: {
    account: 'Associé au compte « {{to}} »',
    name: 'Nom : {{from}} → {{to}}',
    email: 'Adresse e-mail : {{from}} → {{to}}',
    none: 'vide',
    placeholder: 'adresse provisoire',
    primaryDepartment: 'Service principal : {{from}} → {{to}}',
    primaryDepartmentAdded: 'Service principal : {{to}}',
    primaryDepartmentEnded: 'Service principal : {{from}} → aucun',
    departmentAdded: 'Service supplémentaire : {{to}}',
    departmentEnded: 'Ne fait plus partie de : {{from}}',
  },
  note: {
    PERMISSION_SET_MISSING:
      'L’ensemble d’autorisations des nouveaux comptes n’existe pas. Modifiez-le dans Authentification.',
    CHANGED_SINCE_REVIEW:
      'Modifié après la vérification. La prochaine synchronisation le traitera de nouveau.',
    WRITE_FAILED: 'L’écriture a échoué. Synchronisez de nouveau.',
    IGNORED_ONCE:
      'Ignoré cette fois. La prochaine synchronisation redemandera.',
    IGNORED_ALWAYS:
      'Toujours ignoré. Rétablissez-le dans les paramètres de la source.',
    CREATE_DISABLED:
      '« Créer des comptes pour les nouveaux utilisateurs » est désactivé pour cette source',
    SOURCE_DISABLED:
      'Désactivé dans la source, mais peut toujours se connecter à ce système',
    SOURCE_MISSING: 'Introuvable dans la source. Conservé dans ce système.',
    LOCAL_DISABLED: 'Désactivé dans ce système. Non mis à jour.',
    LOCAL_DELETED: 'Supprimé dans ce système. Non recréé.',
    LINKED_AUTO: {
      both: 'Associé automatiquement : même nom d’utilisateur et même adresse e-mail',
      email: 'Associé automatiquement : même adresse e-mail',
      username: 'Associé automatiquement : même nom d’utilisateur',
    },
    LINKED_DISABLED:
      'Ce compte est désactivé. Activez-le pour permettre la connexion et la mise à jour du profil.',
    PROFILE_KEPT:
      'Le nom et l’adresse e-mail restent mis à jour par « {{sourceName}} »',
    PROFILE_TAKEN:
      'Le nom et l’adresse e-mail sont désormais mis à jour par « {{sourceName}} »',
    USERNAME_EMPTY: {
      taken: 'Nom d’utilisateur laissé vide : déjà pris',
      shared:
        'Nom d’utilisateur laissé vide : identique à celui d’un autre nouvel utilisateur',
      invalid: 'Nom d’utilisateur laissé vide : non conforme aux règles',
    },
    EMAIL_MISSING:
      'La source ne fournit pas d’adresse e-mail. Une adresse provisoire est utilisée.',
    EMAIL_TAKEN:
      'L’adresse e-mail est déjà prise. Une adresse provisoire est utilisée.',
    EMAIL_SHARED:
      'Même adresse e-mail que « {{names}} » dans la source. Une adresse provisoire est utilisée.',
    EMAIL_KEPT:
      'La nouvelle adresse e-mail est utilisée par un autre compte. L’adresse actuelle est conservée.',
    DEPARTMENT_NAME_INVALID:
      'Le nom du service est trop long ou en double. Modifiez-le dans la source.',
    REPORTING_CYCLE:
      'Les liens hiérarchiques forment une boucle, aucun service n’est donc écrit : {{people}}',
    DEPARTMENT_RENAMED:
      'Le service existant portant ce nom est renommé « {{newName}} »',
    DEPARTMENT_MOVED_BACK:
      'Déplacé dans ce système. Rétabli à la position définie par la source.',
    DEPARTMENT_STAY: 'Conserve son nom et sa position',
    DEPARTMENT_SKIPPED:
      'Le service « {{departments}} » n’est pas synchronisé. Seul le compte l’est.',
    DEPARTMENT_RECREATED:
      'Supprimé dans ce système, mais toujours présent dans la source',
    DEPARTMENT_NAME_CONVERTED: '« / » dans le nom a été converti en « ／ »',
    PARENT_SKIPPED:
      'Non synchronisé, car le service parent « {{name}} » ne l’est pas',
    MEMBERSHIP_NOT_WRITTEN:
      'Le compte a été écrit, mais pas le service. Synchronisez de nouveau.',
    MEMBERSHIP_KEPT:
      '{{departments}} est conservé comme service supplémentaire',
    LEADER_VACANT: '{{departments}} n’aura plus de responsable',
    PROFILE_KEPT_WITH_DEPARTMENT:
      'Le nom, l’adresse e-mail et le service principal restent mis à jour par « {{sourceName}} »',
    PROFILE_TAKEN_WITH_DEPARTMENT:
      'Le nom, l’adresse e-mail et le service principal sont désormais mis à jour par « {{sourceName}} »',
  },
  errors: {
    failed: 'Une erreur s’est produite. Réessayez.',
    denied:
      'Vous n’avez pas l’autorisation de gérer la synchronisation des utilisateurs.',
    invalid:
      'Certains paramètres ne sont pas valides. Vérifiez-les et réessayez.',
    tooLarge:
      'La requête dépasse la taille autorisée par le serveur. Demandez à un administrateur d’augmenter la limite ou réduisez l’étendue.',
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
