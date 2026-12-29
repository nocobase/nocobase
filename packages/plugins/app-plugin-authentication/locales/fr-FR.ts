import type { AuditLocaleResource } from './en-US.js';

const frFR: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: 'Se connecter',
      signInWithEmail: 'Se connecter par e-mail',
      signInWithUsername: 'Se connecter avec un nom d’utilisateur',
      signUp: 'Créer un compte',
      signOut: 'Se déconnecter',
      changePassword: 'Modifier le mot de passe',
      resetPassword: 'Réinitialiser le mot de passe',
      updateProfile: 'Mettre à jour le profil',
      createApiKey: 'Créer une clé API',
      revokeApiKey: 'Révoquer une clé API',
      signInWithProvider: 'Se connecter avec un fournisseur',
      requestPasswordReset: 'Demander la réinitialisation du mot de passe',
      changeEmail: 'Modifier l’adresse e-mail',
      deleteAccount: 'Supprimer le compte',
      revokeSessions: 'Révoquer les sessions',
      linkAccount: 'Associer un compte',
      unlinkAccount: 'Dissocier un compte',
      deviceAuthorization: 'Autoriser un appareil',
      twoFactor: 'Authentification à deux facteurs',
      passkey: 'Clé d’accès',
      testAuthenticator: 'Tester une méthode de connexion',
    },
  },
  authenticators: {
    types: {
      username: 'Connexion par nom d’utilisateur',
      deviceAuthorization: 'Connexion en ligne de commande',
      bearer: 'Jeton Bearer',
      twoFactor: 'Authentification à deux facteurs',
      social: 'Connexion via un réseau social',
      oidc: 'Authentification unique (OIDC)',
    },
    fields: {
      verificationUri: 'Page d’approbation',
      verificationUriHint:
        'Où les personnes approuvent une connexion, par exemple /device.',
      expiresIn: 'Durée de validité du code',
      expiresInHint:
        'Durée pendant laquelle un code peut être approuvé, par exemple 10m.',
      interval: 'Intervalle d’interrogation',
      intervalHint:
        'Fréquence à laquelle la ligne de commande demande le résultat, par exemple 5s.',
      clientIds: 'Clients autorisés',
      clientIdsHint:
        'Clients en ligne de commande pouvant demander une connexion. nocobase-cli si le champ est vide.',
      provider: 'Fournisseur',
      clientId: 'ID client',
      clientSecret: 'Secret client',
      tenantId: 'ID du locataire',
      tenantIdHint:
        'Uniquement pour Microsoft : le locataire Entra ID dont les comptes peuvent se connecter.',
      signUp: 'Comptes inconnus',
      signUpHint:
        'Indique si la connexion avec un compte non encore associé crée un utilisateur ou si seuls les utilisateurs existants peuvent se connecter.',
      label: 'Nom sur la page de connexion',
      labelHint:
        'Texte du bouton de connexion. Le nom de la méthode si le champ est vide.',
      socialLabelHint:
        'Texte du bouton de connexion. Le nom du fournisseur, par exemple GitHub, si le champ est vide.',
      discoveryUrl: 'URL de découverte',
      discoveryUrlHint:
        'Adresse de la configuration OpenID Connect du fournisseur. Les autres adresses sont alors trouvées automatiquement.',
      authorizationUrl: 'URL d’autorisation',
      authorizationUrlHint:
        'Uniquement pour un fournisseur sans URL de découverte, avec l’URL du jeton.',
      tokenUrl: 'URL du jeton',
      userInfoUrl: 'URL des informations utilisateur',
      scopes: 'Portées',
      scopesHint:
        'Ce que l’application demande au fournisseur. openid, profile et email si le champ est vide.',
      pkce: 'PKCE',
      pkceHint:
        'Empêche une autre personne d’utiliser le code de connexion. À désactiver seulement si le fournisseur ne le prend pas en charge.',
      issuer: 'Nom dans l’application d’authentification',
      issuerHint:
        'Affiché à côté du code dans Google Authenticator, 1Password et d’autres applications. NocoBase si le champ est vide.',
      trustDeviceDays: 'Faire confiance aux appareils (jours)',
      trustDeviceDaysHint:
        'De 0 à 365. Pendant cette durée, un appareil de confiance ne demande pas de code ; avec 0, il est demandé à chaque connexion.',
    },
    signUp: {
      create: 'Créer un utilisateur',
      existing: 'Seuls les utilisateurs existants peuvent se connecter',
    },
    hints: {
      callbackUrl: 'URL de rappel',
      savedNotInUse: 'Enregistré, mais non utilisé : {{message}}',
      shadowed:
        'Une variable d’environnement impose la valeur : {{paths}}. Supprimez-la pour modifier la valeur ici.',
    },
    usedBy: {
      notificationChannel: 'Canal de notification : {{name}}',
      userSync: 'Synchronisation des utilisateurs : {{name}}',
    },
    test: {
      connected: 'La connexion fonctionne.',
      failed: 'La connexion a échoué.',
      unreachable:
        'Le fournisseur est injoignable. Vérifiez l’adresse et le réseau.',
      discoveryInvalid:
        'L’adresse n’a pas renvoyé de configuration OpenID Connect valide. Vérifiez l’URL de découverte.',
      credentialsRejected:
        'Le fournisseur a refusé l’ID client ou le secret client.',
      tokenEndpointFailed:
        'L’adresse du jeton du fournisseur n’a pas répondu comme prévu. Vérifiez l’URL du jeton.',
    },
    problems: {
      duration: '{{label}} doit être une durée, par exemple 30s, 10m ou 1h.',
      trustDeviceDays: '{{label}} doit être un nombre entier de 0 à 365.',
    },
    errors: {
      readOnly:
        'Cette application ne peut pas modifier sa configuration pendant son exécution.',
      notFound: 'Aucune méthode de connexion ne porte le nom {{name}}.',
      nameTaken: 'Le nom {{name}} est déjà utilisé. Choisissez-en un autre.',
      typeUnknown:
        'Aucun plugin de cette application ne fournit le type {{type}}.',
      singletonExists:
        'Une seule méthode de ce type est autorisée, et {{name}} existe déjà.',
      notRestorable:
        '{{name}} a été ajouté ici : il n’y a pas de définition déployée à restaurer.',
      notDeletable:
        '{{name}} ne peut pas être supprimé, car le déploiement le définit. Désactivez-le plutôt.',
      inUse:
        '{{name}} est utilisé : {{labels}}. Choisissez-y d’abord une autre méthode.',
      identityChange:
        'Cette modification peut empêcher {{total}} comptes liés de se connecter. Confirmez-la pour continuer.',
      identityChangeUsedBy:
        'Cette modification peut empêcher la synchronisation des sources qui utilisent cette méthode : {{names}}. Confirmez-la pour continuer.',
      identityChangeLinkedAndUsedBy:
        'Cette modification peut empêcher {{total}} comptes liés de se connecter et la synchronisation des sources qui utilisent cette méthode : {{names}}. Confirmez-la pour continuer.',
      lastSignInMethod:
        'C’est le dernier moyen de se connecter. Activez d’abord une autre méthode de connexion.',
      secretRequired:
        'L’adresse est celle d’un autre serveur : saisissez à nouveau le secret. Si le déploiement définit le secret, modifiez-y l’adresse.',
      testLimited: 'Trop de tests de connexion. Réessayez dans une minute.',
      testUnsupported:
        'Les méthodes de type {{type}} n’ont pas de test de connexion.',
      invalid:
        '{{name}} ne peut pas être utilisé avec ces paramètres : {{message}}',
    },
  },
};

export default frFR;
