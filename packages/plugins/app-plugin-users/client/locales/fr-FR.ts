import auditLabels from '../../locales/fr-FR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: 'Mon compte',
    myDepartment: 'Mon service',
    nonProtected: 'Comptes non protégés (hors direction)',
  },
  actions: {
    close: 'Fermer',
    done: 'Terminé',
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
    sortDescending: 'Décroissant',
    toggleColumns: 'Afficher ou masquer les colonnes',
    view: 'Affichage',
  },
  formFeedback: {
    required: 'Remplissez ce champ.',
    invalidValue: 'Vérifiez cette valeur.',
    denied:
      'Vous ne pouvez pas envoyer ce formulaire avec vos accès actuels. Votre saisie a été conservée.',
    failed:
      'Enregistrement impossible. Votre saisie a été conservée. Réessayez.',
    field: 'Cette valeur a été refusée. Vérifiez-la et réessayez.',
    invalid: 'Vérifiez les champs signalés et réessayez.',
    network:
      'Connexion impossible. Vérifiez votre connexion et réessayez. Votre saisie a été conservée.',
  },
  listFeedback: {
    clear: 'Effacer les filtres',
    loading: 'Chargement',
    refreshFailed:
      'Échec de l’actualisation ; affichage des données précédentes',
    retry: 'Réessayer',
    retrying: 'Nouvelle tentative…',
    signIn: 'Se connecter',
    forbidden: 'Accès refusé',
    unauthenticated: 'Session expirée',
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
  management: {
    noMatch: 'Aucun utilisateur ne correspond à la recherche ou aux filtres.',
    loadFailed: 'Impossible de charger les utilisateurs',
    outcomeRetryRefused:
      'La nouvelle tentative du dernier enregistrement a été refusée pour la raison ci-dessous ; on ne sait donc toujours pas si l’enregistrement précédent a abouti. Vérifiez d’abord la liste des utilisateurs. S’il n’y figure pas, choisissez « Non enregistré, continuer » pour modifier le formulaire et l’enregistrer à nouveau.',
    assignRoleRequired:
      "Créer un utilisateur définit aussi ses rôles, et vous n'avez pas la permission d'attribuer des rôles. Demandez cette permission à un administrateur.",
    createdAt: 'Créé le',
    delete: 'Supprimer',
    deleteHint:
      'Le compte est supprimé et ne peut plus se connecter. Cette action est irréversible.',
    deleteTitle: 'Supprimer l’utilisateur « {{name}} » ?',
    edit: 'Modifier',
    hidePassword: 'Masquer le mot de passe',
    moreRoles: '+{{count}}',
    newPassword: 'Nouveau mot de passe',
    noRoleDefaultAccess:
      'Aucun rôle sélectionné. Cet utilisateur conserve l’accès dont dispose tout utilisateur connecté.',
    passwordHint: 'De {{min}} à {{max}} caractères.',
    refresh: 'Actualiser',
    resetPassword: 'Réinitialiser le mot de passe',
    resetPasswordRetry:
      'La dernière tentative n’a pas abouti. Confirmez pour renvoyer le même mot de passe.',
    resetPasswordHint:
      'Définissez un nouveau mot de passe et communiquez-le à l’utilisateur de façon sûre. Son mot de passe actuel ne fonctionnera plus.',
    resetPasswordTitle: 'Réinitialiser le mot de passe de « {{name}} » ?',
    showPassword: 'Afficher le mot de passe',
    errors: {
      roleScopeRequired:
        'Choisissez un rôle pour chaque périmètre de rôles obligatoire.',
      invalidRoleScopeValue:
        'L’un des rôles sélectionnés ne peut pas être attribué ici. Actualisez la page et choisissez à nouveau.',
      roleScopeNotFound:
        'Un périmètre de rôles n’existe plus. Actualisez la page et réessayez.',
      deletionNotConfigured:
        'Cette application ne permet pas de supprimer des utilisateurs. Désactivez plutôt le compte.',
      emailConflict:
        'Cette adresse e-mail est déjà utilisée par un autre compte.',
      invalidInvitation:
        'Une ou plusieurs adresses ne peuvent pas être invitées. Vérifiez-les et réessayez.',
      invitationClosed:
        'Cette invitation a déjà été acceptée ou révoquée. Actualisez la liste.',
      invitationLinkForbidden:
        'Seule la personne qui a envoyé l’invitation peut en obtenir le lien. Renvoyez-la plutôt par e-mail.',
      lastAssignment:
        'C’est le dernier compte ayant un rôle qui doit toujours être attribué à quelqu’un. Attribuez d’abord ce rôle à un autre compte.',
      precondition:
        'Cette action n’est pas autorisée dans l’état actuel du compte.',
      protectedRole:
        'Ce rôle est protégé et ne peut pas être attribué ou retiré ici.',
      selfDelete: 'Vous ne pouvez pas supprimer votre propre compte.',
      serviceAccountPassword:
        'Un compte de service n’a pas de mot de passe ; il se connecte uniquement avec des clés API.',
      invalidUsername:
        'Ce nom d’utilisateur ne respecte pas les règles : 3 à 30 caractères, uniquement des lettres latines sans accent, des chiffres, des traits de soulignement (_) et des points (.).',
      usernameCharacters:
        'Un nom d’utilisateur ne peut contenir que des lettres latines sans accent, des chiffres, des traits de soulignement (_) et des points (.), sans espaces, tirets ni autres caractères.',
      usernameLength:
        'Un nom d’utilisateur doit comporter entre 3 et 30 caractères.',
      usernameConflict:
        'Ce nom d’utilisateur est déjà utilisé par un autre compte.',
    },
    actions: 'Actions',
    actionsFor: 'Actions pour {{name}}',
    all: 'Tous les statuts',
    allRoles: 'Tous les rôles',
    assignedRoles: 'Rôles attribués',
    backToSource: 'Revenir à la page précédente',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    conflict:
      'La demande entre en conflit avec les données actuelles. Consultez l’enregistrement le plus récent avant de réessayer.',
    create: 'Créer',
    created: 'Utilisateur « {{name}} » créé',
    denied: 'Vous n’avez pas accès. Contactez un administrateur.',
    disable: 'Désactiver',
    disableHint:
      'Cet utilisateur ne pourra plus se connecter et ses sessions en cours prendront fin.',
    disableTitle: 'Désactiver l’utilisateur « {{name}} » ?',
    disabled: 'Désactivé',
    discardHint: 'Vos modifications non enregistrées seront perdues.',
    discardTitle: 'Abandonner les modifications ?',
    keepEditing: 'Continuer la modification',
    discardChanges: 'Abandonner les modifications',
    editUser: 'Modifier l’utilisateur',
    userDetails: 'Détails de l’utilisateur',
    close: 'Fermer',
    email: 'E-mail',
    enable: 'Activer',
    enableHint: 'Cet utilisateur pourra de nouveau se connecter.',
    enableTitle: 'Activer l’utilisateur « {{name}} » ?',
    enabled: 'Activé',
    failed: 'Impossible de terminer la demande. Réessayez.',
    identityConflict:
      'Cette adresse e-mail ou ce nom d’utilisateur est déjà utilisé.',
    invalidEmail: 'Saisissez une adresse e-mail valide',
    invalidRequest:
      'Certaines valeurs ne sont pas valides. Vérifiez votre saisie ou vos filtres, puis réessayez.',
    listChanged: 'La liste a changé. Réessayez.',
    loading: 'Chargement',
    missing: 'Cet enregistrement n’existe pas ou a été supprimé.',
    name: 'Nom',
    newUser: 'Nouvel utilisateur',
    noAssignedRoles: 'Aucun rôle attribué',
    noRoleAccess:
      'Cet utilisateur peut toujours se connecter et utiliser les fonctions de base du compte. Aucun accès métier n’est accordé par des rôles.',
    noRolesFound: 'Aucun rôle trouvé.',
    password: 'Mot de passe initial',
    passwordPolicy:
      'Le mot de passe ne respecte pas la politique de mot de passe actuelle.',
    required: 'Renseignez ce champ',
    retry: 'Réessayer',
    revokeHint:
      'Ce compte sera déconnecté de tous les navigateurs et appareils. L’utilisateur devra se reconnecter pour continuer.',
    revokeRoleHint: 'L’accès accordé par les rôles listés sera retiré.',
    revokeRoleTitle: 'Retirer des rôles à « {{name}} » ?',
    revokeSessions: 'Révoquer les sessions',
    revokeTitle: 'Révoquer les sessions de « {{name}} » ?',
    roleFilter: 'Filtrer par rôle',
    roleFilterIncomplete:
      'Choisissez à la fois un périmètre de rôles et un rôle, ou effacez les filtres.',
    save: 'Enregistrer',
    saved: '« {{name}} » enregistré',
    saving: 'Enregistrement…',
    searchRoles: 'Rechercher des rôles',
    selectRoles: 'Sélectionner des rôles',
    sessionEnded: 'Votre session a expiré. Reconnectez-vous.',
    signInAgain: 'Se reconnecter',
    status: 'Statut',
    total_one: '{{count}} utilisateur',
    total_other: '{{count}} utilisateurs',
    userActionSaved: {
      resetPassword: 'Mot de passe de « {{name}} » réinitialisé',
      delete: 'Utilisateur « {{name}} » supprimé',
      disable: 'Utilisateur « {{name}} » désactivé',
      enable: 'Utilisateur « {{name}} » activé',
      revokeSessions: 'Sessions actives de « {{name}} » révoquées',
    },
    userSearch: 'Rechercher par nom, nom d’utilisateur ou e-mail',
    clearSearch: 'Effacer la recherche',
    outcomeUnresolved:
      'Le résultat d’un enregistrement précédent de ce formulaire est inconnu et la saisie n’est plus disponible. Vérifiez d’abord dans la liste des utilisateurs s’il a été enregistré. Sinon, choisissez « Non enregistré, continuer » pour remplir à nouveau le formulaire.',
    outcomeNotSaved: 'Non enregistré, continuer',
    username: 'Nom d’utilisateur',
    usernameHint:
      '3 à 30 caractères : uniquement des lettres latines sans accent, des chiffres, des traits de soulignement (_) et des points (.).',
    outcomeUnknown:
      'Le résultat du dernier enregistrement est inconnu ; votre saisie a été conservée. Réessayez pour renvoyer le même contenu, ou vérifiez dans la liste des utilisateurs s’il a été enregistré.',
    users: 'Utilisateurs',
    usersDescription: 'Gérez les comptes, les accès et les sessions actives.',
    total_many: '{{count}} d’utilisateurs',
  },
  invitations: {
    tooManyEmails: 'Invitez au maximum {{max}} adresses à la fois.',
    assignRoleRequired:
      'Les nouveaux comptes doivent recevoir un rôle, et vous n’avez pas l’autorisation d’attribuer des rôles. Demandez cette autorisation à un administrateur.',
    actionFailed: 'Impossible de mettre à jour l’invitation',
    actionsFor: 'Actions pour l’invitation de {{email}}',
    copyLink: 'Copier le lien',
    copyManually:
      'Copie automatique impossible. Le lien est sélectionné ; copiez-le vous-même.',
    done: 'Terminé',
    emails: 'Adresses e-mail',
    emailsPlaceholder: 'Une par ligne, ou séparées par des virgules',
    emailsRequired: 'Saisissez au moins une adresse e-mail.',
    expired: 'Expirée',
    expiredAt: 'Expirée le {{date}}',
    expiresAt: 'Expire le {{date}}',
    invalidEmails: 'Adresses e-mail non valides : {{emails}}',
    invite: 'Inviter des utilisateurs',
    inviteHint:
      'Chaque adresse reçoit une invitation à créer un compte. Les adresses ayant déjà un compte sont ignorées.',
    inviteTitle: 'Inviter des utilisateurs',
    invitedBy: 'Invité par {{name}}',
    inviting: 'Invitation…',
    loadingRoles: 'Chargement des rôles que l’invitation peut attribuer…',
    linkCopied: 'Lien copié',
    linkFor: 'Lien d’invitation pour {{email}}',
    linkHint: 'Ce nouveau lien remplace le précédent, qui ne fonctionne plus.',
    linkTitle: 'Lien d’invitation pour {{email}}',
    newLink: 'Copier un nouveau lien',
    notSent:
      'L’e-mail d’invitation à {{email}} n’a pas pu être envoyé. Réessayez plus tard.',
    outcome: {
      emailSent: 'E-mail d’invitation envoyé.',
      existingUser: 'A déjà un compte ; aucune invitation créée.',
      linkOnly:
        'Aucun e-mail envoyé. Copiez le lien et partagez-le avec cette personne.',
    },
    pending: 'En attente',
    resend: 'Renvoyer l’e-mail',
    resent: 'Invitation renvoyée à {{email}}',
    results: 'Résultats des invitations',
    resultsHint: 'Résultat pour chaque adresse :',
    revoke: 'Révoquer',
    revokeHint:
      'Son lien ne fonctionnera plus. Vous pourrez inviter cette adresse plus tard.',
    revokeTitle: 'Révoquer l’invitation de {{email}} ?',
    revoked: 'Invitation de {{email}} révoquée',
    send: 'Envoyer les invitations',
    title: 'Invitations ({{count}})',
  },
  page: {
    roles: 'Rôles',
    loading: 'Chargement',
  },
  notificationTemplates: {
    invitation: {
      contributor: 'Utilisateurs',
      category: 'Comptes',
      name: "Invitation d'utilisateur",
      trigger:
        "Un administrateur invite une personne, ou renvoie une invitation, avec l'option e-mail sélectionnée.",
      recipients: "La personne invitée, à l'adresse e-mail saisie pour elle.",
      businessRule:
        "Envoyé à chaque création ou renvoi d'une invitation avec l'option e-mail sélectionnée. Aucun interrupteur séparé ne permet de le désactiver.",
      languagePolicy:
        "Rédigé dans une seule langue, choisie lors de l'invitation : la langue d'interface de la personne qui invite, sauf si une autre est choisie. Le renvoi la conserve. Si cette langue n'a pas de texte d'e-mail, l'e-mail utilise la langue par défaut de l'application et l'anglais.",
      channel: "Expéditeur de l'e-mail d'invitation",
      variables: {
        app: "Nom de l'application",
        inviter: "Nom de la personne qui a envoyé l'invitation",
        items: "Rôles ou accès accordés par l'invitation",
        date: "Date d'expiration de l'invitation, dans la langue de l'e-mail et en UTC",
        url: "Lien pour accepter l'invitation ; l'aperçu utilise un lien fictif",
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    loadNamesFailed:
      'Certaines personnes sélectionnées n’ont pas pu être chargées.',
    types: {
      users: 'Utilisateurs précis',
      role: 'Utilisateurs ayant un rôle',
    },
    conditions: 'Personnes sélectionnées',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      'Aucune personne sélectionnée pour l’instant. Choisissez des utilisateurs précis ou ajoutez des personnes par rôle, service, etc.',
    addCondition: 'Ajouter des personnes',
    anyCondition:
      'Toutes les personnes ci-dessous sont incluses ; les doublons ne sont comptés qu’une fois.',
    reorder: 'Réordonner {{label}}',
    remove: 'Supprimer {{label}}',
    unknownType:
      'Le mode de sélection « {{type}} » n’est pas disponible dans cette application. Supprimez-le ou installez le plugin qui le fournit.',
    preview: 'Aperçu des utilisateurs',
    previewing: 'Aperçu en cours…',
    previewResult: 'Résultat de l’aperçu',
    subject: 'la personne concernée',
    previewFor: 'Aperçu pour',
    previewForPlaceholder: 'Rechercher une personne par nom',
    trace: {
      title: 'Comment ils ont été trouvés',
      separator: ', ',
      more: 'et {{count}} de plus',
      nobody: 'personne',
      withheld:
        'Vous n’êtes pas autorisé à voir les personnes et les services de cette sélection.',
      passed: '{{step}} ({{people}})',
      noted: '{{step}} ({{note}})',
    },
    previewRefused:
      'Une sélection n’a pas pu être résolue. Corrigez la sélection signalée et relancez l’aperçu.',
    resolvedCount_one: '{{count}} utilisateur',
    resolvedCount_other: '{{count}} utilisateurs',
    andMore_one: 'et {{count}} de plus',
    andMore_other: 'et {{count}} de plus',
    resolvedCount_many: '{{count}} d’utilisateurs',
    andMore_many: 'et {{count}} de plus',
    searchUsers: 'Rechercher des utilisateurs par nom',
    searchUsersFor: 'Rechercher des utilisateurs pour {{label}}',
    unavailableUser: 'Utilisateur indisponible',
    loading: 'Chargement…',
    searching: 'Recherche…',
    loadMore: 'Charger plus ({{shown}} sur {{total}})',
    noUsersFound: 'Aucun utilisateur trouvé',
    loadUsersFailed: 'Impossible de charger les utilisateurs.',
    searchRoles: 'Rechercher des rôles',
    searchRolesFor: 'Rechercher des rôles pour {{label}}',
    roleScopeFor: 'Type de rôle pour {{label}}',
    multipleRoles: 'Plusieurs rôles',
    noRolesFound: 'Aucun rôle trouvé',
    loadRolesFailed: 'Impossible de charger les rôles.',
    missingRole: 'Rôle supprimé : {{role}}',
    missingRoleScope: 'Le type de rôle « {{scope}} » n’existe plus.',
    invalidCondition:
      'Les paramètres enregistrés de cette sélection ne sont pas valides. Réinitialisez-la ou supprimez-la.',
    resetCondition: 'Réinitialiser la sélection',
    errors: {
      incomplete: 'Complétez cette sélection ou supprimez-la.',
      unavailable: 'Ce mode de sélection est indisponible ici.',
      typeNotFound: 'Ce mode de sélection n’est pas disponible sur le serveur.',
      subjectRequired:
        'Cette sélection dépend de la personne pour laquelle elle est calculée, et personne n’a été choisi.',
      referenceNotFound:
        'Un élément auquel cette sélection fait référence n’existe plus, comme un rôle supprimé. Modifiez-la ou supprimez-la.',
      invalidParams: 'Cette sélection est incomplète ou invalide.',
      previewFailed:
        'Impossible d’afficher l’aperçu des utilisateurs. Réessayez.',
      previewForbidden:
        'L’aperçu des utilisateurs nécessite l’autorisation de voir les utilisateurs.',
      previewForForbidden:
        'L’aperçu pour une autre personne nécessite l’autorisation de modifier cet utilisateur.',
      previewSubjectMissing:
        'Cet utilisateur n’existe plus. Choisissez quelqu’un d’autre.',
    },
  },
  accept: {
    passwordTooLong:
      'Le mot de passe peut contenir au maximum {{max}} caractères.',
    signInFailed: 'Votre compte a été créé, mais la connexion a échoué.',
    summarySeparator: ', ',
    title: "Accepter l'invitation",
    language: 'Langue',
    description: '{{inviter}} vous a invité.',
    summary: 'Vous rejoindrez également : {{items}}',
    loading: "Chargement de l'invitation…",
    email: 'E-mail',
    name: 'Nom',
    username: 'Nom d’utilisateur (facultatif)',
    outcomeUnknown:
      'Nous n’avons pas pu confirmer la création de votre compte. Votre saisie a été conservée. Réessayez pour renvoyer les mêmes informations ; cela ne crée jamais un second compte.',
    usernameHint:
      'Vous pouvez utiliser ce nom d’utilisateur pour vous connecter. 3 à 30 caractères : uniquement des lettres latines sans accent, des chiffres, des traits de soulignement (_) et des points (.).',
    password: 'Mot de passe',
    nameRequired: 'Entrez votre nom.',
    passwordTooShort:
      'Le mot de passe doit contenir au moins {{min}} caractères.',
    submit: 'Créer un compte et rejoindre',
    join: "Accepter l'invitation",
    submitting: 'Rejoindre…',
    signedIn:
      'Vous êtes connecté en tant que {{name}}. Déconnectez-vous pour accepter cette invitation avec un nouveau compte.',
    signOut: 'Se déconnecter',
    signOutFailed: 'Impossible de se déconnecter.',
    existingAccount:
      'Cette adresse possède déjà un compte. Connectez-vous avec pour continuer.',
    alreadyHaveAccount: 'Vous avez déjà un compte ? Connectez-vous',
    goToLogin: 'Allez vous connecter',
    signOutAndSignIn: 'Se déconnecter et aller se connecter',
    verifyEmail:
      'Votre compte a été créé. Un e-mail de vérification a été envoyé à {{email}}. Ouvrez le lien qu’il contient, puis connectez-vous.',
    resendVerification: 'Renvoyer l’e-mail de vérification',
    verificationResent:
      'L’e-mail de vérification a été renvoyé à {{email}}. Ouvrez le lien qu’il contient, puis connectez-vous.',
    accountCreated: 'Votre compte a été créé. Connectez-vous pour continuer.',
    errors: {
      notFound: "Ce lien d'invitation n'est pas valide.",
      expired: 'Cette invitation a expiré. Demandez-en un nouveau.',
      accepted: 'Cette invitation a déjà été acceptée.',
      revoked: 'Cette invitation a été révoquée.',
      password: 'Le mot de passe ne répond pas aux exigences.',
      usernameConflict:
        'Ce nom est déjà utilisé comme nom d’utilisateur ou adresse e-mail. Choisissez-en un autre.',
      accountConflict: 'Un compte avec cette adresse ne peut pas être créé.',
      failed: "Quelque chose s'est mal passé. Veuillez réessayer.",
    },
  },
};

export default frFR;
