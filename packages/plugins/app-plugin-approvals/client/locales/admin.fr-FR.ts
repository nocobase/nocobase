import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';
import designerView from './designer-view.fr-FR.js';
import environmentPeople from './environment-people.fr-FR.js';
import flowView from './flow-view.fr-FR.js';
import hookEvents from './hook-events.fr-FR.js';
import versionPage from './version-page.fr-FR.js';

const adminFrFR: LocaleResource<typeof admin> = {
  flowView,
  designerView,
  environmentPeople,
  versionPage,
  events: hookEvents,
  status: {
    enabled: 'Activée',
    disabled: 'Désactivée',
  },
  home: {
    denied: 'Vous ne pouvez encore rien voir ici',
    deniedHint:
      'Demandez à un administrateur l’autorisation « Voir les circuits d’approbation » ou « Voir toutes les demandes ».',
  },
  list: {
    importFailed: 'Impossible d’importer la nouvelle version de « {{name}} »',
    stillActive: 'La version {{no}} reste active.',
    open: 'Ouvrir',
    denied: 'Vous ne pouvez pas voir les circuits d’approbation',
    deniedHint:
      'L’onglet Circuits nécessite l’autorisation « Voir les circuits d’approbation ».',
    flowSwitch: 'Activer {{name}}',
    all: 'Toutes',
    search: 'Rechercher par nom, clé ou description',
    failed: 'Impossible de charger les approbations',
    empty: 'Aucune approbation',
    emptyHint:
      'Créez une approbation et activez-la pour accepter les demandes.',
    approval: 'Approbation',
    inFlight: 'En cours',
    initiators: 'Qui peut la lancer',
    status: 'Statut actuel',
    draftVersion: 'Brouillon V{{no}}',
    subtitle:
      'Concevoir les circuits d’approbation, gérer les versions et débloquer les demandes',
    version: 'Version',
    unpublishedHint: 'Activez l’approbation pour accepter les demandes',
    draftPending_one: '{{count}} version brouillon',
    draftPending_many: '{{count}} versions brouillon',
    draftPending_other: '{{count}} versions brouillon',
    publishedSame: 'Créée le {{time}}',
    uiBrokenLong: 'Impossible de charger l’interface personnalisée',
    missingPeopleLong:
      'Il manque des personnes dans V{{no}}, qui ne peut pas être utilisée',
    noInitiators: 'Personne ne peut la lancer',
    noMatches: 'Aucune approbation correspondante',
    clearFilters: 'Effacer les filtres',
    shown: '{{count}} sur {{total}}',
    footer:
      'Ouvrez une ligne pour concevoir son circuit. Un circuit désactivé ne peut pas être lancé, mais les demandes en cours vont jusqu’à leur terme.',
    stats: {
      enabled: 'Activées',
      enabledHint: '{{total}} au total, {{off}} désactivées',
      inFlight: 'Demandes en cours',
      inFlightHint_one: 'Réparties sur {{count}} approbation',
      inFlightHint_many: 'Réparties sur {{count}} approbations',
      inFlightHint_other: 'Réparties sur {{count}} approbations',
      drafts: 'Avec brouillons',
      draftsHint: 'Ont des versions modifiables en plus de la version actuelle',
      attention: 'À vérifier',
      attentionHint:
        'Interface en erreur, conflits, personnes ou demandeurs manquants',
    },
    statusFilter: {
      label: 'Statut',
      all: 'Tous les statuts',
      on: 'Activée',
      off: 'Désactivée',
      draft: 'Avec brouillons',
      attn: 'À vérifier',
    },
    sort: {
      label: 'Trier',
      default: 'Ordre par défaut',
      name: 'Nom',
      inFlight: 'Le plus de demandes en cours',
      attention: 'À vérifier d’abord',
      recent: 'Dernières modifications',
    },
    menu: {
      label: 'Plus d’actions pour {{name}}',
      design: 'Concevoir le circuit',
      basic: 'Informations générales',
      documents: 'Voir les demandes',
      versions: 'Historique des versions',
    },
  },
  designer: {
    back: 'Retour aux approbations',
    notFound: 'Cette approbation n’existe pas',
    failed: 'Impossible de charger l’approbation',
    inFlight_one: '{{count}} en cours',
    inFlight_many: '{{count}} en cours',
    inFlight_other: '{{count}} en cours',
  },
  tabs: {
    basic: 'Informations générales',
    config: 'Configuration de l’approbation',
    display: 'Titre et résumé',
    events: 'Événements',
    fields: 'Champs du formulaire',
    flow: 'Conception du circuit',
    items: 'Demandes',
    layout: 'Conception de l’interface',
    notifications: 'Notifications',
    settings: 'Plus de paramètres',
    people: 'Personnes',
    permissions: 'Autorisations des champs',
  },
  settings: {
    navLabel: 'Sections de plus de paramètres',
    display: 'Affichage du document',
    notifications: 'Notifications',
    print: 'Impression',
  },
  fieldDesigner: {
    generatedStartForm:
      'Ce formulaire par défaut est généré à partir des champs du formulaire et de leurs autorisations à l’étape de départ.',
    recordPicker: 'Sélecteur d’enregistrement',
    type: 'Type de champ',
    chooseFile: 'Choisir un fichier',
    personPicker: 'Sélecteur de personnes',
    kind: {
      text: 'Texte sur une ligne',
      textarea: 'Texte multiligne',
      phone: 'Numéro de téléphone',
      email: 'E-mail',
      url: 'URL',
      integer: 'Nombre entier',
      decimal: 'Nombre décimal',
      money: 'Montant',
      percent: 'Pourcentage',
      select: 'Choix unique',
      multiSelect: 'Choix multiples',
      boolean: 'Oui / non',
      date: 'Date',
      datetime: 'Date et heure',
      time: 'Heure',
      user: 'Personne',
      record: 'Enregistrement lié',
      subtable: 'Sous-table',
      file: 'Fichier',
      json: 'JSON',
    },
  },
  fields: {
    startForm: 'Formulaire de démarrage',
    optionList: 'Options : {{options}}',
    add: 'Ajouter un champ',
    newField: 'Nouveau champ',
    unsaved: 'Non enregistré',
    import: 'Importer les champs d’une table métier',
    importHint:
      'Copie les définitions des champs une seule fois. Les champs existants gardent leurs réglages.',
    sourceTable: 'Table métier',
    chooseTable: 'Sélectionner une table',
    loadingTables: 'Chargement des tables…',
    copy: 'Copier les champs',
    delete: 'Supprimer',
    deleteName: 'Supprimer {{name}}',
    deleteHint:
      'Supprimer {{name}} ? Ses autorisations et son entrée dans le résumé seront aussi retirées. Rien d’autre ne l’utilise.',
    deleteUsed:
      'Supprimer {{name}} ? Ses autorisations et son entrée dans le résumé seront aussi retirées. Les éléments suivants l’utilisent encore et doivent être modifiés avant de pouvoir utiliser la version :',
    filterOf: 'Champ {{name}}',
    mayUse: '{{file}} (l’utilise peut-être ; vérifiez son code)',
    template: {
      title: 'Modèle de titre',
      refKey: 'Clé de référence',
      localizedTitles: 'Titre dans une autre langue',
    },
    empty:
      'Ajoutez un champ pour définir ce que les demandeurs peuvent saisir.',
    invalidModel: 'Le modèle de champs contient des erreurs de validation.',
    noNewFields: 'La table sélectionnée n’a pas d’autre champ pris en charge.',
    actions: 'Actions',
    permissions: 'Autorisations',
    permissionsOf: 'Autorisations de {{name}}',
    permissionsMatrix: 'Matrice des autorisations',
    defaultFormHint: 'Sélectionnez un champ pour voir sa définition.',
    editField: 'Modifier {{name}}',
    viewField: 'Voir {{name}}',
    customFormFields: 'Tous les champs du modèle ({{count}})',
    editorHint:
      'Définissez les contraintes, les libellés et l’affichage de ce champ.',
    key: 'Clé du champ',
    type: 'Type JSON Schema',
    anyType: 'Tout type JSON',
    inferredWidget: 'Automatique ({{widget}})',
    columns: 'Colonnes de la sous-table',
    columnName: 'Clé de la colonne',
    addColumn: 'Ajouter une colonne',
    enumValues: 'Valeurs autorisées (tableau JSON)',
    optionText: 'Libellé de {{value}}',
    translations: 'Libellés et traductions',
    translationFilled: '{{filled}} / {{total}} remplis',
    badKey:
      'Saisissez une clé unique de 63 caractères au plus, composée de lettres, de chiffres et de tirets bas, et commençant par une lettre.',
    badJson:
      'Saisissez une valeur par défaut JSON valide et un tableau JSON non vide de valeurs autorisées.',
    closeTitle: 'Fermer {{name}} sans enregistrer ?',
    closeHint:
      'Les réglages du champ ne sont enregistrés qu’avec « Enregistrer le champ ». Si vous fermez maintenant, vos modifications seront perdues.',
    keepEditing: 'Continuer la modification',
    discard: 'Abandonner les modifications',
    save: 'Enregistrer le champ',
    constraint: {
      minLength: 'Longueur minimale',
      maxLength: 'Longueur maximale',
      minimum: 'Minimum',
      maximum: 'Maximum',
      minItems: 'Nombre minimal d’éléments',
      maxItems: 'Nombre maximal d’éléments',
    },
    title: 'Champs',
    description:
      'Définissez les champs communs aux formulaires, aux autorisations et au détail des demandes.',
    all_one: 'Tous {{count}}',
    all_many: 'Tous {{count}}',
    all_other: 'Tous {{count}}',
    toReview_one: 'À confirmer {{count}}',
    toReview_many: 'À confirmer {{count}}',
    toReview_other: 'À confirmer {{count}}',
    toTranslate_one: 'Non traduits {{count}}',
    toTranslate_many: 'Non traduits {{count}}',
    toTranslate_other: 'Non traduits {{count}}',
    reviewHint_one:
      'Le nom ou le composant de {{count}} champ a été déduit de sa clé ; confirmez pour le valider.',
    reviewHint_many:
      'Le nom ou le composant de {{count}} champs a été déduit de leur clé ; confirmez pour les valider.',
    reviewHint_other:
      'Le nom ou le composant de {{count}} champs a été déduit de leur clé ; confirmez pour les valider.',
    agent: 'Compléter avec l’agent',
    agentAsk:
      'Complète l’affichage des champs de cette approbation : pour les champs à confirmer ou à traduire, écris le nom et le texte des options dans chaque langue, puis choisis un composant selon le sens de chaque champ.',
    confirmAll: 'Tout confirmer',
    review: 'À confirmer',
    missingCount_one: '{{count}} langue manquante',
    missingCount_many: '{{count}} langues manquantes',
    missingCount_other: '{{count}} langues manquantes',
    ok: 'Validé',
    none: 'Non défini',
    field: 'Champ',
    required: 'Obligatoire',
    shownAs: 'Affiché comme',
    state: 'État',
    system_one: '{{count}} champ système : {{names}}',
    system_many: '{{count}} champs système : {{names}}',
    system_other: '{{count}} champs système : {{names}}',
    footnote:
      'Sélectionnez un champ pour modifier son affichage ou ses traductions.',
    names: 'Noms',
    sourceHint: {
      locale: 'Provient de la clé de traduction {{key}}.',
      collection:
        'Provient du titre du champ dans la table ; un nom saisi ici le remplace.',
      comment:
        'Provient du commentaire de la colonne dans la base de données ; un nom saisi ici le remplace.',
      name: 'Déduit de la clé du champ {{name}} ; confirmez-le ou réécrivez-le.',
    },
    source: {
      locale: 'Fichier de langue',
      schema: 'Table',
      comment: 'Commentaire de colonne',
      name: 'Nom du champ',
    },
    widget: {
      multiSelect: 'Liste de cases à cocher',
      time: 'Sélecteur d’heure',
      text: 'Saisie de texte',
      textarea: 'Zone de texte',
      number: 'Saisie de nombre',
      money: 'Saisie de montant',
      percent: 'Saisie de pourcentage',
      date: 'Sélecteur de date',
      datetime: 'Sélecteur de date et heure',
      select: 'Liste déroulante',
      toggle: 'Interrupteur',
      phone: 'Saisie de téléphone',
      email: 'Saisie d’e-mail',
      url: 'Saisie d’URL',
      json: 'Éditeur JSON',
      file: 'Envoi d’un fichier',
      files: 'Envoi de plusieurs fichiers',
      subtable: 'Tableau de lignes',
    },
    widgetHint:
      'Seuls les composants utilisables par un champ {{type}} sont proposés ; le premier est celui déduit.',
    decimals: 'Décimales',
    currency: 'Devise',
    options: 'Textes des options',
    value: 'Valeur',
    optionsHint:
      'Enregistrés dans la clé de traduction {{key}} ; une option sans texte affiche sa valeur.',
    help: 'Texte d’aide',
    helpHint: 'Affiché sous la zone de saisie quand le champ peut être rempli.',
    preview: 'Aperçu',
    restore: 'Rétablir la valeur déduite',
    confirm: 'Confirmer',
    close: 'Fermer',
  },
  layout: {
    clear: 'Effacer',
    noFields: 'Cette étape n’affiche aucun champ.',
    custom: 'Personnalisé',
    steps: 'Étapes',
  },
  people: {
    none: 'Personne n’est choisi',
    role: 'Rôle « {{role}} »',
  },
  start: {
    allUsers: 'Tous les utilisateurs',
    canStartPending: 'Décompte des personnes autorisées…',
    canStart_one: 'Peut la lancer maintenant : {{count}} personne',
    canStart_many: 'Peuvent la lancer maintenant : {{count}} personnes',
    canStart_other: 'Peuvent la lancer maintenant : {{count}} personnes',
    draft: 'Autoriser les brouillons',
    draftHint:
      'Les demandeurs peuvent enregistrer un brouillon et le soumettre plus tard',
    selectedUsers: 'Utilisateurs sélectionnés uniquement',
    submitting: 'Soumission',
    who: 'Qui peut la lancer',
  },
  display: {
    addField: 'Ajouter un champ',
    applicant: 'Demandeur',
    createdAt: 'Lancée le',
    defaultTitle: '{{name}} #1',
    example: 'Exemple :',
    hiddenAt:
      '« {{node}} » ne voit pas « {{field}} », son résumé de tâche l’omet donc.',
    insert: 'Cliquez pour insérer une variable',
    insertLabel: 'Insérer :',
    meta: '{{step}}, {{applicant}}',
    noSummary: 'Aucun champ de résumé pour le moment',
    notifyTitle: 'Nouvelle approbation : {{name}}',
    numbering: {
      title: 'Numéro de la demande',
      hint: 'Chaque approbation numérote ses demandes à leur première soumission. Laissez le format vide pour afficher l’ID de la demande.',
      off: 'Non défini. Les demandes affichent leur ID.',
      sequence: 'Numéro séquentiel',
      date: { YYYY: 'Année', YYYYMM: 'Année et mois', YYYYMMDD: 'Date' },
      dateHint:
        'Les dates peuvent combiner YYYY ou YY, MM et DD dans n’importe quel ordre, par exemple {{date}}.',
      reset: {
        year: 'Le numéro séquentiel repart à 1 chaque année.',
        month: 'Le numéro séquentiel repart à 1 chaque mois.',
        day: 'Le numéro séquentiel repart à 1 chaque jour.',
        never: 'Le numéro séquentiel ne repart jamais à 1.',
      },
      timeZone: 'Les dates utilisent le fuseau horaire {{timeZone}}.',
    },
    originalTitle: 'Titre d’origine',
    pending: 'En attente',
    preview: 'Aperçu de la liste des tâches',
    previewHint:
      'Voyez ce qu’affiche cette étape aux personnes chargées, selon leurs autorisations sur les champs',
    publishHint: 'Le titre et le résumé sont enregistrés dans cette version.',
    removeSummary: 'Retirer {{name}}',
    removeVariable: 'Retirer {{name}}',
    sampleApplicant: 'Demandeur',
    summary: 'Champs du résumé (jusqu’à {{max}})',
    summaryTitle: 'Résumé',
    title: 'Modèle de titre',
    titleHint:
      'Texte et champs, dans l’ordre. Cliquez sur × dans un champ pour le retirer.',
    titleLanguage: 'Langue du titre',
    titlePlaceholder: 'Saisissez du texte',
    titleText: 'Texte',
    titleTextAfter: 'Texte après {{name}}',
  },
  basic: {
    entry: 'Point de lancement',
    entryTitle: 'Informations et point de lancement',
    entryDescription:
      'Gérez l’icône, le nom, la catégorie et les consignes affichées dans le centre d’approbation.',
    readOnly: 'Lecture seule',
    categoryValue: 'Catégorie : {{category}}',
    initiatorsSummary: 'Qui peut la lancer : {{scope}}',
    initiatorsSummaryWithCount_one:
      'Qui peut la lancer : {{scope}} ({{count}} personne)',
    initiatorsSummaryWithCount_many:
      'Qui peut la lancer : {{scope}} ({{count}} personnes)',
    initiatorsSummaryWithCount_other:
      'Qui peut la lancer : {{scope}} ({{count}} personnes)',
    initiatorsSummaryAll: 'Qui peut la lancer : Tous les utilisateurs',
    initiatorsSummaryEmpty:
      'Aucun initiateur défini. Personne ne peut voir cette entrée.',
    initiatorsEditInFlow: 'Modifier dans la conception du flux',
    initiatorsSetInFlow: 'Configurer dans la conception du flux',
    initiatorsViewInFlow: 'Voir dans la conception du flux',
    documentDisplay: 'Affichage de l’approbation',
    viewProblems: 'Voir les problèmes',
    deleteReferenced:
      'Ce circuit a des demandes. Vous pouvez le désactiver, mais pas le supprimer.',
    info: 'Informations générales',
    infoNote:
      'Le nom, l’icône, la catégorie et la description sont enregistrés dans cette version.',
    applicantGuide: 'Instructions pour les demandeurs',
    applicantGuideNote:
      'Affichées sous l’approbation sur la page « Lancer une approbation » et en haut du formulaire, pour que les demandeurs sachent quand et comment l’utiliser.',
    initiatorsTitle: 'Qui peut la lancer',
    initiatorsDescription:
      'Choisissez qui peut soumettre cette approbation depuis le centre des approbations.',
    initiatorsEmpty:
      'Aucun demandeur défini. Personne ne peut soumettre cette approbation.',
    collection: 'Table',
    collectionEditable:
      'Modifiable jusqu’à la publication de la première version.',
    collectionLocked:
      'Une version a été publiée : la table est verrouillée. Créez une nouvelle approbation pour en utiliser une autre.',
    name: 'Nom',
    icon: 'Icône',
    category: 'Catégorie',
    description: 'Description',
    unreadable:
      'Impossible de lire le fichier de configuration de l’approbation (approval.json).',
    status: 'Statut',
    statusNote:
      'L’activation ne dépend pas des versions et prend effet immédiatement.',
    enabled: 'Activer',
    enabledHint:
      'Une fois l’approbation désactivée, aucune nouvelle demande ne peut être soumise ; les demandes en cours vont jusqu’à leur terme.',
    enabledNoVersion: 'Utilisez la version vérifiée pour ouvrir les demandes.',
    record: 'Enregistrement',
    current: 'Version des nouvelles demandes',
    versions: 'Versions',
    inFlight: 'Demandes en cours',
    danger: 'Export et suppression',
    export: 'Exporter le paquet',
    exportDraft: 'Brouillon',
    exportAction: 'Exporter',
    delete: 'Supprimer l’approbation',
    deleteHint:
      'Seul un circuit sans demande peut être supprimé ; les autres peuvent seulement être désactivés.',
    deleteTitle: 'Supprimer cette approbation ?',
    changed: 'Modifié dans le brouillon',
    categoryPlaceholder: 'Par exemple Finances',
    descriptionPlaceholder:
      'À quoi sert cette approbation, montré aux personnes qui la lancent',
    noDescription: 'Aucune description',
    preview: 'Dans le centre des approbations, sous « Lancer une approbation »',
    previewCategory: 'Affichée dans le groupe « {{category}} »',
    previewUncategorized: 'Affichée sous Autres, sans catégorie',
    iconHint:
      'Cliquez à nouveau sur l’icône sélectionnée pour utiliser la première lettre du nom.',
    iconUnknown:
      'L’icône « {{icon}} » ne figure pas dans cette liste : la première lettre du nom est affichée. Choisissez-en une autre pour la remplacer.',
    locked: 'Verrouillée',
    collectionNote: 'La table où sont enregistrées les demandes.',
    collectionChange:
      'Changer de table efface les autorisations des champs et les mises en page définies pour la précédente.',
    fieldCount_one: '{{count}} champ',
    fieldCount_many: '{{count}} champs',
    fieldCount_other: '{{count}} champs',
    exportHint:
      'Une archive zip de la définition de l’approbation, sans les personnes de l’environnement.',
    exportCurrent: 'V{{no}} (en service)',
    deleteBlocked_one:
      'Cette approbation a {{count}} demande et ne peut pas être supprimée ; désactivez-la plutôt.',
    deleteBlocked_many:
      'Cette approbation a {{count}} demandes et ne peut pas être supprimée ; désactivez-la plutôt.',
    deleteBlocked_other:
      'Cette approbation a {{count}} demandes et ne peut pas être supprimée ; désactivez-la plutôt.',
    on: 'Activée',
    off: 'Désactivée',
    cannotEnable: 'Non activée',
    onHint:
      'Les utilisateurs peuvent la lancer dans le centre des approbations.',
    offHint:
      'Une fois l’approbation désactivée, aucune nouvelle demande ne peut être soumise ; les demandes en cours vont jusqu’à leur terme.',
    version: 'Version',
    published: 'Publiée',
    versionCount_one: '{{count}} version',
    versionCount_many: '{{count}} versions',
    versionCount_other: '{{count}} versions',
    draftPending_one: '{{count}} modification',
    draftPending_many: '{{count}} modifications',
    draftPending_other: '{{count}} modifications',
    draftSame: 'Identique à V{{no}}',
    allDocuments: 'Tout voir',
    documents: {
      inFlight: 'En cours',
      returned: 'À modifier',
      finished: 'Terminées',
    },
    setup: {
      title_one: '{{count}} étape restante avant la mise en service',
      title_many: '{{count}} étapes restantes avant la mise en service',
      title_other: '{{count}} étapes restantes avant la mise en service',
      description:
        'L’approbation pourra être lancée une fois ces étapes terminées.',
      collection: 'Choisir la table',
      flow: 'Concevoir le circuit',
      flowDone: 'Aucun problème',
      flowProblems_one: '{{count}} problème à corriger',
      flowProblems_many: '{{count}} problèmes à corriger',
      flowProblems_other: '{{count}} problèmes à corriger',
      initiators: 'Définir qui peut la lancer',
      initiatorsMissing: 'Personne ne peut encore la lancer',
      publish: 'Utiliser cette version',
      publishHint: 'Utilisez cette version pour accepter les demandes',
      go: 'Ouvrir',
    },
    deleteConfirm:
      'Tous les brouillons et leurs pièces jointes seront également supprimés. Si le répertoire de l’approbation est toujours dans Git, elle sera réimportée au prochain démarrage. Ses versions et ses paramètres sont supprimés. Saisissez {{key}} pour confirmer.',
    deleteTyped: 'La clé de l’approbation',
    deleted: 'L’approbation a été supprimée',
    collectionRefresh: 'Actualiser les champs',
    collectionStructure:
      'La table est ici en lecture seule : aucune colonne n’est ajoutée, retirée ni modifiée. Ajoutez un champ dans la gestion des données, puis actualisez les champs ici.',
  },
  review: {
    switch: 'Changer de version',
    conflictBadge: 'Vérifier les conflits migrés',
    problemReason: {
      numbering: {
        sequenceMissing:
          'Ajoutez un numéro séquentiel, par exemple {{sequence}}.',
        sequenceMultiple:
          'Caractère {{position}} : « {{token}} » est un deuxième numéro séquentiel. N’en gardez qu’un.',
        yearMissing:
          'Caractère {{position}} : il manque l’année à « {{token}} ». Ajoutez YYYY ou YY.',
        monthMissing:
          'Caractère {{position}} : « {{token}} » contient un jour sans mois. Ajoutez MM.',
        yearMonthMissing:
          'Caractère {{position}} : « {{token}} » contient un jour sans année ni mois. Ajoutez YYYY ou YY, ainsi que MM.',
        placeholder:
          'Caractère {{position}} : « {{token}} » n’est pas pris en charge. Utilisez un numéro séquentiel comme {{sequence}}, ou une date composée de YYYY, YY, MM et DD, par exemple {{date}}.',
        tooLong: 'Le format peut contenir au maximum {{max}} caractères.',
      },
      summaryTooMany:
        'Le résumé contient {{count}} champs ; une carte d’approbation n’affiche que les {{max}} premiers.',
    },
  },
  sections: {
    flows: 'Circuits',
    documents: 'Demandes',
  },
  documents: {
    tabs: {
      running: 'En cours',
      returned: 'À modifier',
      finished: 'Terminées',
      all: 'Toutes',
      unassigned: 'Sans personne chargée',
    },
    empty: {
      running: 'Aucune demande en cours',
      returned: 'Aucune demande à modifier',
      finished: 'Aucune demande terminée',
      all: 'Aucune demande',
    },
    noMatches: 'Aucune demande correspondante',
    noMatchesHint:
      'Aucun résultat dans « {{tab}} ». Essayez « Toutes » ou d’autres mots.',
    noMatchesHintAll:
      'Aucun résultat. Essayez d’autres mots ou d’autres filtres.',
    showAll: 'Tout afficher',
    search: 'Rechercher par numéro, titre ou demandeur',
    version: 'Version',
    allVersions: 'Toutes les versions',
    sort: {
      label: 'Ordre',
      waiting: 'Attente la plus longue',
      submitted: 'Dernières soumises',
      ended: 'Dernières terminées',
    },
    filters: 'Filtres',
    resetFilters: 'Réinitialiser',
    done: 'Terminé',
    columns: {
      document: 'Demande',
      applicant: 'Demandeur',
      where: 'Étape actuelle / traitée par',
      result: 'Terminée le',
      waited: 'Attente',
      version: 'Version',
      status: 'Statut',
    },
    submittedAt: 'soumise le {{time}}',
    submittedBy: 'soumise par {{name}} le {{time}}',
    endedAt: 'Terminée le {{time}}',
    returnedNode: 'À modifier par le demandeur',
    noAssignee: 'Personne n’a été trouvé',
    footer_one: '{{count}} demande ; ouvrez une ligne pour la traiter',
    footer_many: '{{count}} demandes ; ouvrez une ligne pour en traiter une',
    footer_other: '{{count}} demandes ; ouvrez une ligne pour en traiter une',
    shown: '{{shown}} affichées sur {{total}}',
    denied: 'Vous ne pouvez pas voir les demandes d’approbation',
    deniedHint:
      'Voir toutes les demandes nécessite l’autorisation « Voir toutes les demandes ».',
    emptyHint:
      'Passez à « {{tab}} » pour voir les demandes dans d’autres états.',
    emptyAllHint:
      'Les demandes apparaissent ici dès que quelqu’un en soumet une.',
  },
  notice: {
    event: 'Événement',
    noChannels: 'Aucun canal disponible',
    loadFailed: 'Impossible de charger les paramètres de notification.',
    heading: 'Notifications de l’approbation',
    tab: 'Notifications',
    language: 'Langue',
    channels: 'Canaux d’envoi',
    recipientColumn: 'Destinataires',
    source: 'Texte',
    sourceApplication: 'Par défaut de l’application',
    sourceApproval: 'Cette approbation',
    sourceNode: 'Cette étape',
    nodeOverrides_one: '{{count}} étape personnalisée',
    nodeOverrides_many: '{{count}} étapes personnalisées',
    nodeOverrides_other: '{{count}} étapes personnalisées',
    nodeChannels: 'Cette étape a ses propres paramètres de canaux.',
    useApprovalChannels: 'Utiliser les canaux de l’approbation',
    template: 'Modèle de notification',
    customTemplate: 'Personnalisé',
    approvalTemplate: 'Modèle de l’approbation',
    copyTo: 'Copier vers un autre canal',
    builtin: 'Modèle intégré',
    originHint:
      'L’aperçu utilise un lien d’exemple. Définissez app.publicOrigin sur une URL publique pour inclure des liens dans les e-mails envoyés.',
    pluginTemplate: 'Par défaut de l’application',
    customize: 'Personnaliser',
    title: 'Titre',
    body: 'Corps',
    restoreDefault: 'Rétablir l’héritage',
    variable: 'Insérer une variable',
    variableGroups: {
      document: 'Approbation',
      approval: 'Approbation et étape',
      people: 'Personnes et action',
      fields: 'Champs du formulaire',
    },
    variables: {
      document: {
        url: 'Lien de l’approbation',
        id: 'ID de l’approbation',
        documentNo: 'Numéro de la demande',
        title: 'Titre de l’approbation',
        refKey: 'Clé de référence',
        status: 'Statut de l’approbation',
      },
      approval: {
        key: 'Clé de l’approbation',
        name: 'Nom de l’approbation',
      },
      node: {
        key: 'Clé de l’étape',
        name: 'Nom de l’étape',
      },
      applicant: {
        nickname: 'Nom du demandeur',
        username: 'Identifiant du demandeur',
        email: 'E-mail du demandeur',
      },
      actor: {
        nickname: 'Nom de l’auteur de l’action',
        username: 'Identifiant de l’auteur de l’action',
      },
      action: {
        type: 'Type d’action',
        comment: 'Commentaire',
      },
    },
    preview: 'Aperçu du canal',
    sampleData: 'Données d’exemple',
    justNow: 'À l’instant',
    openDocument: 'Ouvrir l’approbation',
    recipient: 'À',
    recipientLabel: 'À : {{role}}',
    sampleNode: 'Étape : {{node}}',
    plainTextEmail: 'E-mail en texte brut',
    sampleRef: 'Réf. {{ref}}',
    emailChannelNote: 'Le rendu réel dépend du canal e-mail',
    sample: 'Demande d’exemple',
    samplePerson: 'Camille',
    sampleComment: 'Merci de vérifier les détails.',
    invalid: 'Vérifiez {{file}} dans la vue du code.',
    missingTranslation:
      'Pas encore de traduction en {{language}}. Les destinataires dont la langue est {{language}} reçoivent le texte en {{source}} affiché ici ; modifiez-le pour le traduire.',
    missingTranslationReadOnly:
      'Pas encore de traduction en {{language}}. Les destinataires dont la langue est {{language}} reçoivent le texte en {{source}} affiché ici.',
    inheritedFile:
      'Les valeurs par défaut de l’approbation héritent des modèles de l’application.',
    recipients: {
      todo: 'Personne chargée',
      unassigned: 'Administrateurs des approbations',
      cc: 'Personne en copie',
      approved: 'Demandeur',
      rejected: 'Demandeur',
      returned: 'Demandeur',
      terminated: 'Demandeur',
    },
    events: {
      todo: 'Nouvelle tâche',
      unassigned: 'Personne chargée manquante',
      cc: 'Copie',
      approved: 'Approuvée',
      rejected: 'Refusée',
      returned: 'Renvoyée pour modification',
      terminated: 'Interrompue',
    },
    fillInherited: 'Insérer le texte hérité',
    searchVariables: 'Rechercher des variables',
    noMatchingVariables: 'Aucune variable correspondante',
    manageGlobalTemplates: 'Gérer les modèles globaux',
    policySection: 'Canaux de diffusion',
    modeDefaultTitle: 'Utiliser les paramètres par défaut de l’application',
    modeDefaultDesc: 'Suivre les canaux par défaut du système',
    modeCustomTitle: 'Spécifier les canaux pour cette approbation',
    modeCustomDesc: 'Choisir ici les canaux pour tous les événements',
    modeMuteTitle: 'Désactiver toutes les notifications',
    modeMuteDesc: 'Suspendre les rappels pour tous les événements',
    channelNotConfigured: 'Non configuré',
    defaultChannelsHint:
      'Paramètres par défaut de l’application (lecture seule). Passez à « Spécifier les canaux pour cette approbation » pour modifier.',
    defaultChannelsReadOnlyHint:
      'Utilise les canaux par défaut de l’application et les modèles globaux. Pour modifier le texte par défaut, ouvrez « Gérer les modèles globaux ».',
    customChannelsLastHint:
      'Conservez au moins un canal ou choisissez « Désactiver toutes les notifications ».',
    customChannelsHint:
      'S’applique à tous les événements sans surcharge de canal ; le texte continue d’hériter des modèles globaux.',
    muteBanner:
      'Toutes les notifications sont désactivées pour cette approbation. Les destinataires et demandeurs doivent consulter directement le centre d’approbation.',
    muteSavedRulesHint:
      'Les règles personnalisées existantes ({{count}}) sont conservées et redeviendront actives lors de la réactivation.',
    muteSavedRulesReadOnlyHint:
      'Les règles personnalisées existantes ({{count}}) sont conservées mais ne s’appliquent pas.',
    activeEventsHint:
      'Événements actifs (cliquez sur un événement pour prévisualiser le modèle par défaut ou ajouter une règle personnalisée)',
    activeEventsReadOnlyHint:
      'Événements actifs (cliquez sur un événement pour prévisualiser le texte global par défaut)',
    nodeRuleCount: '(+{{count}} nœuds)',
    customRulesSection: 'Règles personnalisées',
    addCustomRule: 'Ajouter une règle personnalisée',
    scopeColumn: 'Portée',
    copyColumn: 'Texte du message',
    enabledColumn: 'Activé',
    scopeFlow: 'Toute l’approbation',
    scopeNode: 'Nœud : {{name}}',
    deliveryOff: 'Ne pas envoyer',
    deliveryOverrideBadge: 'Surcharge',
    deliveryFollowApproval: 'Suivre l’approbation ({{channels}})',
    copyCustomBadge: 'Personnalisé',
    copyFollowApproval: 'Suivre le texte d’approbation',
    copyGlobalDefault: 'Modèle global par défaut',
    emptyRulesTitle: 'Aucune règle personnalisée pour le moment',
    emptyRulesDesc:
      'Tous les événements utilisent les canaux de diffusion ci-dessus et les modèles globaux par défaut.',
    redundantBadge: 'Identique à la politique par défaut',
    redundantHint:
      'Les canaux et le texte suivent les valeurs par défaut. Cliquez sur la ligne pour personnaliser ou',
    redundantReadOnlyHint:
      'Les canaux et le texte suivent les valeurs par défaut.',
    removeRule: 'Supprimer la règle',
    ruleRemoved:
      'Règle personnalisée supprimée et valeurs par défaut restaurées.',
    ruleEnabledToast: 'Notifications activées pour {{name}} ({{scope}}).',
    ruleDisabledToast: 'Notifications désactivées pour {{name}} ({{scope}}).',
    ruleEnabledRedundantToast:
      '{{name}} activé. Correspond désormais aux valeurs par défaut ; cliquez sur la ligne pour personnaliser ou supprimer cette règle.',
    previewBanner:
      'Non personnalisé pour le moment. Utilise les canaux ci-dessus ({{channels}}) et le modèle global de l’application.',
    previewReadOnlyBanner:
      'Envoi par {{channels}}, avec le modèle global de l’application.',
    previewDefaultHeading: 'Aperçu du texte par défaut actuel',
    editGlobalDefault: 'Modifier le modèle global',
    addRuleForEvent: 'Ajouter une règle personnalisée pour cet événement',
    addRuleTitle: 'Ajouter une règle personnalisée',
    editRuleTitle: 'Modifier la règle personnalisée',
    viewRuleTitle: 'Règle personnalisée',
    ruleDrawerDesc:
      'Configurez indépendamment les canaux de diffusion et le texte du message ; les éléments inchangés continuent d’hériter des valeurs par défaut.',
    scopeTaken: ' (a déjà une règle)',
    duplicateRuleWarning:
      'Une règle personnalisée existe déjà pour {{event}} ({{scope}}).',
    openExistingRule: 'Ouvrir la règle existante',
    ruleDeliveryInherit: 'Suivre les canaux de l’approbation',
    ruleDeliveryCustom: 'Spécifier les canaux',
    ruleDeliveryCustomDesc: 'Surcharger les canaux pour cette portée',
    ruleDeliveryOff: 'Ne pas envoyer',
    ruleDeliveryOffDesc: 'Désactiver les rappels pour cette portée',
    ruleDeliveryPaused: 'En pause',
    customCopyToggle: 'Personnaliser le texte du message',
    customCopyFollowGlobal: 'Laisser décoché pour suivre le modèle global',
    customCopyFollowApproval:
      'Laisser décoché pour suivre le texte de l’approbation',
    sharedCopyTab: 'Partagé (tous les canaux)',
    addChannelCopy: 'Texte spécifique au canal',
    removeChannelCopy: 'Supprimer la surcharge du canal',
    channelCopyHint:
      'Surcharge uniquement {{channel}}. Supprimez pour suivre le texte partagé.',
    channelCopyPreviewNote:
      'Remarque : {{channel}} dispose d’un texte personnalisé prioritaire lors de l’envoi.',
    emailAutoLinkPreview:
      'Ajouté automatiquement lorsqu’aucune variable de lien ne figure dans le corps de l’e-mail',
    noOpAddWarning:
      'Personnalisez au moins les canaux ou le texte : choisissez « Spécifier les canaux », « Ne pas envoyer » ou cochez « Personnaliser le texte du message ».',
    noOpEditWarning:
      'Les canaux et le texte correspondent aux valeurs par défaut, ce qui revient à n’avoir aucune règle. Supprimez-la ou personnalisez le texte.',
    deleteAndRestore: 'Supprimer et restaurer par défaut',
    deleteRule: 'Supprimer la règle',
    saveRule: 'Enregistrer la règle',
    ruleAddedToast: 'Règle personnalisée ajoutée pour {{event}} ({{scope}}).',
    ruleSavedToast: 'Modifications de la règle enregistrées.',
    closeDrawer: 'Fermer',
    cancel: 'Annuler',
    enableRuleAria: 'Activer les notifications de {{name}}',
    nodeSummaryTitle: 'Paramètres de notification',
    nodeSummaryDefaultChannels:
      'Canaux par défaut de l’approbation : {{channels}}',
    nodeSummaryMuted:
      'Toutes les notifications sont désactivées pour cette approbation',
    nodeSummaryFollowAll:
      'Tous les événements de ce nœud suivent les paramètres de l’approbation.',
    nodeSummaryAddRule: 'Ajouter une règle pour ce nœud',
    nodeSummaryAllConfigured: 'Tous les événements configurés',
    nodeSummaryGoToPage: 'Ouvrir l’onglet Notifications',
    nodeSummaryEdit: 'Modifier',
    nodeSummaryView: 'Afficher',
    discardTitle: 'Abandonner vos modifications ?',
    discardHint:
      'Si vous quittez sans enregistrer, les modifications de cette règle seront perdues.',
    nodeSummaryChannels: 'Canaux : {{channels}}',
    nodeSummaryCustomCopy: 'Texte personnalisé',
    nodeSummaryFollowDefault: 'Suit les valeurs par défaut',
    offHints: {
      todo: 'Les responsables ne recevront pas de rappels de tâche et devront consulter le centre d’approbation ; le flux risque de se bloquer.',
      unassigned:
        'Les administrateurs d’approbation ne seront pas avertis lorsqu’une étape n’a pas de responsable.',
      cc: 'Les personnes en copie ne seront pas averties et devront consulter le centre d’approbation.',
      approved:
        'Les demandeurs ne seront pas avertis à la fin de l’approbation.',
      rejected:
        'Les demandeurs ne seront pas avertis en cas de rejet de l’approbation.',
      returned:
        'Les demandeurs ne seront pas avertis lorsque l’approbation est renvoyée pour modification.',
      terminated:
        'Les demandeurs ne seront pas avertis lorsqu’un administrateur met fin à l’approbation.',
      default:
        'Les destinataires ne recevront pas de rappels pour cet événement.',
    },
    triggers: {
      todo: 'Quand une tâche peut être traitée, prévenir la personne chargée.',
      unassigned:
        'Quand une tâche n’a pas de personne chargée, prévenir les administrateurs des approbations.',
      cc: 'Quand une copie est créée, prévenir la personne en copie.',
      approved: 'Quand la demande est approuvée, prévenir le demandeur.',
      rejected: 'Quand la demande est refusée, prévenir le demandeur.',
      returned:
        'Quand la demande est renvoyée pour modification, prévenir le demandeur.',
      terminated:
        'Quand un administrateur interrompt la demande, prévenir le demandeur.',
    },
  },
};

export default adminFrFR;
