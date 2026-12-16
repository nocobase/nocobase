import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesFrFR from '../../shared/locales/pages.fr-FR.js';

const frFR: LocaleResource<typeof enUS> = {
  ...pagesFrFR,
  content: {
    memberSyncPending:
      'Le corps n’est pas encore entièrement téléchargé. Il sera lisible après la prochaine synchronisation du membre.',
    tooLarge:
      "Le corps dépasse la limite d'affichage de 16 Mio. Ouvrez-le dans votre boîte aux lettres d'origine. Les pièces jointes peuvent toujours être téléchargées.",
    deferred:
      'Seuls les détails du message sont synchronisés. Téléchargez le corps si nécessaire.',
    failed:
      "Le contenu du message n'a pas pu être synchronisé. Les autres messages continuent de se synchroniser.",
    size: 'Taille du message : {{size}} Mio',
    retry: 'Charger le corps du message',
    loading: 'Chargement…',
    retryFailed: "Le contenu n'a pas pu être chargé. Vous pouvez réessayer.",
  },
  pagination: {
    label: 'Pagination',
    page: 'Page {{page}} · {{pageSize}} par page',
    total: 'Enregistrements {{count}}',
    pageSize: 'Lignes par page',
    perPage: '{{count}} par page',
    selectPage: 'Page {{page}}',
    jumpTo: 'Aller à la page',
    go: 'Allez',
    pageOf: 'Page {{page}} sur {{pageCount}}',
    firstPage: 'Première page',
    lastPage: 'Dernière page',
  },
  logs: {
    pagination: 'Pagination du journal',
    page: 'Page {{page}} · {{pageSize}} par page',
  },
  nav: {
    myAccounts: 'Mes boîtes mail',
    mail: 'Boîtes mail',
    unread: 'Messages non lus {{count}}',
    syncLogs: 'Journaux de synchronisation',
    sendLogs: 'Envoyer les journaux',
    devAccounts: 'Mes boîtes mail',
    devBulkSend: 'Envoi groupé',
  },
  actions: {
    refresh: 'Actualiser',
  },
  workspace: {
    pagination: 'Pages de messages',
    pageNumber: 'Page {{page}}',
    pageRange: '{{start}}-{{end}} de {{total}}',
    noResults: '0 résultats',
    accountOfMessage: 'Compte',
    clearSearch: 'Effacer la recherche',
    filter: 'Filtre',
    loadingConversation: 'Chargement de la conversation…',
    noMatchingAccounts: 'Aucun compte correspondant',
    participantHint: 'Affiche les e-mails envoyés ou reçus par cette personne.',
    participantDomainHint:
      'Saisissez une adresse complète, ou @domaine pour toutes les personnes de ce domaine.',
    removeParticipantFilter: 'Retirer le filtre de participant {{value}}',
    selectMessageHint:
      'Choisissez une conversation dans la liste, ou affinez avec Filtre.',
    batch: {
      actions: 'Actions sur les messages sélectionnés',
      addLabel: 'Ajouter un libellé',
      clear: 'Effacer la sélection',
      deleteConfirm: 'Supprimer {{count}} conversations sélectionnées ?',
      deleteDescription:
        'Les messages sont déplacés dans la corbeille ; ceux qui y sont déjà sont supprimés définitivement.',
      result: 'Réussis : {{succeeded}}. Échecs : {{failed}}.',
      select: 'Sélectionner {{subject}}',
      selectAll: 'Tout sélectionner sur cette page',
      selected: '{{count}} sélectionnés',
    },
    imapSourceRequired:
      'Ouvrez le dossier source avant de déplacer ou de supprimer ce message.',
    imapTrashMissing:
      'Ce compte ne possède pas de corbeille. Utilisez votre client de messagerie.',
    deleteUnsupported:
      'Ce compte ne permet pas la suppression. Utilisez votre client de messagerie.',
    imapScheduled: 'Annulez l’envoi programmé avant de supprimer ce brouillon.',
    invalidRecipient:
      'Corrigez l’adresse e-mail ou le nom affiché : {{value}}. Utilisez au maximum 100 destinataires par champ.',
    senderLabel: 'De',
    attachmentNumber: 'Pièce jointe {{number}}',
    pendingDelivery:
      "Ces demandes d'envoi n'ont pas pu être confirmées. Leur contenu est conservé ici.",
    reconcileDelivery: "Reprendre la demande d'envoi d'origine",
    pendingDeliveryOffline:
      "Impossible d'accéder au service de messagerie. La demande originale est toujours conservée.",
    sentContent: 'Contenu du message',
    deleteImage: "Supprimer l'image",
    scheduledSaved: 'Programmé. Affichez-le ou annulez-le dans les brouillons.',
    scheduledCancelFailed:
      "L'envoi a commencé ou l'état a changé. Actualisez pour vérifier l’état de l’envoi.",
    scheduledPending: 'Programmé',
    scheduledPendingCompact: 'Programmé',
    cancelScheduled: "Annuler l'envoi programmé",
    cancelScheduledEdit: 'Annuler la planification et modifier',
    reviewDeliveryBeforeSending:
      'Vérifiez les résultats de livraison et supprimez les destinataires déjà acceptés avant de réenvoyer.',
    deliveryReviewed: "J'ai vérifié la livraison et corrigé les destinataires",
    resizeImage: "Redimensionner l'image",
    quotedContent: 'Contenu cité',
    removeQuote: 'Supprimer le contenu cité',
    restoreQuote: 'Restaurer le contenu cité',
    quotedMessage: 'Message cité',
    uploadImage: 'Télécharger une image',
    invalidImageType: 'Choisissez une image PNG, JPEG, GIF ou WebP.',
    inlineImagesFailed:
      'Certaines images n’ont pas pu être jointes et restent intégrées au message, où certaines applications de messagerie ne les affichent pas.',
    previousPage: 'Page précédente',
    nextPage: 'Page suivante',
    submissionUnknown:
      "Le résultat de l'envoi n'a pas pu être confirmé. Vérifiez votre boîte aux lettres auprès du fournisseur avant de procéder à un nouvel envoi.",
    submissionPartial:
      "Le fournisseur a rejeté ces destinataires : {{recipients}}. Les demandes d'envoi pour les autres destinataires ont été acceptées. Renvoyez uniquement aux adresses rejetées.",
    submissionFailed:
      "Un ou plusieurs messages n'ont pas pu être envoyés. Vérifiez le résultat de la livraison avant de réessayer.",
    keepEditing: 'Continuer à éditer',
    closeDraftTitle: 'Fermer ce message ?',
    discardChanges: 'Annuler les modifications non enregistrées',
    dismiss: 'Rejeter',
    accepted: "Message en file d'attente pour livraison.",
    loadedCount: '{{count}} chargé',
    mailboxNavigation: 'Boîtes aux lettres et dossiers',
    backToMessages: 'Retour à la liste des messages',
    closeNavigation: 'Fermer la navigation dans la boîte aux lettres',
    retry: 'Réessayez',
    noAccountsTitle: 'Connectez votre première boîte aux lettres',
    connectAccount: 'Connecter le compte de messagerie',
    title: 'Boîtes mail',
    allAccounts: 'Tous les comptes',
    allMail: 'Tout le courrier',
    search: 'Rechercher du courrier',
    participant: 'Participant',
    participantPlaceholder: 'Sender, recipient or @domain',
    participantInvalid: 'Entrez une adresse e-mail complète valide ou @domain.',
    unreadOnly: 'Non lu',
    starredOnly: 'Favoris',
    folders: 'Dossiers',
    accounts: 'Comptes',
    defaultFolders: {
      inbox: 'Boîte de réception',
      sent: 'Envoyé',
      drafts: 'Brouillons',
      trash: 'Corbeille',
      junk: 'Pourriel',
      archive: 'Archiver',
    },
    systemFolders: {
      allMail: 'Tout le courrier',
      chat: 'Discussions',
      important: 'Important',
      starred: 'Favoris',
      unread: 'Non lu',
      personal: 'Personnel',
      social: 'Réseaux sociaux',
      promotions: 'Promotions',
      updates: 'Mises à jour',
      forums: 'Forums',
    },
    noAccounts:
      'Connectez une boîte mail dans Mes boîtes mail pour afficher les messages synchronisés.',
    empty: 'Aucun message ne correspond à cette vue de boîte aux lettres.',
    selectMessage: 'Sélectionnez un message pour le lire.',
    conversation: 'Messages {{count}} dans cette conversation',
    subjectCount: 'Messages {{count}} dans cette conversation',
    attachmentCount: 'Pièces jointes {{count}}',
    unknownSender: 'Expéditeur inconnu',
    noSubject: '(pas de sujet)',
    loadEarlier: 'Charger les messages précédents',
    loading: 'Chargement du courrier…',
    syncAll: 'Synchroniser toutes les boîtes aux lettres',
    incrementalRefresh: 'Synchroniser la boîte aux lettres',
    syncing: 'Synchronisation…',
    archive: 'Archiver',
    delete: 'Supprimer',
    permanentlyDelete: 'Supprimer définitivement',
    permanentlyDeleteConfirm:
      'Supprimer définitivement ce message ? Cette action ne peut pas être annulée.',
    download: 'Télécharger',
    downloadOriginal: 'Télécharger l’original',
    downloadOriginalFailed: 'Impossible de télécharger le message original.',
    downloadFailed: 'Impossible de télécharger la pièce jointe.',
    markRead: 'Marc a lu',
    markUnread: 'Marquer comme non lu',
    star: 'Étoile',
    unstar: "Supprimer l'étoile",
    collapseMessage: 'Réduire le message',
    expandMessage: 'Développer le message',
    compose: 'Rédiger',
    composerTitle: 'Nouveau message',
    replyLatest: 'Répondre au dernier message',
    forwardLatest: 'Transférer le dernier message',
    composer: {
      new: 'Nouveau message',
      reply: 'Répondre',
      forward: 'Transférer',
      edit: 'Modifier le brouillon',
    },
    closeComposer: 'Fermer l’éditeur de courrier',
    to: 'À',
    cc: 'Cc',
    bcc: 'Cci',
    showCc: 'Cc',
    showBcc: 'Cci',
    from: "De l'adresse",
    noSenders: "Aucune adresse d'expéditeur disponible",
    collapseRecipients: 'Réduire les destinataires',
    expandRecipients: 'Développer les destinataires',
    subject: 'Objet',
    messageBody: 'Écrivez un message…',
    messageBodyLabel: 'Corps du message',
    forwardedMessage: 'Message transféré',
    editor: {
      toolbar: 'Formatage',
      bold: 'Gras',
      italic: 'Italique',
      underline: 'Souligner',
      bulletList: 'Liste à puces',
      numberedList: 'Liste numérotée',
      undo: 'Annuler',
      redo: 'Refaire',
      clearFormatting: 'Effacer le formatage',
      fontSize: 'Taille de la police',
      heading: 'Niveau de titre',
      link: 'Insérer un lien',
      image: 'Insérer une image',
      normal: 'Normale',
      heading1: 'Titre 1',
      heading2: 'Titre 2',
      heading3: 'Rubrique 3',
      heading4: 'Titre 4',
      heading5: 'Titre 5',
      heading6: 'Rubrique 6',
      fontSizeSmall: 'Petit',
      fontSizeNormal: 'Normale',
      fontSizeLarge: 'Grand',
      linkAddress: 'Adresse du lien',
      imageAddress: 'Adresse de l’image',
      insert: 'Insérer',
      removeLink: 'Supprimer le lien',
      invalidAddress: 'Saisissez une adresse commençant par https://.',
    },
    scheduledAt: 'Envoyer plus tard (facultatif)',
    scheduleSendToggle: "Programmer l'envoi",
    scheduledAtRequired: "Choisissez une heure d'envoi.",
    cancel: 'Annuler',
    send: 'Envoyer',
    sending: 'Envoi…',
    scheduleSend: "Programmer l'envoi",
    saveDraft: 'Enregistrer le brouillon',
    draftSaving: 'Sauvegarde…',
    draftSaved: 'Brouillon enregistré',
    draftPending: 'Modifications non enregistrées',
    draftSaveFailed: 'Brouillon non enregistré',
    draftConflict: {
      title:
        'Le brouillon distant a changé pendant que vous étiez en train de le modifier.',
      remoteSummary: 'Version distante : {{subject}}',
      viewRemote: 'Afficher la version distante',
      attachments: 'Pièces jointes distantes {{count}}',
      useRemote:
        "Ignorer les modifications locales et utiliser l'application distante.",
    },
    unsavedChangesConfirm:
      "Ce message contient des modifications qui n'ont pas été enregistrées. Le fermer quand même ?",
    recoveryAvailable: 'Un message inachevé peut être restauré.',
    restoreDraft: 'Restaurer',
    discardRecovery: 'Jeter',
    recipientRequired: 'Ajoutez au moins un destinataire.',
    emptySubjectConfirm: 'Envoyer ce message sans objet ?',
    messageRequired: 'Ajouter un corps de message.',
    reply: 'Répondre',
    forward: 'Transférer',
    editDraft: 'Modifier le brouillon',
    applyTemplate: 'Appliquer le modèle',
    uploadingAttachment: 'Téléchargement…',
    addAttachment: 'Ajouter une pièce jointe',
    removeAttachment: 'Supprimer {{fileName}}',
    labels: 'Etiquettes',
    note: 'Note',
    notePlaceholder: 'Ajouter une note privée…',
    more: "Plus d'actions",
    saveNote: 'Enregistrer la note',
    todo: 'À faire',
    markTodo: 'Marquez comme faire',
    cancelTodo: 'Supprimer la marque de tâche',
    completeTodo: 'Marquer comme terminé',
    editNote: 'Modifier la note',
    addLabel: 'Ajouter une étiquette',
    signature: 'Signature',
    template: 'Modèle',
    defaultSignature: 'Signature par défaut',
    noSignature: 'Aucune signature',
    templateReplaceConfirm:
      'Ceci remplace le sujet et le corps du message existants. Continuer?',
  },
  templates: {
    list: 'Modèles',
    loading: 'Chargement des modèles…',
    empty: "Aucun modèle pour l'instant.",
    emptyHint: 'Créez-en un pour le réutiliser dans le composer.',
    formEyebrow: 'Configuration du modèle',
    new: 'Nouveau modèle',
    edit: 'Modifier le modèle',
    name: 'Nom du modèle',
    delete: 'Supprimer le modèle',
    deleteTitle: 'Supprimer le modèle ?',
    deleteDescription:
      'Cela supprime définitivement le modèle. Cette action ne peut pas être annulée.',
    deleting: 'Suppression…',
    close: 'Fermer',
    deleteAction: 'Supprimer {{name}}',
    add: 'Ajouter un modèle',
    save: 'Enregistrer le modèle',
    cancel: 'Annuler',
    saving: 'Sauvegarde…',
    variablesHelp:
      'Pour insérer des informations de l’enregistrement depuis lequel vous écrivez, comme le nom du client, saisissez son champ entre doubles accolades : {{record.customer.name}}. Une information absente de l’enregistrement reste telle que saisie.',
  },
  labels: {
    list: 'Etiquettes',
    loading: 'Chargement des étiquettes…',
    empty: "Pas encore d'étiquettes.",
    emptyHint: 'Créez-en un pour organiser les messages visuellement.',
    formEyebrow: 'Configuration des étiquettes',
    new: 'Nouvelle étiquette',
    edit: "Modifier l'étiquette",
    name: "Nom de l'étiquette",
    namePlaceholder: 'par ex. Clients',
    color: 'Couleur',
    colorOption: 'Choisissez {{color}}',
    preview: 'Aperçu',
    previewName: "Nom de l'étiquette",
    add: 'Ajouter une étiquette',
    save: "Enregistrer l'étiquette",
    cancel: 'Annuler',
    adding: "Ajout d'une étiquette…",
    saving: 'Sauvegarde…',
    deleting: 'Suppression…',
    delete: "Supprimer l'étiquette",
    editAction: 'Modifier {{name}}',
    deleteAction: 'Supprimer {{name}}',
    deleteTitle: "Supprimer l'étiquette ?",
    deleteDescription:
      "Cela supprime l'étiquette et la supprime de tous les messages. Les messages ne seront pas supprimés.",
    close: 'Fermer',
    colors: {
      slate: 'Ardoise',
      red: 'Rouge',
      orange: 'Orange',
      amber: 'Ambre',
      green: 'Vert',
      sky: 'Ciel',
      blue: 'Bleu',
      violet: 'Violette',
      pink: 'Rose',
    },
  },
  personal: {
    discardTitle: 'Abandonner les modifications non enregistrées ?',
    discardDescription:
      'Vos modifications ne sont pas enregistrées. Si vous continuez, elles seront perdues.',
    keepEditing: 'Continuer la modification',
    discard: 'Abandonner les modifications',
    clearSearch: 'Effacer la recherche',
    searchSignatures: 'Rechercher des signatures',
    searchTemplates: 'Rechercher des modèles',
    searchLabels: 'Rechercher des libellés',
    signatureSaved: 'Signature enregistrée',
    templateSaved: 'Modèle enregistré',
    labelSaved: 'Libellé enregistré',
    defaultSignature: 'Utiliser comme signature par défaut',
    defaultSignatureHint:
      'Ajoutée aux nouveaux messages rédigés depuis ce compte. Chaque compte a une seule signature par défaut.',
    imageTooLarge: 'Choisissez une image de 512 Ko au maximum.',
    imageUnsupported: 'Choisissez une image PNG, JPEG, GIF ou WebP.',
    goToMail: 'Aller à Boîtes mail',
    goToMailSettings: 'Aller aux paramètres des boîtes mail',
    goToAccounts: 'Aller à Comptes',
    signaturesNeedAccount:
      'Une signature appartient à un compte de messagerie. Connectez d’abord un compte.',
    moreActions: 'Plus d’actions',
    showPassword: 'Afficher le mot de passe',
    hidePassword: 'Masquer le mot de passe',
  },
  settings: {
    eyebrow: 'Communications',
    loading: 'Chargement de la configuration de la messagerie…',
    authorizationSuccess:
      'Compte connecté. Choisissez les dossiers à synchroniser pour commencer l’import des messages. La synchronisation initiale peut prendre du temps ; suivez sa progression dans les journaux de synchronisation.',
    authorizationFailure:
      "Le compte de messagerie n'a pas pu être connecté. Essayer à nouveau.",
    initialSync: {
      title: 'Date de synchronisation initiale',
      description:
        'Choisissez la date de début de synchronisation initiale pour les nouveaux comptes. La date enregistrée de chaque compte est affichée dans la liste des comptes.',
      receivedAfter: 'Importer les messages reçus après',
      pickDate: 'Choisissez une date',
    },
    syncFolders: {
      title: 'Confirmer l’étendue de la synchronisation',
      descriptionFirst:
        'Le compte est connecté. Confirmez l’étendue pour lancer la première synchronisation.',
      description:
        'Confirmez les dossiers à synchroniser. Les synchronisations automatiques utiliseront la même étendue.',
      scope: 'Étendue de la synchronisation',
      allFolders: 'Toute la boîte aux lettres',
      allFoldersHint:
        'Synchronise tous les dossiers, y compris ceux créés plus tard.',
      someFolders: 'Dossiers sélectionnés',
      someFoldersHint:
        'Synchronise uniquement les dossiers cochés ; ajoutez vous-même les nouveaux dossiers.',
      loading: 'Chargement des dossiers…',
      listingFailed:
        'Impossible de lire la liste des dossiers depuis le serveur de messagerie.',
      retry: 'Réessayer',
      waiting:
        'Récupération de la liste des dossiers auprès du serveur de messagerie…',
      selectedCount: '{{count}} dossiers sur {{total}} sélectionnés',
      selectAll: 'Tout sélectionner',
      clearAll: 'Tout désélectionner',
      emptySelection: 'Sélectionnez au moins un dossier.',
      sentHint:
        'Envoyés n’est pas sélectionné : vos propres réponses peuvent manquer dans les conversations. L’envoi de messages fonctionne toujours.',
      removeTitle: 'Supprimer les messages locaux hors de l’étendue ?',
      removeDescription:
        'Cette modification supprime {{count}} messages locaux et leurs données locales. Les messages du serveur de messagerie ne sont pas supprimés, et ceux encore dans un dossier sélectionné sont conservés.',
      back: 'Retour',
      confirm: 'Supprimer les messages locaux et synchroniser',
      saving: 'Enregistrement…',
      cancel: 'Annuler',
      submit: 'Confirmer et synchroniser',
      outcomeInitial: 'Synchronise les messages reçus depuis le {{date}}.',
      outcomeIncremental:
        'Synchronise les messages nouveaux et modifiés depuis la dernière synchronisation.',
      outcomeRescan:
        'Resynchronise avec la nouvelle étendue ; les messages existants ne sont pas ajoutés deux fois.',
      pending: 'Choisissez les dossiers pour lancer la synchronisation',
    },
    providers: {
      title: 'Connecter une boîte mail',
      description:
        'Choisissez un type de compte, puis autorisez-le ou saisissez les identifiants de la boîte aux lettres. Après la connexion, choisissez les dossiers à synchroniser ; les messages sont importés à partir de la date de synchronisation initiale. La synchronisation initiale peut prendre du temps selon le nombre de messages et le réseau. Suivez la progression dans les journaux de synchronisation.',
      accountType: 'Type de compte de messagerie',
      chooseAccountType: 'Sélectionnez un type de compte',
      emptyTitle: 'Aucun fournisseur de messagerie configuré',
      emptyDescription:
        'Demandez à un administrateur de configurer un fournisseur Gmail, Microsoft ou IMAP/SMTP.',
      connect: 'Connecter le compte',
      connecting: 'Connexion…',
      connected: '{{count}} connecté',
      configurationRequired:
        "Demandez d'abord à un administrateur de configurer ce fournisseur de messagerie",
      emailAddress: 'Adresse e-mail',
      username: "Nom d'utilisateur (facultatif)",
      usernameDescription:
        "Généralement votre adresse e-mail. Laissez vide pour utiliser l'adresse e-mail que vous avez saisie.",
      password: 'Mot de passe',
      displayName: "Nom de l'expéditeur (facultatif)",
    },
    accounts: {
      emptyTitle: 'Aucun compte connecté',
      sync: 'Synchronisation',
      syncProgress: 'Messages {{messages}} dans les lots {{pages}}',
      deactivate: 'Désactiver',
      deactivateTitle: 'Désactiver le compte de messagerie ?',
      deactivateDescription:
        "Ce compte cessera de synchroniser et d'envoyer du courrier et sera masqué dans Boîtes mail. Le courrier synchronisé restera disponible dans Boîtes mail de l'équipe. Vous pourrez réactiver le compte plus tard.",
      deactivateCancel: 'Annuler',
      deactivateConfirm: 'Désactiver le compte',
      deactivating: 'Désactivation…',
      activate: 'Activer',
      remove: 'Supprimer le compte',
      removalFailed: 'La suppression a échoué ; réessayer automatiquement',
      removing: 'Suppression…',
      removeTitle: 'Supprimer le compte de messagerie ?',
      removeDescription:
        "Cela supprimera le courrier synchronisé, les dossiers, les signatures, les enregistrements de synchronisation et les données d'autorisation stockés dans cette application. Il ne supprimera pas le courrier de votre fournisseur.",
      removeLocalDataNotice:
        'Seules les données du compte local de cette application seront supprimées.',
      removeCancel: 'Annuler',
      removeConfirm: 'Supprimer le compte',
    },
    identities: {
      title: 'Signatures de compte',
      list: 'Signature',
      loading: 'Chargement des signatures…',
      empty: "Aucune signature pour l'instant.",
      emptyHint: 'Créez-en un pour un compte de messagerie connecté.',
      formEyebrow: 'Configuration des signatures',
      new: 'Nouvelle signature',
      edit: 'Modifier la signature',
      cancel: 'Annuler',
      account: 'Compte de messagerie',
      chooseAccount: 'Sélectionnez un compte de messagerie',
      signatureFor: 'Texte de signature',
      signaturePlaceholder: 'Signature ajoutée aux messages sortants',
      saving: 'Sauvegarde…',
      save: 'Enregistrer la signature',
      name: 'Nom de la signature',
      add: 'Ajouter une signature',
      default: 'Par défaut',
      clearDefault: 'Effacer les valeurs par défaut',
      makeDefault: 'Par défaut',
      delete: 'Supprimer la signature',
      deleteTitle: 'Supprimer la signature ?',
      deleteDescription:
        'Cela supprime définitivement la signature. Cette action ne peut pas être annulée.',
      deleting: 'Suppression…',
      close: 'Fermer',
    },
    sendLogs: {
      eyebrow: 'Boîtes mail',
      title: 'Envoyer les journaux',
      description:
        'Examinez les soumissions et les résultats récents de la livraison du courrier.',
    },
  },
  dev: {
    sendHub: {
      sendSeparately: 'Envoyer séparément',
      bulkNoCopies:
        "L'envoi séparé ne prend pas en charge Cc ou Bcc. Désactivez-les pour les envoyer séparément.",
      bulkHelp:
        "Envoyer séparément crée un message indépendant pour chaque destinataire (jusqu'à 100) ; les adresses en double sont supprimées.",
      compose: 'Rédiger',
      bulk: 'Envoi groupé',
      bulkSubmitted:
        'Lot soumis. Affichez la progression de la livraison dans les journaux de messagerie.',
    },
    eyebrow: 'Outils de développement',
    title: 'Terrain de jeu du courrier',
    description:
      "Exercez les API d'envoi et de synchronisation sur un compte connecté. Cette route est exclue des versions de production.",
    accountsTitle: 'Mes boîtes mail',
    accountsDescription:
      'Connectez-vous et gérez vos comptes de messagerie et choisissez quand commencer la synchronisation des messages.',
    connectedAccountsTitle: 'Comptes connectés',
    connectedAccountsDescription:
      'Gérer les comptes de messagerie et leurs dates de synchronisation initiale enregistrées.',
    connectedAccountsEmptyDescription:
      'Sélectionnez Connecter le compte pour connecter votre première boîte aux lettres.',
    associateAccount: 'Connecter le compte',
    templateManagement: 'Modèles',
    labelManagement: 'Etiquettes',
    templateManagementTitle: 'Gestion des modèles',
    templateManagementDescription:
      'Gérer les modèles de courrier réutilisables.',
    labelManagementTitle: 'Gestion des étiquettes',
    labelManagementDescription: 'Gérer les étiquettes de courrier.',
    closePanel: 'Fermer',
    accountColumn: 'Compte',
    providerColumn: 'Fournisseur',
    statusColumn: 'Statut',
    initialSyncColumn: 'Date de début de la synchronisation initiale',
    actionsColumn: 'Actions',
    signatureManagement: 'Signature',
    signatureManagementTitle: 'Gestion des signatures',
    signatureManagementDescription:
      'Gérer les signatures pour chaque compte connecté.',
    syncLogsCategory: "Historique d'exécution",
    sendLogsCategory: 'Historique des livraisons',
    management: {
      pageSize: 'Messages par page',
      perPage: '{{count}} par page',
      providerMessageId: 'ID du message du fournisseur',
      loadMore: 'Charger plus de messages',
    },
    bulkSend: {
      previousLogs: 'Page précédente',
      nextLogs: 'Page suivante',
      category: 'Opérations',
      description:
        'Créez une soumission indépendante pour chaque destinataire et examinez chaque résultat.',
      title: 'Envoi groupé',
      sender: "De l'adresse",
      noSenders: "Aucune adresse d'expéditeur disponible",
      recipients: 'Destinataires',
      clearRecipients: 'Effacer',
      recipientPlaceholder:
        'Une adresse par ligne, ou séparée par des virgules ou des points-virgules',
      duplicatesRemoved: 'doublons supprimés',
      removeRecipient: 'Supprimer le destinataire',
      body: 'Corps du message',
      bodyPlaceholder: 'Écrivez un message pour chaque destinataire.',
      review: 'Réviser les destinataires',
      signatureSelected: 'Signature : {{name}}',
      accountRequired: "Sélectionnez un compte et une adresse d'expéditeur.",
      recipientRequired: 'Ajoutez au moins un destinataire valide.',
      invalidRecipient:
        "Supprimez ou corrigez d'abord les adresses de destinataires non valides.",
      tooManyRecipients:
        "L'envoi groupé prend en charge au maximum 100 destinataires.",
      contentRequired: "Ajoutez d'abord un sujet et un corps de message.",
      templateConfirm:
        'Ceci remplace le sujet et le corps du message existants. Continuer?',
      reviewTitle: "Vérifier l'envoi groupé",
      attachments: 'Pièces jointes',
      sendNow: 'Envoyer maintenant',
      back: "Retour à l'édition",
      confirm: 'Confirmer et envoyer',
      sending: 'Soumettre…',
      resultsTitle: 'Résultats de livraison',
      recipient: 'Destinataire',
    },
    sendPageTitle: 'Envoyer un courrier',
    sendCategory: 'Opérations',
    sendPageDescription:
      "Exercer l'envoi du mail API sur un compte connecté et son adresse principale.",
    account: 'Compte',
    send: {
      title: 'Envoyer un message',
      description:
        "Chaque soumission reçoit une nouvelle clé d'idempotence et exécute l'opération d'envoi de courrier.",
      to: 'À',
      toPlaceholder: 'alice@exemple.com, bob@exemple.com',
      from: "De l'adresse",
      noSenders: "Aucune adresse d'expéditeur disponible",
      subject: 'Objet',
      subjectPlaceholder: 'Test de courrier NocoBase',
      body: 'Corps en texte brut',
      bodyPlaceholder:
        'Ce message a été envoyé depuis la page de développement de NocoBase Mail.',
      sending: 'Soumettre…',
      submit: 'Soumettre le message',
      accepted: 'Soumission',
      templateConfirm:
        'Ceci remplace le sujet et le corps du message existants. Continuer?',
    },
    sync: {
      title: 'Synchroniser la boîte aux lettres',
      description:
        "Utilisez la synchronisation initiale limitée pour un nouveau compte. Utilisez la synchronisation incrémentielle après l'existence d'un curseur de ligne de base.",
      mode: 'Mode',
      initial: 'Initiale',
      incremental: 'Incrémentiel',
      receivedAfter: 'Importer les messages reçus après',
      start: 'Démarrer la synchronisation',
      run: 'Exécution de synchronisation',
    },
    messages: {
      title: 'Messages synchronisés',
      empty:
        "Aucun message local n'est disponible. Exécutez d’abord une synchronisation.",
      noSubject: '(pas de sujet)',
      unknownSender: 'Expéditeur inconnu',
    },
  },
  capabilities: {
    receive: 'Recevoir',
    send: 'Envoyer',
    incrementalSync: 'Synchronisation incrémentielle',
    pushNotifications: 'Notifications poussées',
    folders: 'Dossiers',
    labels: 'Étiquettes du fournisseur',
    drafts: 'Brouillons',
    moveMessage: 'Déplacer les messages',
    aliases: 'Alias',
    downloadOriginal: "Télécharger l'original",
  },
  status: {
    account: {
      connecting: 'Connexion',
      active: 'Actif',
      reauthorizationRequired: 'Réautorisation requise',
      suspended: 'Désactivé',
      revoked: 'Révoqué',
      removalFailed: 'La suppression a échoué ; réessayer automatiquement',
      removing: 'Suppression',
    },
    sync: {
      partial: 'Partiellement terminé',
      pending: 'En attente',
      running: 'En cours d’exécution',
      completed: 'Terminé',
      failed: 'Échec',
      cancelled: 'Annulé',
    },
    syncPhase: {
      preparing: 'Préparation',
      history: "Synchronisation de l'historique",
      catchUp: 'Rattraper son retard',
      incremental: 'Synchronisation incrémentielle',
      completed: 'Terminé',
    },
    submission: {
      partial: 'Partiellement accepté par le fournisseur',
      cancelled: 'Annulé',
      pending: 'En attente',
      submitting: 'Soumission',
      accepted: 'Accepté par le fournisseur',
      failed: 'Échec',
      unknown: 'Inconnu',
    },
  },
  errors: {
    messageNotFound: "Le message électronique n'a pas été trouvé.",
    requestFailed: 'La demande de courrier a échoué.',
    authorizationFailed: "Impossible de démarrer l'autorisation de messagerie.",
    syncFailed:
      'Impossible de démarrer la synchronisation des boîtes aux lettres.',
    sendFailed: 'Impossible de soumettre le message.',
    gmailRateLimitExceeded:
      'Gmail limite temporairement les demandes pour cette boîte aux lettres. Attendez avant de réessayer ; se reconnecter n’aidera pas.',
    gmailUserRateLimitExceeded:
      'Cette boîte aux lettres a atteint la limite de requêtes par utilisateur de Gmail. Attendez avant de réessayer ; la reconnexion ne résoudra pas la limite.',
    gmailDailyLimitExceeded:
      'Le quota journalier Gmail API a été atteint. Attendez que le quota soit réinitialisé ou demandez à votre administrateur Google Workspace de revoir le quota du projet.',
    gmailDomainPolicy:
      'Votre administrateur Google Workspace bloque cette opération Gmail. Demandez-leur de revoir la politique de domaine de cette application.',
    gmailInsufficientPermissions:
      "Ce compte Google n'a pas accordé les autorisations Gmail requises. Reconnectez-le et approuvez l'accès demandé.",
    gmailAuthError:
      "Google a rejeté les informations d'identification de la boîte aux lettres. Reconnectez le compte Google et réessayez.",
    gmailApiNotEnabled:
      "Le Gmail API n'est pas activé pour ce projet Google. Demandez à l'administrateur de l'application de l'activer.",
    authentication:
      "L'autorisation du compte de messagerie est invalide ou a expiré. Reconnectez le compte et réessayez.",
    configuration:
      "La configuration du fournisseur de messagerie est incomplète ou non valide. Demandez à l'administrateur de messagerie de vérifier les paramètres du compte.",
    recipient:
      'Le fournisseur de messagerie a rejeté un ou plusieurs destinataires. Vérifiez les adresses et la politique des destinataires.',
    content:
      'Le fournisseur a rejeté le contenu du message. Vérifiez la taille, le format et les pièces jointes du message.',
    rateLimit:
      'Le fournisseur de messagerie limite temporairement les demandes. Attendez avant de réessayer ; la reconnexion ne résoudra pas la limite.',
    network:
      "Le service de messagerie n'a pas pu être contacté. Vérifiez la connexion réseau et réessayez.",
    timeout:
      "Le service de messagerie n'a pas répondu à temps. Vérifiez l'état de la boîte aux lettres avant de réessayer.",
    provider:
      "Le fournisseur de messagerie a rejeté l'opération. Vérifiez les paramètres du fournisseur et le code d'erreur ci-dessous.",
    unknown:
      "L'opération de messagerie a échoué pour une raison inattendue. Partagez le code d'erreur ci-dessous avec l'administrateur de messagerie.",
  },
  configForms: {
    section: {
      title: 'Boîtes aux lettres',
      description:
        'Les fournisseurs de messagerie par lesquels les membres connectent leurs boîtes, et la synchronisation du courrier',
      providers: 'Fournisseurs de messagerie',
    },
    callback: {
      title: 'URL de redirection OAuth',
      description:
        'Enregistrez cette URL dans Google Cloud Console ou Microsoft Entra ID avant d’ajouter un fournisseur Gmail ou Microsoft 365.',
    },
    variants: {
      gmail: {
        title: 'Gmail',
        description: 'Gmail ou Google Workspace, via Google OAuth',
        hint: 'Créez dans Google Cloud Console un client OAuth de type application Web et ajoutez l’URL de redirection OAuth affichée au-dessus des fournisseurs à ses URI de redirection autorisés. Copiez ensuite ici son ID client et son code secret.',
      },
      microsoft: {
        title: 'Microsoft 365',
        description: 'Exchange Online, via Microsoft Entra ID',
        hint: 'Inscrivez une application dans Microsoft Entra ID, ajoutez l’URL de redirection OAuth affichée au-dessus des fournisseurs comme URI de redirection Web, créez un secret client, puis copiez ici l’ID d’application (client) et le secret.',
      },
      'imap-smtp': {
        title: 'IMAP / SMTP',
        description:
          'Tout service de messagerie IMAP et SMTP, comme un serveur d’entreprise',
        hint: 'Seules les adresses des serveurs sont enregistrées ici : aucun secret n’est nécessaire. Chaque membre saisit son adresse et son mot de passe ou mot de passe d’application en connectant une boîte.',
      },
    },
    fields: {
      enabled: {
        title: 'Activé',
        description:
          'Les membres peuvent connecter de nouvelles boîtes via ce fournisseur.',
      },
      clientId: {
        title: 'ID client',
      },
      clientSecret: {
        title: 'Secret client',
        description:
          'Stocké chiffré. En modification, laissez vide pour garder le secret actuel.',
      },
      scopes: {
        title: 'Portées',
        description:
          'Les portées OAuth demandées à la place de celles par défaut.',
      },
      pushTopicName: {
        title: 'Sujet Pub/Sub',
        description:
          'Le sujet Google Cloud Pub/Sub de la synchronisation en temps réel, comme projects/<project>/topics/<topic>. Définissez aussi l’URL du webhook de notification.',
      },
      tenant: {
        title: 'Locataire',
        description:
          'common, organizations ou l’ID de votre annuaire (locataire).',
      },
      imapHost: {
        title: 'Hôte IMAP',
      },
      imapPort: {
        title: 'Port IMAP',
      },
      imapSecure: {
        title: 'IMAP en TLS',
        description:
          'Se connecte en TLS dès le départ, généralement sur le port 993.',
      },
      smtpHost: {
        title: 'Hôte SMTP',
      },
      smtpPort: {
        title: 'Port SMTP',
      },
      smtpSecure: {
        title: 'SMTP en TLS',
        description:
          'Se connecte en TLS dès le départ, généralement sur le port 465.',
      },
      sentCopyMode: {
        title: 'Copie des envois',
        description:
          'server : le serveur de messagerie conserve les envois. client : l’application enregistre une copie dans Envoyés, pour les serveurs qui ne le font pas.',
      },
      automaticSyncIntervalMs: {
        title: 'Intervalle de synchronisation automatique (ms)',
        description:
          'La fréquence de synchronisation des boîtes connectées ; au moins 60000.',
      },
      syncBatchSize: {
        title: 'Messages par lot de synchronisation',
        description: 'De 1 à 200.',
      },
      logRetentionDays: {
        title: 'Conservation des journaux (jours)',
        description:
          'Durée de conservation des synchronisations et envois terminés ; 0 les garde indéfiniment.',
      },
      oauthCallbackUrl: {
        title: 'Chemin de redirection OAuth',
        description:
          'Là où Google et Microsoft reviennent après l’autorisation. À définir dans config.yml ou avec MAIL_OAUTH_CALLBACK_URL.',
      },
      oauthReturnUrl: {
        title: 'Page après l’autorisation',
        description:
          'Là où arrivent les membres après avoir connecté une boîte.',
      },
      pushEnabled: {
        title: 'Notifications push activées',
        description:
          "Active ou désactive la réception immédiate des nouveaux messages. Nécessite aussi l'URL et le secret du webhook.",
      },
      pushWebhookUrl: {
        title: 'URL du webhook de notification',
        description:
          'L’URL publique qui reçoit les notifications push de Gmail.',
      },
      pushWebhookSecret: {
        title: 'Secret du webhook de notification',
        description:
          'Vérifie que les notifications viennent de votre abonnement Pub/Sub.',
      },
      jobs: {
        title: 'Configuration des tâches',
        description:
          'La configuration de tâches sur laquelle tournent la synchronisation et les envois planifiés ; vide, elle suit jobs.default.',
      },
    },
  },
};

export default frFR;
