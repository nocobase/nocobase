import type admin from './admin.en-US.js';
import type { PartialMessages } from './merge-messages.js';

// The version page's texts that this language had left in English.
const versionDetail: PartialMessages<typeof admin> = {
  list: {
    emptyHint:
      'Créez une approbation et activez-la pour accepter des demandes.',
    unpublishedHint: 'Activez l’approbation pour accepter des demandes',
    missingPeopleLong:
      'Il manque des personnes dans la V{{no}}, elle ne peut pas être utilisée',
    statusFilter: {
      label: 'Statut',
    },
    menu: {
      label: 'Plus d’actions pour {{name}}',
    },
  },
  designer: {
    notFound: "Cette approbation n'existe pas",
    failed: "Impossible de charger l'approbation",
    back: 'Retour aux approbations',
    inFlight_one: '{{count}} en cours',
    inFlight_other: '{{count}} en cours',
  },
  review: {
    switch: 'Changer de version',
    problemReason: {
      summaryTooMany:
        'Le résumé contient {{count}} champs ; une carte d’approbation n’affiche que les {{max}} premiers.',
    },
    conflictBadge: 'Vérifier les conflits migrés',
  },
  tabs: {
    basic: 'Informations générales',
    config: "Configuration de l'approbation",
    display: 'Titre et résumé',
    fields: 'Champs du formulaire',
    flow: 'Conception du flux',
    items: 'Demandes',
    layout: "Conception de l'interface",
    notifications: 'Notifications',
    people: 'Personnes',
    permissions: 'Droits sur les champs',
    events: 'Événements',
  },
  layout: {
    noFields: 'Cette étape n’affiche aucun champ.',
    custom: 'Personnalisé',
    steps: 'Étapes',
  },
  fields: {
    startForm: 'Formulaire de démarrage',
    empty:
      'Ajoutez un champ pour définir ce que les demandeurs peuvent saisir.',
    field: 'Champ',
    required: 'Obligatoire',
    shownAs: 'Affiché comme',
    title: 'Champs',
    optionList: 'Options : {{options}}',
    widget: {
      date: 'Sélecteur de date',
      datetime: 'Sélecteur de date et heure',
      email: "Saisie d'e-mail",
      file: "Envoi d'un fichier",
      files: 'Envoi de plusieurs fichiers',
      json: 'Éditeur JSON',
      money: 'Saisie de montant',
      multiSelect: 'Liste de cases à cocher',
      number: 'Saisie de nombre',
      percent: 'Saisie de pourcentage',
      phone: 'Saisie de téléphone',
      select: 'Liste déroulante',
      subtable: 'Tableau de lignes',
      text: 'Saisie de texte',
      textarea: 'Zone de texte',
      time: "Sélecteur d'heure",
      toggle: 'Interrupteur',
      url: "Saisie d'URL",
    },
  },
  start: {
    allUsers: 'Tous les utilisateurs',
    canStartPending: 'Décompte des personnes autorisées…',
    canStart_one: 'Peut la lancer maintenant : {{count}} personne',
    canStart_other: 'Peuvent la lancer maintenant : {{count}} personnes',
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
    example: 'Exemple :',
    hiddenAt:
      "« {{node}} » ne voit pas « {{field}} », son résumé de tâche l'omet donc.",
    insert: 'Cliquez pour insérer une variable',
    insertLabel: 'Insérer :',
    noSummary: 'Aucun champ de résumé pour le moment',
    notifyTitle: 'Nouvelle approbation : {{name}}',
    pending: 'En attente',
    preview: 'Dans la liste des tâches',
    previewHint:
      'Ce que voient les personnes de chaque étape, selon leurs droits sur les champs',
    publishHint: 'Le titre et le résumé sont enregistrés dans cette version.',
    removeSummary: 'Retirer {{name}}',
    removeVariable: 'Retirer {{name}}',
    sampleApplicant: 'Demandeur',
    summary: "Champs du résumé (jusqu'à {{max}})",
    summaryTitle: 'Résumé',
    title: 'Modèle de titre',
    titleHint:
      "Texte et champs, dans l'ordre. Cliquez sur un champ pour le retirer.",
    titlePlaceholder: 'Saisissez du texte',
    titleText: 'Texte',
    titleTextAfter: 'Texte après {{name}}',
    titleLanguage: 'Langue du titre',
    originalTitle: 'Titre d’origine',
  },
  basic: {
    enabledNoVersion:
      'Utilisez la version vérifiée pour accepter des demandes.',
    setup: {
      publish: 'Utiliser cette version',
      publishHint: 'Utilisez cette version pour accepter des demandes',
    },
    applicantGuide: 'Instructions pour les demandeurs',
    applicantGuideNote:
      "Affichées sous l'approbation sur la page Lancer et en haut du formulaire, pour que les demandeurs sachent quand et comment l'utiliser.",
    descriptionPlaceholder:
      'À quoi sert cette approbation, montré aux personnes qui la lancent',
    documentDisplay: "Affichage de l'approbation",
    entry: 'Point de lancement',
    initiatorsDescription:
      'Choisissez qui peut soumettre cette approbation depuis le centre des approbations.',
    initiatorsEmpty:
      'Aucun demandeur défini. Personne ne peut soumettre cette approbation.',
    initiatorsTitle: 'Qui peut la lancer',
    noDescription: 'Aucune description',
    preview: 'Dans le centre des approbations, sous « Lancer une approbation »',
    previewCategory: 'Affichée dans le groupe « {{category}} »',
    previewUncategorized: 'Affichée sous Autres, sans catégorie',
    unreadable: 'Impossible de lire approval.json.',
    deleted: 'L’approbation a été supprimée',
    deleteTitle: 'Supprimer cette approbation ?',
    deleteConfirm:
      'Si le répertoire de l’approbation est toujours dans Git, elle sera réimportée au prochain démarrage. Ses versions et ses paramètres sont supprimés. Saisissez {{key}} pour confirmer.',
    deleteTyped: 'La clé de l’approbation',
    delete: 'Supprimer l’approbation',
    deleteReferenced:
      'Ce flux a des demandes. Vous pouvez le désactiver, mais pas le supprimer.',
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
    sourceNode: 'Ce nœud',
    nodeOverrides_one: '{{count}} nœud personnalisé',
    nodeOverrides_other: '{{count}} nœuds personnalisés',
    nodeChannels: 'Ce nœud a ses propres paramètres de canaux.',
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
      approval: 'Approbation et nœud',
      people: 'Personnes et action',
      fields: 'Champs du formulaire',
    },
    variables: {
      document: {
        url: 'Lien de l’approbation',
        id: 'ID de l’approbation',
        title: 'Titre de l’approbation',
        refKey: 'Clé de référence',
        status: 'Statut de l’approbation',
      },
      approval: {
        key: 'Clé de l’approbation',
        name: 'Nom de l’approbation',
      },
      node: {
        key: 'Clé du nœud',
        name: 'Nom du nœud',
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
    recipientLabel: 'À : {{role}}',
    sampleNode: 'Nœud : {{node}}',
    plainTextEmail: 'E-mail en texte brut',
    sampleRef: 'Réf. {{ref}}',
    emailChannelNote: 'Le rendu réel dépend du canal e-mail',
    sample: 'Demande d’exemple',
    samplePerson: 'Alex',
    sampleComment: 'Merci de vérifier les détails.',
    invalid: 'Vérifiez {{file}} dans la vue du code.',
    missingTranslation:
      'Pas encore de traduction en {{language}}. Les destinataires qui lisent le {{language}} reçoivent le texte en {{source}} affiché ici ; modifiez-le pour le traduire.',
    inheritedFile:
      'Les valeurs par défaut de l’approbation héritent des modèles de l’application.',
    recipients: {
      todo: 'Responsable',
      unassigned: 'Administrateurs des approbations',
      cc: 'Personne en copie',
      approved: 'Demandeur',
      rejected: 'Demandeur',
      returned: 'Demandeur',
      terminated: 'Demandeur',
    },
    events: {
      todo: 'Nouvelle tâche',
      unassigned: 'Responsable manquant',
      cc: 'Copie',
      approved: 'Approuvée',
      rejected: 'Rejetée',
      returned: 'Renvoyée pour modification',
      terminated: 'Terminée',
    },
    triggers: {
      todo: 'Quand une tâche peut être traitée, prévenir son responsable.',
      unassigned:
        'Quand une tâche a besoin d’un responsable, prévenir les administrateurs des approbations.',
      cc: 'Quand une copie est créée, prévenir la personne en copie.',
      approved: 'Quand la demande est approuvée, prévenir le demandeur.',
      rejected: 'Quand la demande est rejetée, prévenir le demandeur.',
      returned:
        'Quand la demande est renvoyée pour modification, prévenir le demandeur.',
      terminated:
        'Quand un administrateur termine l’approbation, prévenir le demandeur.',
    },
  },
  fieldDesigner: {
    type: 'Type de champ',
    generatedStartForm:
      'Ce formulaire par défaut est généré à partir des champs du formulaire et de leurs autorisations à l’étape de départ.',
    recordPicker: 'Sélecteur d’enregistrement',
  },
};

export default versionDetail;
