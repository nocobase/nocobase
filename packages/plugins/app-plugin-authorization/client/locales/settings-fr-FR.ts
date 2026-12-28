import type { LocaleResource } from '@nocobase/i18n';

import type settingsEnUS from './settings-en-US.js';

const settings: LocaleResource<typeof settingsEnUS> = {
  permissionManagement: 'Rôles et autorisations',
  refresh: 'Actualiser',
  permissionManagementDescription:
    'Définissez, pour chaque rôle, les pages accessibles, les actions possibles et les données visibles.',
  rolesDescription:
    'Choisissez les pages et les actions accessibles à chaque rôle.',
  createRoleAction: 'Créer',
  deleteRole: 'Supprimer le rôle',
  deleteRoleHint:
    'Supprimer le rôle « {{name}} » ? Les membres perdront les autorisations accordées uniquement par ce rôle.',
  roleKeyHint:
    'L’identifiant du rôle ne peut plus être modifié après la création.',
  editRole: 'Modifier le rôle',
  dataRules: 'Règles de données',
  chooseRecords: 'Sélectionner des enregistrements précis',
  recordsRequired: 'Sélectionnez au moins un enregistrement.',
  noRecords: 'Aucun enregistrement disponible',
  moreRecords: 'Charger plus d’enregistrements',
  wideDefault:
    'L’accès par défaut à {{name}} couvre tous les enregistrements. Un périmètre de rôle plus étroit ne réduit pas cet accès. Pour le limiter, utilisez une règle de restriction.',
  wideRoleDefault:
    'L’accès par défaut couvre tous les enregistrements pour cette action. Un périmètre de rôle plus étroit ne réduit pas l’accès.',
  dataRulesDescription:
    'L’accès par défaut, les périmètres des rôles et les partages s’additionnent, puis les enregistrements restreints sont exclus. Les actions nécessitent toujours leurs propres autorisations.',
  noDataRules: 'Aucune règle de données n’est installée dans cette application',
  listChanged: 'La liste a changé. Réessayez.',
  defaultAccess: {
    title: 'Accès par défaut',
    scopeHint:
      'Toute personne autorisée à effectuer une action accède aussi aux enregistrements choisis ici pour cette action.',
    kindBusiness: 'opérations métier',
    kindTable: 'table de données',
    kindLabel: '{{title}} ({{kind}})',
    keyFromName: 'Rempli d’après le nom de la règle. Vous pouvez le modifier.',
    keyFromResource: 'Rempli d’après l’objet métier. Vous pouvez le modifier.',
    noResourcesShort: 'Aucun objet configurable disponible',
    scopeInvalid:
      'Choisissez un périmètre de données valide ou complétez ses conditions de filtre.',
    deleteChanged:
      'Cette règle a été modifiée ou retirée. La liste a été actualisée ; vérifiez la règle avant de la supprimer.',
    filterDescription:
      'Appliquez les conditions à la règle, puis enregistrez-la pour qu’elles prennent effet.',
    fieldLabels: {
      name: 'Nom',
      id: 'ID',
    },
    delete: 'Supprimer',
    description:
      'Étend l’accès aux données des utilisateurs autorisés à effectuer l’action. Il s’ajoute aux périmètres accordés par les rôles et reste soumis aux règles de restriction.',
    new: 'Nouveau périmètre par défaut',
    edit: 'Détails du périmètre par défaut',
    resource: 'Objet métier',
    chooseResource: 'Choisir un objet métier',
    scopesAfterResource:
      'Choisissez un objet métier pour définir le périmètre de données de chaque action.',
    action: 'Action',
    scope: 'Périmètre de données',
    scopes: 'Actions et périmètres de données',
    none: 'Aucun périmètre par défaut',
    all: 'Tous les enregistrements',
    custom: 'Filtre personnalisé',
    records: 'Enregistrements sélectionnés ({{count}})',
    retained: 'Conserver la configuration existante',
    search: 'Rechercher un objet métier ou un identifiant',
    noResources:
      'Tous les objets métier disponibles ont déjà une règle par défaut, ou aucun objet configurable n’est déclaré.',
    unsupported:
      'Cette règle contient une configuration absente du catalogue actuel des plugins. Elle est conservée et affichée en lecture seule.',
    changed:
      'Cette règle a été modifiée ou retirée pendant votre saisie. Rechargez-la avant d’enregistrer. Vos modifications n’ont pas été enregistrées.',
    duplicate:
      'Cet identifiant ou cet objet métier a déjà une règle par défaut. Utilisez un autre identifiant ou modifiez la règle existante.',
    invalid:
      'La configuration n’est pas acceptée. Vérifiez l’objet métier, l’action et le périmètre de données.',
    keyRequired:
      'Saisissez un identifiant autre que options, subjects ou records.',
    resourceRequired: 'Choisissez un objet métier.',
    reload: 'Recharger la règle',
    saved: 'Périmètre par défaut « {{name}} » enregistré',
    deleted: 'Périmètre par défaut « {{name}} » supprimé',
    deleteTitle: 'Supprimer le périmètre par défaut « {{name}} » ?',
    deleteHint:
      'L’accès de base fourni par cette règle est supprimé. Les autorisations des rôles et les autres règles sont conservées. Cette action est irréversible.',
    back: 'Retour aux périmètres par défaut',
    open: 'Voir / modifier',
    emptyTitle: 'Aucun accès par défaut pour le moment',
    emptyHint:
      'Ajoutez-en un pour que toute personne autorisée à une opération accède aux enregistrements choisis.',
  },
  sharingRules: {
    title: 'Règles de partage',
    description:
      'Donnez à certaines personnes l’accès à certains enregistrements, en plus de ce que leurs rôles autorisent. Une règle de partage ne partage jamais tous les enregistrements.',
    new: 'Nouvelle règle de partage',
    edit: 'Règle de partage',
    search: 'Rechercher une règle, un objet ou une personne',
    rule: 'Règle',
    sentenceHeader: 'En une phrase',
    sentence: 'Partager {{resource}} ({{scopes}}) avec {{subjects}}',
    none: 'Non partagé',
    nobody: 'personne pour l’instant',
    name: 'Nom de la règle',
    namePlaceholder:
      'Par exemple « Les responsables commerciaux voient les clients de l’équipe »',
    scope: 'Enregistrements partagés',
    scopeHint:
      'Choisissez les actions à partager et, pour chacune, les enregistrements concernés. Pour ignorer une action, laissez-la sur « Non partagé ».',
    subjects: 'Partagé avec',
    subjectsRequired: 'Choisissez au moins une personne, un rôle ou un groupe.',
    reason: 'Motif (facultatif)',
    reasonPlaceholder:
      'Pourquoi ces personnes ont besoin de ces enregistrements',
    noResources: 'Aucun objet métier ne peut être partagé',
    saved: 'Règle de partage « {{name}} » enregistrée',
    deleted: 'Règle de partage « {{name}} » supprimée',
    deleteTitle: 'Supprimer la règle de partage « {{name}} » ?',
    deleteHint:
      'Les personnes concernées perdent l’accès aux enregistrements partagés, sauf si un rôle ou une autre règle le leur donne encore. Cette action est irréversible.',
    changed:
      'Cette règle a été modifiée ou retirée pendant votre saisie. Rechargez-la avant d’enregistrer. Vos modifications n’ont pas été enregistrées.',
    duplicate: 'Cet identifiant est déjà utilisé. Choisissez-en un autre.',
    emptyTitle: 'Aucune règle de partage pour le moment',
    emptyHint:
      'Ajoutez-en une pour donner à certaines personnes des enregistrements que leurs rôles ne couvrent pas.',
  },
  restrictionRules: {
    title: 'Règles de restriction',
    description:
      'Fixez l’accès maximal de certaines personnes, quoi que leur accordent leurs rôles et les autres règles.',
    new: 'Nouvelle règle de restriction',
    edit: 'Règle de restriction',
    search: 'Rechercher une règle, un objet ou une personne',
    rule: 'Règle',
    sentenceHeader: 'En une phrase',
    sentence: 'Accès maximal de {{subjects}} à {{resource}} : {{scopes}}',
    none: 'Aucune limite',
    nobody: 'personne pour l’instant',
    name: 'Nom de la règle',
    namePlaceholder:
      'Par exemple « Les stagiaires ne voient pas les contrats archivés »',
    scope: 'Accès maintenu',
    scopeHint:
      'Choisissez ce que chaque action peut encore atteindre. Tout le reste est refusé, même si un rôle ou une autre règle l’autorise.',
    subjects: 'S’applique à',
    subjectsRequired: 'Choisissez au moins une personne, un rôle ou un groupe.',
    reason: 'Motif (facultatif)',
    reasonPlaceholder: 'Pourquoi l’accès de ces personnes est limité',
    noResources: 'Aucun objet métier ne peut être restreint',
    saved: 'Règle de restriction « {{name}} » enregistrée',
    deleted: 'Règle de restriction « {{name}} » supprimée',
    deleteTitle: 'Supprimer la règle de restriction « {{name}} » ?',
    deleteHint:
      'Les personnes concernées retrouvent tout l’accès accordé par leurs rôles et les autres règles. Cette action est irréversible.',
    changed:
      'Cette règle a été modifiée ou retirée pendant votre saisie. Rechargez-la avant d’enregistrer. Vos modifications n’ont pas été enregistrées.',
    duplicate: 'Cet identifiant est déjà utilisé. Choisissez-en un autre.',
    emptyTitle: 'Aucune règle de restriction pour le moment',
    emptyHint:
      'Ajoutez-en une pour limiter les enregistrements accessibles à certaines personnes.',
  },
  permissionCheck: {
    key: {
      title: 'Clé API',
      step: 'La clé',
      disabled:
        'Cette clé est désactivée : toute requête qui l’utilise est refusée.',
      expired: 'Cette clé a expiré : toute requête qui l’utilise est refusée.',
      unbounded:
        'La clé peut faire tout ce que les rôles de son titulaire autorisent, sauf accéder aux pages.',
      bounded:
        'Actions autorisées par la clé : {{count}}. Elle n’atteint que ce que les rôles de son titulaire et les règles de données autorisent aussi.',
      personless:
        'Elle ne représente personne : l’accès par défaut et les règles de partage définis par rapport à « moi » ne lui ajoutent aucun enregistrement. Les règles de restriction s’appliquent toujours.',
      objects: '{{business}} : limité aux enregistrements choisis ({{count}}).',
      stepUnbounded:
        'La clé ne restreint rien : les rôles de son titulaire décident.',
      stepMissing: 'La clé ne comprend pas cette action, qui est donc refusée.',
      stepHumanOnly:
        'Seule une personne peut effectuer cette action : aucune clé ne le peut, quel que soit son contenu.',
      stepSkipped:
        'Non vérifié : la clé a refusé l’action avant la lecture des rôles et des règles de données.',
      stepCovers: 'La clé comprend cette action.',
      configured: 'Configuré pour {{scope}} : {{records}}.',
      reached: 'Accessibles actuellement : {{records}}.',
      recordsFailed:
        'Impossible de déterminer lesquels de ces enregistrements sont accessibles actuellement. Réessayez.',
      leftOut:
        'Exclus par les rôles et les règles de données ci-dessous : {{records}}.',
      intersection:
        'Les enregistrements accessibles sont ceux que permettent à la fois la clé, les rôles et les règles de données ci-dessous.',
      allRecords: 'tous les enregistrements',
      noRecords: 'aucun enregistrement',
      roles: 'Rôles du titulaire de la clé',
      unrestricted:
        'Le titulaire de la clé a un rôle sans restriction ; la clé reste limitée à ce qu’elle comprend.',
      noRoles: 'Le titulaire de la clé n’a aucun rôle.',
      ownSet: 'le jeu d’autorisations propre à la clé',
      ownSetTitle: 'Jeu d’autorisations propre à la clé',
      ownSetHint:
        'La clé obtient son accès par un jeu d’autorisations créé avec elle. Ce n’est pas un rôle et il n’apparaît pas dans la liste des rôles.',
      stepRoleNone: 'Aucun rôle du titulaire de la clé ne l’autorise.',
      chosen: 'enregistrements choisis ({{count}}) : {{ids}}',
    },
    subjectKind: 'Qui',
    member: 'Un membre',
    title: 'Vérification des autorisations',
    description:
      'Vérifiez ce qu’un membre ou une clé API peut faire, et si la configuration des autorisations est cohérente.',
    user: 'Utilisateur',
    searchUser: 'Rechercher un utilisateur par nom ou e-mail',
    noUsers: 'Aucun utilisateur ne correspond',
    changeUser: 'Choisir un autre utilisateur',
    pickUser: 'Choisissez un utilisateur pour voir ses autorisations.',
    mode: 'Éléments à vérifier',
    all: 'Toutes les autorisations',
    one: 'Vérifier une page ou une action',
    roles: 'Rôles',
    noRoles: 'Cet utilisateur n’a aucun rôle',
    unrestricted:
      'Cet utilisateur a un rôle sans restriction : toutes les vérifications réussissent.',
    withinScope: 'Dans un périmètre de données',
    scopeTitle: 'Enregistrements accessibles',
    scopeConditions: 'Conditions :',
    fromRoles: 'via {{roles}}',
    object: 'Objet',
    chooseObject: 'Choisir un objet',
    action: 'Action',
    chooseAction: 'Choisir une action',
    can: '« {{action}} » autorisé sur {{object}}',
    canWithin:
      '« {{action}} » autorisé sur {{object}}, dans un périmètre de données',
    cannot: '« {{action}} » non autorisé sur {{object}}',
    stepRole: 'Rôles',
    stepRoleBy: 'Autorisé par',
    openRole: 'Ouvrir ce rôle',
    stepRoleNone: 'Aucun rôle de cet utilisateur ne l’autorise.',
    step: {
      defaultAccess: 'L’accès par défaut ajoute',
      sharingRules: 'Les règles de partage ajoutent',
      restrictionRules: 'Les règles de restriction limitent',
    },
    noRules: 'Aucune règle ne s’applique',
    notInstalled: 'Non installé dans cette application.',
    view: 'Éléments à afficher',
    checkAccess: 'Vérifier l’accès',
    pickKey: 'Choisissez une clé pour voir ce qu’elle peut faire.',
    summary: 'Autorisations par onglet',
    allowedCount: 'autorisés',
    overviewHint:
      'Ce qui est autorisé actuellement, selon la décision du serveur, présenté comme dans l’éditeur de rôles. En lecture seule : les modifications se font dans « Rôles ».',
    fromOther: 'Autorisé',
    scopeOf: '{{action}} : dans un périmètre de données',
    why: 'Pourquoi ?',
    openPage: 'Ouvrir la page',
    canOpen: 'Peut ouvrir « {{object}} »',
    cannotOpen: 'Ne peut pas ouvrir « {{object}} »',
    stepUnrestricted: 'Un rôle sans restriction autorise tout.',
    stepScope: 'Périmètre de données',
    pageNoScope:
      'Une page s’ouvre ou non ; les périmètres de données concernent les actions qu’elle utilise.',
    switchNoScope:
      'Cette action est autorisée ou refusée en bloc ; elle n’a pas de périmètre de données.',
    denial: {
      noGrant: 'Aucun rôle ne l’accorde.',
      humanOnly: 'Seule une personne peut le faire, jamais une clé API.',
      noRecords:
        'Un rôle l’accorde, mais son périmètre de données ne couvre aucun enregistrement.',
      keyDisabled: 'La clé est désactivée.',
      keyExpired: 'La clé a expiré.',
      keyScope: 'La clé ne comprend pas cette action.',
      unknown: 'Cet objet ne propose plus cette action.',
      other: 'Refusé. La vue technique de débogage en donne les raisons.',
    },
    layer: {
      role: 'Périmètre du rôle :',
      defaultAccess: 'Accès par défaut :',
      sharingRules: 'Règles de partage :',
      restrictionRules: 'Règles de restriction :',
      keyScope: 'Limite de la clé API :',
      none: 'aucun',
    },
    consistency: {
      title: 'Pages et actions',
      count: 'À vérifier : {{count}}',
      fine: 'Cohérent',
      none: 'Chaque page accessible peut afficher ses données, et chaque action autorisée se trouve sur une page accessible.',
      emptyPage:
        '« {{page}} » s’ouvre, mais « {{object}} · {{action}} » est désactivé : la page reste vide ou répond 403.',
      unreachable:
        'Des actions sont activées pour « {{object}} », mais aucune des pages qui l’utilisent ne s’ouvre ({{pages}}) : elles ne fonctionnent que par l’API.',
    },
    editor: {
      objectsHint:
        'Les actions cochées sont autorisées actuellement. « Pourquoi ? » montre les rôles et les règles de données qui l’expliquent.',
      missingPage:
        'Accès impossible à {{pages}} : ces actions ne fonctionnent que par d’autres pages ou par l’API.',
      settingsVisible: 'Visible dans les paramètres système : {{pages}}.',
      settingsNoneVisible:
        'Aucune page n’est visible dans les paramètres système.',
      pageOpens: 'Cette page est accessible',
      pageClosed: 'Cette page n’est pas accessible',
      pageNotOpen:
        'Des actions sont activées, mais la page n’est pas accessible.',
      pageMissingView:
        'La page s’ouvre, mais reste vide faute d’autorisation de voir son contenu.',
    },
    lowLevel: {
      title: 'Vue technique de débogage',
      hint: 'Pour les ingénieurs : les tables de données sous-jacentes et les conditions appliquées par la couche de base de données.',
      none: 'Aucune table de données déclarée',
      unrestricted: 'rôle sans restriction',
      everything: 'tous les enregistrements et tous les champs',
    },
    health: {
      title: 'État de la configuration',
      issues: 'À vérifier : {{count}}',
      fine: 'La configuration est cohérente : rien à corriger.',
      storedGrants: 'Autorisations enregistrées devenues sans effet',
      storedGrantsHint:
        'Un rôle les contient encore, mais ce qu’elles désignent a changé ou n’existe plus : elles n’accordent rien. Ouvrez le rôle pour les retirer.',
      grants: 'accorde {{object}} · {{action}}',
      writeGrant:
        'contient une autorisation d’écriture devenue sans effet sur {{field}}',
      hidden: 'Ressources absentes de tous les onglets',
      hiddenHint:
        'Elles sont déclarées avec des actions, mais aucun onglet de l’éditeur de rôles ne les affiche : elles ne peuvent donc pas y être accordées à un rôle.',
      untitled: 'Pages désignées par leur chemin',
      untitledHint:
        'La route de ces pages n’a pas de titre, l’éditeur de rôles affiche donc leur chemin. Donnez à la route un titre de navigation ou de fil d’Ariane.',
      none: 'Rien à signaler',
      problems: {
        unknownAction: 'L’application ne propose plus cette action.',
        invalidPolicy:
          'Les paramètres enregistrés ne conviennent plus à cette action.',
        invalidWriteGrant:
          'Elle porte sur un champ ou une relation non modifiable.',
      },
    },
    grantProblems: {
      unknownAction: 'Action inconnue : {{action}}',
      unknownScope: 'Périmètre de données inconnu : {{scope}}',
      invalidScope: 'Valeur non valide pour le périmètre de données {{scope}}',
      scopeNotOffered:
        'Le périmètre de données {{scope}} ne propose pas {{selection}}',
      duplicateScope: 'Le périmètre de données {{scope}} est défini deux fois',
      invalidPolicy: 'Les paramètres enregistrés ne sont pas valides',
      unregisteredType:
        'Le périmètre de données {{scope}} porte sur le type de ressource {{resourceType}}, qui n’est pas déclaré',
      noRecordAccess:
        'Le périmètre de données {{scope}} porte sur le type de ressource {{resourceType}}, qui ne prend pas en charge les périmètres de données',
      fieldNotWritable:
        '« {{field}} » n’est pas un champ scalaire modifiable de « {{collection}} »',
      relationNotFound:
        '« {{collection}} » n’a pas de relation « {{relation}} »',
      relationTargetNotFound:
        'La cible « {{target}} » de la relation « {{relation}} » n’existe pas',
      throughNotSupported:
        'through exige une relation belongsToMany, ce que « {{relation}} » n’est pas',
      throughNotFound:
        'La table intermédiaire « {{through}} » de la relation « {{relation}} » n’existe pas',
    },
    reasons: {
      granted: '{{source}} autorise {{target}}.',
      unrestricted: 'L’accès sans restriction autorise {{target}}.',
      noGrant: 'Aucune autorisation ne permet {{target}}.',
      grantInvalid:
        '{{source}} accorde {{target}}, mais cette autorisation est devenue sans effet.',
      fieldNotAllowed:
        'Au moins un champ d’entrée, de sortie, de filtre, de tri ou de regroupement n’est pas autorisé.',
      unknownField: '{{target}} demande un champ qui n’est pas déclaré.',
      noRecordAccess: 'Aucun périmètre de données n’autorise cette action.',
      emptyRecordAccess:
        'Le périmètre de données ne couvre aucun enregistrement.',
      databaseUnavailable:
        'Les autorisations de base de données sont installées sans connexion à une base.',
      userRequired: 'Le périmètre de données dépend d’un utilisateur connecté.',
    },
  },
  ruleSubjects: {
    appliesTo: 'S’applique à',
    preview: 'Aperçu',
    addSubject: 'Ajouter',
    removeSubject: 'Retirer {{name}}',
    addSubjectTitle: 'Ajouter des personnes',
    addSubjectDescription: 'Choisissez une ou plusieurs options : {{types}}.',
    subjectType: 'Catégorie',
    searchSubjects: 'Rechercher',
    noSubjects: 'Aucune correspondance',
    required: 'Obligatoire',
    coversEveryone:
      'Inclut toutes les personnes qui peuvent se connecter, y compris celles ajoutées plus tard.',
    coversEveryoneAndOthers:
      '« {{name}} » inclut déjà les autres éléments de cette liste, y compris les personnes ajoutées plus tard. Les autres restent dans la règle et s’appliquent séparément si vous retirez « {{name}} ».',
    coversAny:
      'S’applique à toute personne correspondant à au moins un de ces éléments.',
  },
  unnamedPage: 'Page sans nom ({{path}})',
  keyConflict: 'Cet identifiant de rôle est déjà utilisé.',
  userPermissions: 'Utilisateurs et comptes',
  readUsers: 'Voir les utilisateurs',
  createUsers: 'Créer des utilisateurs',
  updateUsers: 'Modifier des utilisateurs',
  assignRole: 'Attribuer des rôles',
  identityConflict:
    'Cette adresse e-mail ou ce nom d’utilisateur est déjà utilisé.',
  signInAgain: 'Se reconnecter',
  reload: 'Recharger le rôle',
  roles: 'Rôles',
  roleSearch: 'Rechercher un nom de rôle',
  newRole: 'Nouveau rôle',
  roleName: 'Nom du rôle',
  key: 'Identifiant',
  actions: 'Actions',
  actionsFor: 'Actions pour {{name}}',
  clear: 'Effacer les filtres',
  save: 'Enregistrer',
  cancel: 'Annuler',
  saving: 'Enregistrement…',
  confirm: 'Confirmer',
  enable: 'Activer',
  disable: 'Désactiver',
  revokeSessions: 'Révoquer les sessions',
  saved: '« {{name}} » enregistré',
  // Read by role pages ejected before the New role dialog returned; keep until such copies are gone.
  required: 'Renseignez ce champ',
  protected: 'Protégé',
  protectedHint:
    'Ce rôle est protégé. Seules les modifications explicitement autorisées sont possibles.',
  unsaved: 'Modifications non enregistrées',
  discardTitle: 'Abandonner les modifications ?',
  discardHint: 'Vos modifications non enregistrées seront perdues.',
  keepEditing: 'Continuer la modification',
  failed: 'La demande n’a pas abouti. Réessayez.',
  invalidRequest:
    'Certaines valeurs ne sont pas valides. Vérifiez votre saisie ou les filtres, puis réessayez.',
  retry: 'Réessayer',
  loading: 'Chargement',
  loadMore: 'Charger plus ({{shown}} sur {{total}})',
  loadingMore: 'Chargement…',
  denied: 'Vous n’avez pas accès. Contactez un administrateur.',
  missing: 'Cet enregistrement n’existe pas ou a été supprimé.',
  conflict:
    'La demande est en conflit avec les données actuelles. Consultez la dernière version avant de réessayer.',
  sessionEnded: 'Votre session est terminée. Reconnectez-vous.',
  access: 'Accès',
  menuPages: 'Pages du menu',
  otherPages: 'Autres pages',
  permissionReadOnlyHint: 'Ces autorisations sont en lecture seule.',
  noRecordScope: 'Utiliser les règles par défaut',
  permissionFilter: {
    limit: '20 conditions au maximum',
    configure: 'Conditions',
    title: 'Configurer le filtre d’enregistrements',
    description:
      'Appliquez les conditions au rôle, puis enregistrez-le pour qu’elles prennent effet.',
    all: 'Remplir toutes les conditions',
    any: 'Remplir au moins une condition',
    field: 'Champ',
    operator: 'Opérateur',
    valueType: 'Type de valeur',
    value: 'Valeur',
    text: 'Texte',
    number: 'Nombre',
    boolean: 'Oui/Non',
    true: 'Oui',
    false: 'Non',
    add: 'Ajouter une condition',
    remove: 'Retirer',
    cancel: 'Annuler',
    apply: 'Appliquer',
    invalid:
      'Choisissez des champs valides et renseignez toutes les valeurs. Au moins une condition est nécessaire.',
    advanced:
      'Ce filtre contient des conditions avancées. Il est conservé tel quel, sauf si vous choisissez de le reconfigurer.',
    reconfigure: 'Reconfigurer',
    operators: {
      $eq: 'Est égal à',
      $ne: 'Est différent de',
      $includes: 'Contient',
      $gt: 'Supérieur à',
      $gte: 'Au moins',
      $lt: 'Inférieur à',
      $lte: 'Au plus',
      $empty: 'Est vide',
      $notEmpty: 'N’est pas vide',
    },
  },
  copyOfRole: '{{name}} (copie)',
  selectRole: 'Sélectionner un rôle',
  duplicateRole: 'Dupliquer en nouveau rôle',
  rename: 'Renommer',
  renameTitle: 'Renommer le rôle',
  discardChanges: 'Abandonner les modifications',
  unrestrictedRole: 'Toutes les autorisations',
  openPage: 'Autoriser l’accès',
  escalation: {
    roles:
      'Quiconque peut créer ou modifier des rôles peut accorder n’importe quelle autorisation à n’importe quel rôle, y compris le sien. Le serveur ne se limite pas aux autorisations que cette personne détient : accordez cette autorisation uniquement à des administrateurs de confiance.',
    users:
      'Attribuer un rôle donne à l’utilisateur tout ce que ce rôle autorise, y compris pour les rôles d’administrateur. Accordez cette autorisation uniquement à des administrateurs de confiance.',
    deleteUsers:
      'Supprimer un utilisateur supprime définitivement son compte : il ne peut plus se connecter, et cette action est irréversible. Accordez cette autorisation uniquement à des administrateurs de confiance.',
  },
  reviewAndSave: 'Vérifier et enregistrer',
  unsavedRisky:
    'Modifications non enregistrées (avec des autorisations à haut risque)',
  review: {
    extensionRisky: 'Haut risque : {{count}}',
    title: 'Vérifier les modifications',
    description_zero:
      'Vérifiez ces {{count}} modifications avant de les enregistrer. Les membres n’y figurent pas : un ajout ou un retrait prend effet immédiatement.',
    description_one:
      'Vérifiez {{count}} modification avant de l’enregistrer. Les membres n’y figurent pas : un ajout ou un retrait prend effet immédiatement.',
    description_many:
      'Vérifiez ces {{count}} modifications avant de les enregistrer. Les membres n’y figurent pas : un ajout ou un retrait prend effet immédiatement.',
    description_other:
      'Vérifiez ces {{count}} modifications avant de les enregistrer. Les membres n’y figurent pas : un ajout ou un retrait prend effet immédiatement.',
    highRisk_one:
      '{{count}} modification accorde des autorisations à haut risque. Assurez-vous que tous les membres de ce rôle doivent en disposer.',
    highRisk_many:
      '{{count}} modifications accordent des autorisations à haut risque. Assurez-vous que tous les membres de ce rôle doivent en disposer.',
    highRisk_other:
      '{{count}} modifications accordent des autorisations à haut risque. Assurez-vous que tous les membres de ce rôle doivent en disposer.',
    role: 'Rôle',
    lapsedRemoved: 'Autorisation sans effet retirée : {{name}}',
    other: 'Filtres d’enregistrements modifiés',
    tabs: {
      menus: 'Accès aux pages',
      objects: 'Opérations métier',
      settings: 'Paramètres système',
    },
    added: 'Autorisé',
    removed: 'Retiré',
    scope: 'Périmètre modifié',
    ownerAction: '{{owner}} : {{action}}',
    scopeChange: 'De « {{before}} » à « {{after}} »',
    scopeSet: 'Périmètre : {{scope}}',
    scopeFilter: 'Conditions de « {{scope}} » modifiées',
    scopeOf: '{{name}} : {{change}}',
    back: 'Revenir aux modifications',
    confirm: 'Confirmer et enregistrer',
  },
  ruleHints: {
    inEffect:
      'Règles de données en vigueur : {{rules}}. Elles étendent et limitent ce que ce rôle peut voir.',
    defaults: 'Accès par défaut : {{count}}',
    sharing: 'Règles de partage : {{count}}',
    restrictions: 'Règles de restriction : {{count}}',
    wide: 'L’accès par défaut ouvre tous les enregistrements de cette table à chaque rôle qui peut la consulter. Pensez à le restreindre dans « Règles de données ».',
  },
  // Read by role pages ejected before Members became a permission tab.
  roleSections: 'Sections du rôle',
  sectionPermissions: 'Autorisations',
  roleCreated: 'Rôle « {{name}} » créé',
  roleRenamed: 'Rôle renommé en « {{name}} »',
  roleDuplicated: 'Rôle dupliqué sous le nom « {{name}} »',
  roleDeleted: 'Rôle « {{name}} » supprimé',
  members: {
    removeTitle: 'Retirer {{name}} de ce rôle ?',
    removeHint:
      'Ce que seul ce rôle autorisait est perdu immédiatement ; les modifications d’autorisations non enregistrées ne sont pas concernées.',
    checkPermissions: 'Vérifier les autorisations',
    tab: 'Membres',
    empty: 'Ce rôle n’a pas encore de membre',
    member: 'Membre',
    type: 'Type',
    add: 'Ajouter des membres',
    addTitle: 'Ajouter des membres',
    addDescription: 'Chaque personne ajoutée obtient ce rôle immédiatement.',
    search: 'Rechercher par nom',
    noMatches: 'Aucune correspondance',
    alreadyMember: 'Déjà membre',
    addOne: 'Ajouter',
    addMember: 'Ajouter {{name}}',
    added: '{{name}} : ajout effectué',
    remove: 'Retirer',
    removeMember: 'Retirer {{name}}',
    removed: '{{name}} : retrait effectué',
    keepOne: 'Ce rôle doit conserver au moins un membre.',
    onlyTypes: 'Ce rôle ne peut être attribué qu’à : {{types}}.',
    typeNotAllowed: 'Ce rôle ne peut pas être attribué à : {{type}}.',
    immediate:
      'L’ajout et le retrait de membres prennent effet immédiatement, sans incidence sur les modifications d’autorisations non enregistrées.',
  },
  keyPermissions: {
    missing: 'Il vous manque : {{actions}}',
    quick: 'Réglages rapides',
    template: 'Partir d’un modèle…',
    readOnly: 'Lecture seule',
    everything: 'Tout ce que je peux faire',
    clear: 'Effacer',
    hiddenSummary:
      'L’accès aux pages et les actions réservées aux personnes (domaines : {{count}}) ne peuvent pas être accordés aux clés API : ces autorisations sont masquées.',
    hiddenPagesOnly:
      'Les clés API ne peuvent pas accéder aux pages : les autorisations correspondantes sont masquées. Les actions sensibles et à haut risque ne sont jamais sélectionnées automatiquement : activez une par une celles dont la clé a besoin.',
    hiddenShow: 'Afficher les éléments masqués',
    hiddenHide: 'Masquer',
    hiddenPages: 'Accès à toutes les pages',
    selectedRecords: 'Enregistrements sélectionnés',
    recordsChosen: 'Enregistrements choisis : {{count}}',
  },
  permissionEditor: {
    savedScope: 'Périmètre enregistré',
    menusTab: 'Accès aux pages',
    objectsTab: 'Opérations métier',
    settingsTab: 'Paramètres système',
    noMenus: 'Aucune page',
    openView: 'Activer « {{action}} »',
    opensWith: 'Affichée avec « {{action}} »',
    objects: 'Actions',
    search: 'Rechercher un objet ou une action',
    clearSearch: 'Effacer la recherche',
    noResults: 'Aucun objet ni aucune action ne correspond',
    empty:
      'Cette application ne propose pas encore d’actions. Les actions comme « Voir les clients » sont définies lors du développement d’une fonction métier ; elles apparaissent ensuite ici et peuvent être activées avec un périmètre de données.',
    objectColumn: 'Module',
    operationsColumn: 'Actions',
    otherGroup: 'Autres',
    selectObject: 'Toutes les actions sur {{object}}',
    selectGroup: 'Toutes les actions de {{group}}',
    selectAll: 'Toutes les actions',
    quickAllHint: 'Active ou désactive toutes les actions configurables',
    sameAsViewShort: 'Comme « Voir »',
    objectsHint:
      'Cocher une page coche aussi les actions par défaut qui peuvent être activées automatiquement. Les changements d’autorisations ne prennent effet qu’après l’enregistrement. Cliquez sur une étiquette pour ajuster le périmètre de données ; une étiquette en pointillés reprend le périmètre de « Voir » et change avec lui.',
    onlyEnabled: 'Afficher uniquement les actions activées',
    sameAsView: 'Comme « Voir » ({{scope}})',
    sameAsObjectView: 'Comme « Voir » pour {{object}} ({{scope}})',
    needsView: 'Nécessite « Voir » pour {{object}}',
    scopeFor: 'Périmètre de données de {{action}}',
    scopeForSlot: '{{action}} : {{scope}}',
    managed: 'Géré par l’application',
    unrestrictedTitle: 'Toutes les autorisations (sans restriction)',
    unrestrictedDescription:
      'Ce rôle dispose de toutes les autorisations, y compris celles ajoutées plus tard. Elles sont en lecture seule.',
    confirmDisable_one:
      'Désactiver {{actions}} désactive aussi {{dependents}}, qui en dépend.',
    confirmDisable_many:
      'Désactiver {{actions}} désactive aussi {{dependents}}, qui en dépendent.',
    confirmDisable_other:
      'Désactiver {{actions}} désactive aussi {{dependents}}, qui en dépendent.',
    confirm: 'Désactiver',
    confirmDisableTitle: 'Désactiver aussi ces actions ?',
    confirmRisky: '« {{action}} » est une action à haut risque.',
    confirmRiskyMany:
      'Cela active {{count}} actions à haut risque : {{actions}}.',
    confirmRiskyTitle: 'Activer une action à haut risque ?',
    confirmRiskyAction: 'Activer',
    dismiss: 'Ignorer',
    noticeScopeReset_one:
      '{{actions}} est maintenant limité au périmètre de « Voir » ({{view}}) et ne s’élargira pas avec « Voir ».',
    noticeScopeReset_many:
      '{{actions}} sont maintenant limités au périmètre de « Voir » ({{view}}) et ne s’élargiront pas avec « Voir ».',
    noticeScopeReset_other:
      '{{actions}} sont maintenant limités au périmètre de « Voir » ({{view}}) et ne s’élargiront pas avec « Voir ».',
    noticeAutoEnabled: 'Également activé, car nécessaire : {{actions}}.',
    noticeStaysOff_one: '{{actions}} reste désactivée.',
    noticeStaysOff_many: '{{actions}} restent désactivées.',
    noticeStaysOff_other: '{{actions}} restent désactivées.',
    noticeTurnOnFirst_one:
      'Activez d’abord {{actions}} : cette action n’est jamais activée automatiquement.',
    noticeTurnOnFirst_many:
      'Activez d’abord {{actions}} : ces actions ne sont jamais activées automatiquement.',
    noticeTurnOnFirst_other:
      'Activez d’abord {{actions}} : ces actions ne sont jamais activées automatiquement.',
    noticeManagedRequirement_one:
      'L’application gère {{actions}} : cette action ne peut pas être activée ici.',
    noticeManagedRequirement_many:
      'L’application gère {{actions}} : ces actions ne peuvent pas être activées ici.',
    noticeManagedRequirement_other:
      'L’application gère {{actions}} : ces actions ne peuvent pas être activées ici.',
    noticeManagedDependent_one:
      'Rien n’a été désactivé : l’application gère {{actions}}, qui en dépend.',
    noticeManagedDependent_many:
      'Rien n’a été désactivé : l’application gère {{actions}}, qui en dépendent.',
    noticeManagedDependent_other:
      'Rien n’a été désactivé : l’application gère {{actions}}, qui en dépendent.',
    opensEmpty: 'Page vide',
    defaultsAdded:
      'Également autorisé avec le périmètre par défaut : {{actions}}.',
    adjustOperations: 'Ajuster les actions',
    usedOn: 'Utilisé sur : {{pages}}',
    notOnPage: 'Aucune page concernée',
    missingPage:
      'Ce rôle ne peut pas ouvrir {{pages}} : ces actions ne fonctionnent que par d’autres pages ou par l’API.',
    sensitive: 'Sensible',
    highRisk: 'Haut risque',
    settingsPageColumn: 'Module',
    settingsEntryColumn: 'Accès à la page',
    settingsActionsColumn: 'Actions',
    enterPage: 'Accès à la page',
    searchSettings: 'Rechercher une page de paramètres ou une action',
    settingsVisible: 'Ce rôle voit dans les paramètres système : {{pages}}.',
    settingsNoneVisible:
      'Ce rôle ne voit aucune page des paramètres système. Activez « Accès à la page » pour en afficher une.',
    settingsPagesOpen: '{{visible}} / {{total}} pages ouvertes',
    publicPage: 'Tout le monde',
    searchPages: 'Rechercher une page',
    onlyChecked: 'Cochées uniquement',
    noMatchingPages: 'Aucune page ne correspond',
    toggleGroup: 'Afficher ou masquer {{group}}',
    usedOnLabel: 'Utilisé sur',
    pageOpens: 'Ce rôle peut ouvrir cette page',
    pageClosed: 'Ce rôle ne peut pas ouvrir cette page',
    humanOnly: 'Réservé aux personnes',
    lapsed: 'Sans effet',
    quoted: '« {{text}} »',
    filterAll: 'Toutes',
    filterEnabled: 'Activées',
    filterRisky: 'Haut risque / sensibles',
    filterWarnings: 'Avertissements',
    searchTab: 'Rechercher dans cet onglet',
    undo: 'Annuler',
    showIds: 'Afficher les ID d’autorisation',
    noSettingsPageEntry: 'Pas de page dédiée',
    pageNotOpen:
      'Des actions sont activées, mais ce rôle ne peut pas ouvrir la page.',
    openPage: 'Autoriser la page',
    pageMissingView:
      'La page s’ouvre, mais ce rôle ne peut pas voir son contenu : elle reste vide.',
    noPageNeeded: 'Aucune page nécessaire',
    turnedOff: 'Désactivé : {{actions}}.',
    turnedOffWith:
      'Désactivé : {{actions}}, ainsi que ce qui en dépend : {{dependents}}.',
    lapsedHeading: 'Plus disponible',
    lapsedHint:
      'Ces autorisations portent sur des actions que l’application ne propose plus. Elles sont sans effet ; retirez-les pour nettoyer le rôle.',
    removeLapsed: 'Retirer',
  },
};

export default settings;
