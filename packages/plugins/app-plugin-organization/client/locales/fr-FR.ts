import { accessLabels } from '../../shared/access-labels.js';
import type { OrganizationClientResource } from './en-US.js';

const frFR: OrganizationClientResource = {
  recordAccess: accessLabels['fr-FR'],
  permissions: {
    organization: 'Organisation',
    actions: {
      read: 'Voir les services et les membres',
      manage: 'Gérer les services et les membres',
    },
  },
  navigation: {
    organization: 'Organisation',
    departments: 'Services',
    members: 'Membres',
  },
  actions: {
    loading: 'Chargement',
    close: 'Fermer',
    cancel: 'Annuler',
    retry: 'Réessayer',
    create: 'Créer',
    save: 'Enregistrer',
    delete: 'Supprimer',
    rename: 'Renommer',
    createRoot: 'Créer le service racine',
    createChild: 'Ajouter un sous-service',
  },
  tree: {
    check: 'Sélectionner {{name}}',
    title: 'Services',
    expand: 'Développer {{name}}',
    collapse: 'Réduire {{name}}',
    dropHint: 'Relâchez pour déplacer {{name}} sous {{target}}.',
    dragHint: 'Faites glisser un service sur un autre pour l’y déplacer.',
  },
  departments: {
    title: 'Services',
    description:
      'Construisez l’arborescence des services. Les personnes sont ajoutées aux services depuis la page Membres.',
    search: 'Rechercher des services',
    empty: {
      title: 'Commencez à bâtir votre organisation',
      description:
        'Créez le service racine. Vous pourrez ensuite ajouter des sous-services, affecter des membres et désigner des responsables.',
      readOnly:
        'L’organisation n’est pas encore en place. Demandez à un administrateur qui gère l’organisation de la créer.',
    },
    createChild: 'Ajouter un sous-service',
    createChildDescription: 'Le nouveau service est placé sous {{parent}}.',
    rename: 'Renommer le service',
    deleteTitle: 'Supprimer {{name}} ?',
    deleteDescription: 'Le service est supprimé définitivement.',
  },
  setup: {
    label: 'Mise en place de l’organisation',
    members:
      'L’organisation n’est pas encore en place. Créez des services pour affecter les membres.',
    action: 'Aller aux services',
  },
  details: {
    title: 'Détails du service',
    memberCount:
      '{{direct}} dans ce service · {{total}} en comptant les sous-services',
    separator: ', ',
    viewMembers: 'Voir les membres',
    viewMembersOf: 'Voir les membres de {{name}}',
  },
  fields: {
    name: 'Nom',
    parent: 'Service parent',
    head: 'Responsable du service',
    members: 'Membres',
    children: 'Sous-services',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'Le service racine représente l’ensemble de l’organisation et ne peut pas être supprimé.',
      HAS_CHILDREN:
        'Ce service a des sous-services. Déplacez-les ou supprimez-les avant de le supprimer.',
      HAS_MEMBERS:
        'Ce service a des membres. Retirez-les depuis la page Membres avant de le supprimer.',
      HAS_DELETED_ACCOUNTS:
        'Ce service contient encore des affectations laissées par des comptes supprimés ; il ne peut donc pas être supprimé.',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: 'Le service racine ne peut pas être déplacé.',
      INVALID_PARENT:
        'Un service ne peut pas être déplacé sous lui-même ni sous l’un de ses sous-services.',
      DEPARTMENT_NAME_TAKEN:
        'La destination a déjà un sous-service portant ce nom.',
      SAME_PARENT: 'Le service s’y trouve déjà.',
    },
  },
  toasts: {
    created: '{{name}} créé',
    renamed: 'Renommé en {{name}}',
    moved: '{{name}} déplacé sous {{parent}}',
    deleted: '{{name}} supprimé',
    added: '{{added}} ajouté à {{department}}',
    addedSkipped:
      '{{added}} ajouté à {{department}} ; {{skipped}} en faisait déjà partie',
    departmentsSaved: 'Services de {{name}} enregistrés',
    transferred:
      'Service principal de {{count}} personnes modifié ; {{skipped}} ignorées',
    versioned: '{{title}} · version {{version}} de l’organisation',
  },
  search: {
    noDepartments: 'Aucun service ne correspond.',
    empty: 'Aucun service ni aucune personne ne correspond.',
    departments: 'Services',
    people: 'Personnes',
    noDepartment: 'Dans aucun service',
  },
  members: {
    title: 'Membres',
    description:
      'Consultez toutes les personnes, choisissez les services de chacune, son service principal et les responsables, et ajoutez des personnes à un service.',
    search: 'Rechercher des services, noms ou identifiants',
    personTitle: '{{name}} dans l’organisation',
    clearPerson: 'Effacer',
    refreshing:
      'Actualisation de la liste après l’enregistrement. Vous pourrez sélectionner et modifier les services une fois terminée.',
    refreshFailed:
      'Impossible de recharger les départements enregistrés. Réessayez avant de les modifier.',
    add: 'Ajouter des membres',
    addTitle: 'Ajouter des membres à « {{name}} »',
    addDescription:
      'Choisissez les personnes à ajouter à {{name}}. Celles qui en font déjà partie sont ignorées.',
    searchPeople: 'Rechercher par nom, nom d’utilisateur ou e-mail',
    people: 'Personnes',
    chosen: 'Personnes choisies',
    unchoose: 'Retirer {{name}} de la sélection',
    noPeople: 'Aucune personne ne correspond.',
    alreadyMember: 'Déjà dans ce département',
    addSubmit: 'Ajouter ({{count}})',
    empty: {
      title: 'Aucun membre',
      description: 'Personne ici pour l’instant.',
      readOnly: 'Personne n’appartient à ce service.',
    },
    includeDescendants: 'Inclure les sous-services',
    headBadge: 'Responsable',
    total: 'Total : {{count}}',
    allPeople: 'Toutes les personnes',
    unassigned: 'Sans service',
    tabs: {
      all: 'Toutes',
      own: 'Ce service uniquement',
    },
    scope: 'Afficher',
    searchTitle: 'Recherche « {{q}} »',
    picked: '{{count}} sélectionnées',
    clearPicked: 'Effacer',
    pick: 'Sélectionner {{name}}',
    pickPage: 'Sélectionner tout le monde sur cette page',
    moreHint:
      'Affichage des {{count}} premières personnes sur {{total}}. Recherchez pour affiner la liste.',
    joinsMain: '{{name}} : rejoint comme service principal',
    joinsOther:
      '{{name}} : rejoint comme autre service ; le service principal ne change pas',
  },
  columns: {
    name: 'Nom',
    username: 'Nom d’utilisateur',
    actions: 'Actions',
    mainDepartment: 'Service principal',
    otherDepartments: 'Autres services',
  },
  pagination: {
    previous: 'Page précédente',
    next: 'Page suivante',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: 'Une erreur s’est produite. Réessayez.',
    AUTHORIZATION_DENIED: 'Vous n’avez pas l’autorisation de faire cela.',
    DEPARTMENT_NOT_FOUND:
      'Le service n’existe plus. Actualisez pour voir les services à jour.',
    ROOT_DEPARTMENT_EXISTS: 'L’organisation a déjà un service racine.',
    ROOT_DEPARTMENT_LOCKED:
      'Le service racine ne peut être ni déplacé ni supprimé.',
    DEPARTMENT_NAME_TAKEN:
      'Un autre service sous le même parent porte déjà ce nom.',
    INVALID_PARENT:
      'Un service ne peut pas être déplacé sous lui-même ni sous l’un de ses sous-services.',
    INVALID_DEPARTMENT_NAME: 'Saisissez un nom de 1 à 100 caractères.',
    DEPARTMENT_NOT_EMPTY:
      'Retirez les membres et les sous-services avant de supprimer ce service.',
    HEAD_POSITION_MISSING: 'Ce service ne peut pas avoir de responsable.',
    MEMBER_POSITION_MISSING: 'Impossible d’ajouter des personnes à ce service.',
    NOT_A_MEMBER: 'Cette personne ne fait plus partie du service.',
    USER_NOT_FOUND:
      'Un compte choisi n’existe plus ou ne peut pas rejoindre de services.',
    ORGANIZATION_BUSY:
      'Quelqu’un d’autre modifie l’organisation. Réessayez dans un instant.',
    PRIMARY_REQUIRED: 'Choisissez exactement un service principal.',
    VALIDATION_FAILED: 'La modification enfreint une règle de l’organisation :',
  },
  changes: {
    after: 'Après l’enregistrement :',
    chooseDepartment: 'Choisir un service…',
    noDepartmentMatches: 'Aucun service ne correspond',
    edit: 'Modifier les services',
    editFor: 'Modifier les services de {{name}}',
    editTitle: 'Services de {{name}}',
    editAccount: 'Compte : {{account}}',
    editDescription:
      'Une personne peut appartenir à plusieurs services, dont un doit être son service principal. Retirer un service ne supprime pas le compte de la personne.',
    departmentRow: 'Service {{index}}',
    head: 'Responsable',
    main: 'Service principal',
    remove: 'Retirer',
    removeRow: 'Retirer le service {{index}}',
    addRow: 'Ajouter un service',
    noRows:
      'Aucun service. L’enregistrement retire la personne de tous les services.',
    missingDepartment: 'Une ligne n’a pas encore de service.',
    missingMain:
      'Pas encore de service principal : choisissez-en un dans la colonne Service principal.',
    nothing: 'Rien n’a encore changé.',
    batchTitle: 'Modifier les services en lot',
    batchDescription:
      'Placez le service principal des {{count}} personnes sélectionnées dans un même service.',
    newMain: 'Nouveau service principal',
    previousMain: 'Ancien service principal',
    previous: {
      end: 'Retirer',
      keep: 'Garder comme autre service',
    },
  },
  business: {
    departments: 'Services',
    allDepartments: 'Tous les services',
    search: 'Rechercher des services',
    expand: 'Développer {{name}}',
    collapse: 'Réduire {{name}}',
    expandAll: 'Tout développer',
    collapseAll: 'Tout réduire',
    includeDescendants: 'Inclure les sous-services',
    clear: 'Effacer',
    clearSelection: 'Effacer la sélection',
    selectedCount: 'Sélectionnés : {{n}}',
    loading: 'Chargement des services…',
    empty: 'Aucun service disponible',
    noMatches: 'Aucun service correspondant',
    failed: 'Impossible de charger les services.',
    busy: 'L’organisation est en cours de modification. Réessayez.',
    forbidden: 'Vous n’avez pas accès à ces services.',
    signedOut: 'Reconnectez-vous pour charger les services.',
    retry: 'Réessayer',
    loadMore: 'Charger plus ({{shown}} sur {{total}})',
    placeholder: 'Sélectionner un service',
    placeholderMultiple: 'Sélectionner des services',
    primary: 'Principal',
    revoked: 'Révoqué',
    unavailable: 'Service indisponible',
  },
};

export default frFR;
