import auditLabels from '../../locales/fr-FR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: "Quelque chose s'est mal passé. Veuillez réessayer.",
    network:
      "Impossible d'atteindre le serveur. Vérifiez votre connexion et réessayez.",
    rateLimited:
      'Trop de tentatives. Veuillez patienter un moment et réessayer.',
    INVALID_EMAIL_OR_PASSWORD: 'E-mail ou mot de passe incorrect.',
    INVALID_USERNAME_OR_PASSWORD:
      "Nom d'utilisateur ou mot de passe incorrect.",
    INVALID_PASSWORD: 'Mot de passe incorrect.',
    INVALID_EMAIL: 'Entrez une adresse e-mail valide.',
    INVALID_USERNAME:
      "Les noms d'utilisateur ne peuvent contenir que des lettres, des chiffres, des traits de soulignement et des points.",
    USERNAME_TOO_SHORT: "Ce nom d'utilisateur est trop court.",
    USERNAME_TOO_LONG: "Ce nom d'utilisateur est trop long.",
    USERNAME_IS_ALREADY_TAKEN: "Ce nom d'utilisateur est déjà pris.",
    USER_ALREADY_EXISTS: 'Un compte avec cette adresse e-mail existe déjà.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      'Un compte avec cette adresse e-mail existe déjà. Utilisez un autre e-mail.',
    PASSWORD_TOO_SHORT: 'Ce mot de passe est trop court.',
    RESET_PASSWORD_DISABLED:
      "La réinitialisation du mot de passe en libre-service n'est pas activée. Contactez un administrateur pour réinitialiser votre mot de passe.",
    PASSWORD_TOO_LONG: 'Ce mot de passe est trop long.',
    EMAIL_NOT_VERIFIED:
      'Vérifiez votre adresse e-mail avant de vous connecter.',
    INVALID_TOKEN: "Ce lien n'est pas valide ou a expiré.",
    TOKEN_EXPIRED: 'Ce lien a expiré.',
    ACCOUNT_DISABLED:
      'Ce compte est désactivé. Contactez votre administrateur.',
    SERVICE_ACCOUNT_NO_LOGIN:
      'Un compte de service ne peut pas se connecter ; il agit uniquement via les clés API.',
    invalidOriginWithAddress:
      "Cette origine n'est pas fiable. Définissez app.publicOrigin dans config.yml sur {{origin}}, redémarrez l'application et réessayez.",
    INVALID_ORIGIN:
      "Cette origine n'est pas fiable. Vérifiez app.publicOrigin dans config.yml, redémarrez l'application et réessayez.",
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'Vous ne pouvez pas dissocier votre seule méthode de connexion.',
    INVALID_CSRF_ORIGIN:
      "Cette demande provenait d'un autre site et a été refusée. Actualisez la page et réessayez.",
    SESSION_NOT_FRESH:
      'Pour votre sécurité, déconnectez-vous puis reconnectez-vous, et réessayez.',
    ACCOUNT_NOT_FOUND:
      'Ce compte est introuvable. Actualisez la page et réessayez.',
    APP_ACCESS_DENIED: "Votre compte n'a pas accès à cette application.",
  },
  settings: {
    title: 'Authentification',
    navigationDescription:
      "Comment les personnes se connectent, s'inscrivent, récupèrent leur mot de passe et restent connectées.",
    description:
      'Qui peut se connecter et comment, si les personnes peuvent s’inscrire, comment les mots de passe sont récupérés et combien de temps dure une connexion. Modifiez ici les réglages d’inscription, de mot de passe et de session : une modification enregistrée s’applique aussitôt aux nouvelles connexions et requêtes. Les méthodes de connexion sont ajoutées dans le code et listées ici.',
    loadFailed: "Impossible de charger les paramètres d'authentification.",
    retry: 'Réessayer',
    yes: 'Oui',
    no: 'Non',
    source: {
      env: "Variable d'environnement",
      file: 'config.yml',
      code: 'Code',
      default: 'Par défaut',
      store: 'Enregistré ici',
    },
    columns: {
      source: 'Source',
      method: 'Méthode',
      config: 'Configuration',
      status: 'Statut',
    },
    duration: {
      days_one: '{{count}} jour',
      days_many: '{{count}} jours',
      days_other: '{{count}} jours',
      hours_one: '{{count}} heure',
      hours_many: '{{count}} heures',
      hours_other: '{{count}} heures',
      minutes_one: '{{count}} minute',
      minutes_many: '{{count}} minutes',
      minutes_other: '{{count}} minutes',
      seconds_one: '{{count}} seconde',
      seconds_many: '{{count}} secondes',
      seconds_other: '{{count}} secondes',
    },
    tabs: {
      methods: 'Méthodes de connexion',
      registration: 'Inscription',
      password: 'Mot de passe et récupération',
      session: 'Sessions et sécurité',
    },
    issues: {
      title_one: '{{count}} élément demande de l’attention',
      title_many: '{{count}} éléments demandent de l’attention',
      title_other: '{{count}} éléments demandent de l’attention',
      passwordResetUnavailable:
        'La récupération du mot de passe est désactivée : les personnes qui oublient leur mot de passe doivent demander sa réinitialisation à un administrateur.',
      publicOriginMissing:
        "app.publicOrigin n'est pas défini : les liens dans les e-mails et les URL de rappel de connexion tierce ne peuvent pas être construits.",
      registrationFeedback:
        "S'inscrire avec une adresse e-mail qui a déjà un compte ne donne aucune indication à la personne. Activez la connexion après l'inscription, la vérification de l'e-mail ou un avis aux utilisateurs existants.",
      view: 'Afficher',
    },
    status: {
      enabled: 'Activé',
      incomplete: 'Incomplet',
      notConfigured: 'Non configuré',
    },
    methods: {
      details: 'Détails',
      howToEnable: 'Comment activer',
      addProvider: 'Ajouter un fournisseur',
      missingSettings: '{{provider}} : {{settings}} manquant',
      migration: 'Migration de base de données',
      noteRedeploy:
        'Activer une méthode de connexion demande de modifier le code ou la configuration puis de redéployer ; les méthodes qui ajoutent des tables (authentification à deux facteurs, clés d’accès) demandent aussi une migration de la base de données.',
      noteUsers:
        "Désactivez un utilisateur, réinitialisez son mot de passe ou révoquez ses sessions depuis le menu d'actions de sa ligne dans Utilisateurs.",
      password: {
        title: 'Mot de passe',
        descriptionEmail: 'E-mail et mot de passe',
        description: "E-mail ou nom d'utilisateur et mot de passe",
      },
      device: {
        title: 'Connexion en ligne de commande',
        description:
          'Approuver dans le navigateur la connexion d’un outil en ligne de commande (/device)',
      },
      apiKey: {
        title: 'Clés API',
        description: "Les programmes appellent l'API sans la page de connexion",
      },
      sso: {
        title: 'Authentification unique (OIDC)',
        description:
          'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID et plus encore',
      },
      social: {
        title: 'Comptes sociaux',
        description: 'Google, GitHub, Microsoft et plus encore',
      },
      twoFactor: {
        title: 'Authentification à deux facteurs',
        description: 'Saisir un code à usage unique après le mot de passe',
      },
      passkey: {
        title: "Clés d'accès",
        description:
          'Se connecter avec une empreinte digitale, le visage ou une clé de sécurité',
      },
    },
    signInPage: {
      title: 'Ce qu’affiche la page de connexion',
      password: "E-mail ou nom d'utilisateur et mot de passe",
      signUp: 'Pas de compte ? Inscrivez-vous',
      forgotPassword: 'Mot de passe oublié',
      providers: 'Se connecter avec {{names}}',
      noProviders: 'Boutons de connexion tierce',
      noButton: 'configuré, aucun bouton sur la page de connexion',
      notRendered: 'activé, mais votre page de connexion ne l’affiche pas',
      hidden: 'non affiché',
    },
    registration: {
      title: 'Auto-inscription',
      selfSignUp: "Les personnes peuvent s'inscrire elles-mêmes",
      selfSignUpHint:
        'La page de connexion affiche « Pas de compte ? S’inscrire ». Le désactiver masque l’entrée et le serveur refuse les inscriptions ; il peut être réactivé plus tard.',
      allowed: 'Autorisée',
      notAllowed: 'Non autorisée',
      autoSignIn: "Connecté juste après l'inscription",
      requireEmailVerification: "Vérification de l'e-mail",
      requireEmailVerificationHint:
        'Les nouveaux comptes confirment leur adresse e-mail avant de pouvoir se connecter.',
      required: 'Obligatoire',
      notRequired: 'Non obligatoire',
      invite: 'Invitations',
      inviteAction: 'Inviter dans Utilisateurs',
      inviteDescription:
        "Lorsque l'auto-inscription est désactivée, les nouveaux membres rejoignent l'application via un lien d'invitation envoyé depuis Utilisateurs.",
      autoSignInHint:
        'Les personnes sont connectées dès leur inscription. Si cette option et la vérification de l’e-mail sont désactivées, s’inscrire avec un e-mail qui a déjà un compte n’indique rien à la personne.',
      requireEmailVerificationNoSender:
        'Les nouveaux comptes confirment leur adresse e-mail avant de pouvoir se connecter. Demande un expéditeur d’e-mails de vérification, que l’application n’a pas encore.',
      inviteLabel: 'Liens d’invitation',
      inviteValue: 'Envoyés depuis Utilisateurs',
    },
    password: {
      title: 'Règles du mot de passe',
      username: "Nom d'utilisateur",
      usernameValue:
        '{{min}} à {{max}} lettres, chiffres, traits de soulignement ou points, insensible à la casse',
      minLength: 'Longueur minimale',
      minLengthHint:
        'Les mots de passe plus courts sont refusés à l’inscription, au changement ou à la réinitialisation.',
      maxLength: 'Longueur maximale',
      maxLengthHint: 'Les mots de passe plus longs sont refusés.',
      characters: 'caractères',
      usernameHint: 'Défini par username() dans le code.',
    },
    reset: {
      title: 'Mot de passe oublié (récupération par e-mail)',
      off: 'Désactivée',
      custom:
        "L'application envoie les e-mails de réinitialisation avec son propre rappel sendResetPassword, qui prévaut sur les vérifications ci-dessous.",
      enabled: 'Récupération par e-mail',
      senderMailer: "Utilise l'expéditeur {{name}}",
      senderInline: 'Utilise auth.email ({{provider}})',
      sender_legacyChannel: 'Utilise un ancien canal de notification',
      sender_custom: "Le rappel propre à l'application",
      sender_none: "Aucun service d'envoi d'e-mails n'est configuré",
      publicOrigin: "Adresse publique de l'application",
      publicOriginMissing:
        'non définie, les liens de réinitialisation ne peuvent donc pas être construits',
      availableNote:
        'La page de connexion affiche « Mot de passe oublié », et les personnes réinitialisent leur mot de passe depuis le lien reçu par e-mail.',
      unavailableNote:
        'La page de connexion n’affiche « Mot de passe oublié » que lorsque cette option est activée, qu’un expéditeur est choisi et que l’adresse publique est définie. D’ici là, les personnes qui oublient leur mot de passe demandent à un administrateur de le réinitialiser dans Utilisateurs.',
      customLabel: 'E-mails de réinitialisation',
      mailer: 'Expéditeur des e-mails de réinitialisation',
      mailerHint:
        'Utilisé : {{sender}}. Les e-mails de réinitialisation sont limités par adresse e-mail et adresse IP.',
      mailerMissing:
        'Aucun expéditeur n’est encore disponible ; ajoutez d’abord un expéditeur à l’application.',
      mailerDeployment: 'Selon le déploiement',
      mailerDeploymentNamed: 'Selon le déploiement ({{name}})',
      mailerDefault: '{{name}} (par défaut)',
      publicOriginHint:
        'Les liens des e-mails de réinitialisation en sont construits. Définissez app.publicOrigin dans le déploiement.',
    },
    session: {
      title: 'Sessions',
      expiresIn: 'Rester connecté pendant',
      expiresInHint:
        'Durée d’une connexion ; elle est prolongée automatiquement pendant l’utilisation.',
      updateAge: 'Intervalle de rafraîchissement',
      updateAgeValue: 'Au plus une fois toutes les {{duration}}',
      storage: 'Stockées dans',
      storageHint:
        'La base de données conserve les sessions après un redémarrage et permet à un administrateur de les révoquer dans Utilisateurs.',
      storage_database: 'Base de données',
      storage_cache: 'Cache uniquement',
      cookieCache: 'Cache de cookie',
      cookieCacheHint:
        "Lorsqu'il est activé, un appareil déconnecté reste connecté jusqu'à l'expiration de sa session en cache.",
      cookie: 'Cookie',
      httpsOnly: 'HTTPS uniquement',
      httpAndHttps: 'HTTP et HTTPS',
      updateAgeHint:
        'Une session utilisée est prolongée au plus à cette fréquence. Ne peut pas dépasser la durée de connexion.',
      cookieHint:
        'Défini par le déploiement : changer les attributs du cookie déconnecte tout le monde.',
    },
    security: {
      title: 'Clés et cookies',
      signingKeys: 'Clés de signature',
      signingKeysHint:
        'Gérées dans les secrets de l’application et jamais affichées ici. Retirer une ancienne version déconnecte tout le monde.',
      keys_authSecret: 'Un seul auth.secret, sans versions',
      keys_authSecrets_one:
        'Défini dans auth.secrets · actuelle v{{version}}, {{count}} ancienne version conservée',
      keys_authSecrets_many:
        'Défini dans auth.secrets · actuelle v{{version}}, {{count}} anciennes versions conservées',
      keys_authSecrets_other:
        'Défini dans auth.secrets · actuelle v{{version}}, {{count}} anciennes versions conservées',
      keys_secretsKeys_one:
        'Dérivée de secrets.keys · actuelle v{{version}}, {{count}} ancienne version conservée',
      keys_secretsKeys_many:
        'Dérivée de secrets.keys · actuelle v{{version}}, {{count}} anciennes versions conservées',
      keys_secretsKeys_other:
        'Dérivée de secrets.keys · actuelle v{{version}}, {{count}} anciennes versions conservées',
      oauthTokens: 'Jetons tiers',
      encrypted: 'Stockés chiffrés',
      notEncrypted: 'Stockés non chiffrés',
      rateLimit: 'Limite de débit de connexion',
      rateLimitHint:
        'Limite la fréquence à laquelle les requêtes de connexion et d’authentification d’une même adresse sont acceptées.',
      rateLimitEnabled: 'Limiter les requêtes',
      rateLimitWindow: 'Fenêtre de temps',
      rateLimitWindowHint: 'Les requêtes sont comptées sur cette période.',
      rateLimitMax: 'Requêtes par fenêtre',
      rateLimitMaxHint:
        'Les requêtes suivantes de la même adresse sont refusées jusqu’à la fin de la fenêtre.',
      requests: 'requêtes',
      oauthTokensHint:
        'Défini par le déploiement : le modifier rend illisibles les jetons déjà enregistrés.',
    },
    blocked: {
      title: 'Comptes qui ne peuvent pas se connecter',
      disabled: 'Utilisateurs désactivés',
      disabledDescription:
        'La connexion indique que le compte est désactivé ; leurs appareils connectés sont déconnectés et leurs connexions en temps réel fermées.',
      service: 'Comptes de service',
      serviceDescription:
        "Les identités derrière les clés API système ; elles n'appellent l'API qu'avec des clés et ne peuvent pas se connecter avec un mot de passe ou l'authentification unique.",
      cannotSignIn: 'Connexion impossible',
    },
    off: 'Désactivé',
    form: {
      unsaved: 'Modifications non enregistrées',
      discard: 'Annuler les modifications',
      save: 'Enregistrer',
      saved: 'Réglages enregistrés',
      savedNow:
        'Les nouvelles connexions et requêtes les utilisent dès maintenant.',
      shadowed:
        'Pas encore utilisé : la variable d’environnement {{name}} le définit toujours.',
      overridden: 'Pas encore utilisé : le déploiement le définit toujours.',
      discardTitle: 'Abandonner les modifications non enregistrées ?',
      discardDescription:
        'Vos modifications ne sont pas enregistrées. Si vous continuez, elles seront perdues.',
      keepEditing: 'Continuer la modification',
      readOnlyFrom: 'Non modifiable ici · défini par',
      unit: 'Unité',
      units: {
        seconds: 'secondes',
        minutes: 'minutes',
        hours: 'heures',
        days: 'jours',
      },
      viewOnly:
        'Vous pouvez consulter ces réglages mais pas les modifier : il faut l’autorisation Configurer d’Authentification.',
      storeDisabled:
        'Ces réglages ne peuvent pas être enregistrés ici, car l’application n’a pas de stockage de configuration. Modifiez-les dans config.yml et redémarrez.',
      noStore:
        'Ces réglages ne peuvent pas être modifiés pendant que l’application tourne. Modifiez-les dans config.yml et redémarrez.',
      errors: {
        range: 'Saisissez un nombre entier de {{min}} à {{max}}.',
        durationRange: 'Saisissez une durée de {{min}} à {{max}}.',
        minAboveMax:
          'La longueur minimale ne peut pas dépasser la longueur maximale.',
        updateAgeAboveExpiry: 'Ne peut pas dépasser la durée de connexion.',
        noVerificationSender:
          'L’application ne peut pas encore envoyer d’e-mails de vérification. Ajoutez un expéditeur de vérification dans le code (emailVerification.sendVerificationEmail) avant de l’activer.',
        invalid: 'Cette valeur n’a pas été acceptée.',
        conflict:
          'Quelqu’un a modifié ces réglages avant vous. Ses valeurs sont chargées et vos modifications conservées ; vérifiez-les et enregistrez à nouveau.',
        readOnly: 'Ces réglages ne peuvent pas être enregistrés ici.',
        locked:
          'Un réglage modifié est fixé par le déploiement et ne peut pas être changé ici.',
        forbidden: 'Vous n’avez pas l’autorisation de modifier ces réglages.',
        failed: 'Impossible d’enregistrer les réglages. Réessayez.',
      },
    },
  },
  guide: {
    handOver: 'Confier à un agent',
    promptHint:
      'Rempli à partir de la configuration de cette application ; modifiez-le avant de le copier si nécessaire.',
    publicOriginMissing:
      "app.publicOrigin n'est pas défini, le prompt utilise donc l'adresse que vous consultez ({{origin}}). Vérifiez qu'il s'agit bien de l'adresse publique.",
    notes: 'Remarques',
    after: 'Après le déploiement',
    twoFactor: {
      title: "Activer l'authentification à deux facteurs",
      description:
        "Une fois activée, les personnes configurent une application d'authentification dans Compte et sécurité et, après leur mot de passe, saisissent un code à 6 chiffres. Cela demande une modification du code, une migration de base de données et un redéploiement : donnez le prompt ci-dessous à votre agent de développement (Claude Code, Codex, etc., dans le dépôt de l'application). Cette page n'enregistre rien.",
      note1:
        "Personne n'est obligé de l'utiliser : chacun la configure pour soi dans Compte et sécurité.",
      after:
        'Sous Méthodes de connexion, la ligne affiche Activé, et Compte et sécurité affiche une section Authentification à deux facteurs.',
    },
    passkey: {
      title: "Activer les clés d'accès",
      description:
        "Une fois activées, les personnes ajoutent une clé d'accès (empreinte digitale, visage ou clé de sécurité) dans Compte et sécurité, et la page de connexion propose « Se connecter avec une clé d'accès ». Cela demande une modification du code, une migration de base de données et un redéploiement : donnez le prompt ci-dessous à votre agent de développement (Claude Code, Codex, etc., dans le dépôt de l'application). Cette page n'enregistre rien.",
      note1:
        "Les clés d'accès ne fonctionnent qu'en HTTPS (sauf localhost) ; sinon le navigateur les refuse.",
      note2:
        "Changer de domaine après le déploiement invalide toutes les clés d'accès déjà ajoutées.",
      after:
        "Sous Méthodes de connexion, la ligne affiche Activé, la page de connexion propose « Se connecter avec une clé d'accès », et Compte et sécurité affiche une section Clés d'accès.",
    },
  },
  prompt: {
    title: 'Prompt',
    copy: 'Copier le prompt',
    label: 'Prompt pour votre agent de développement',
    followSignIn:
      'Suivez la référence « Adding sign-in methods » du Skill nocobase-app-plugin-authentication :',
    followPlugin:
      'Suivez la référence « Enabling an official Better Auth plugin » du Skill nocobase-app-plugin-authentication :',
    discoveryUnknown:
      "(l'URL de découverte OIDC que publie {{name}}, se terminant par /.well-known/openid-configuration)",
    sso: {
      intro:
        "Activez l'authentification unique avec {{name}} dans cette application NocoBase (Better Auth genericOAuth, OIDC).",
      add: "Dans server/config/auth.ts, ajoutez genericOAuth de better-auth/plugins aux plugins, en conservant les plugins déjà présents, avec providerId {{id}} et discoveryUrl {{discovery}}. Lisez clientId et clientSecret depuis les variables d'environnement {{prefix}}_CLIENT_ID et {{prefix}}_CLIENT_SECRET ; ne les écrivez jamais dans le code. Le navigateur n'a besoin d'aucun plugin client : la connexion et l'association passent par signIn.social et linkSocial.",
    },
    application:
      "L'application est {{appName}}, accessible à l'adresse {{origin}}.",
    oauth: {
      intro:
        "Activez la connexion avec {{name}} dans cette application NocoBase. {{name}} ne fait pas partie des fournisseurs sociaux intégrés de Better Auth ; connectez-le donc avec le plugin OAuth générique (genericOAuth, OAuth 2.0 ou OIDC) plutôt qu'avec socialProviders, qui n'accepte que les identifiants intégrés.",
      add: "Dans server/config/auth.ts, ajoutez genericOAuth de better-auth/plugins aux plugins, en conservant les plugins déjà présents, avec providerId {{id}}. Si {{name}} publie la découverte OIDC, définissez son discoveryUrl sans accountSubject : Better Auth prend l'identifiant du compte dans la revendication sub. Sinon, définissez authorizationUrl, tokenUrl et userInfoUrl d'après la documentation de {{name}} : Better Auth lit alors l'identifiant du compte dans le champ id des informations utilisateur, et ce n'est que si {{name}} nomme autrement son identifiant de compte stable, par exemple user_id, que vous ajoutez accountSubject lisant ce champ, par exemple ({ profile }) => String(profile.user_id). N'utilisez mapProfileToUser que pour les données de profil comme email, name et image. Lisez clientId et clientSecret depuis les variables d'environnement {{prefix}}_CLIENT_ID et {{prefix}}_CLIENT_SECRET ; ne les écrivez jamais dans le code. Le navigateur n'a besoin d'aucun plugin client : la connexion et l'association passent par signIn.social et linkSocial.",
    },
    social: {
      intro:
        'Activez la connexion avec {{name}} dans cette application NocoBase (Better Auth socialProviders.{{id}}).',
      add: "Dans server/config/auth.ts, ajoutez {{id}} à socialProviders. Lisez clientId et clientSecret depuis les variables d'environnement {{prefix}}_CLIENT_ID et {{prefix}}_CLIENT_SECRET ; ne les écrivez jamais dans le code.",
    },
    firstSignIn: {
      create:
        "Première connexion : créer automatiquement un compte, avec les mêmes rôles que l'auto-inscription (disableSignUp: false).",
      existing:
        "Première connexion : comptes existants uniquement (disableSignUp: true). Les personnes sont d'abord invitées dans Utilisateurs et associent {{name}} dans Compte et sécurité avant de se connecter avec.",
    },
    matching:
      "Faites correspondre les comptes selon l'identité du fournisseur (issuer + subject) et ne les fusionnez jamais avec un utilisateur existant par e-mail : définissez account.accountLinking.disableImplicitLinking: true.",
    callback:
      "L'URL de rappel est {{callback}}. Assurez-vous que app.publicOrigin vaut {{origin}}.",
    checkProvider:
      "Vérifiez que la page de connexion affiche « Se connecter avec {{name}} » (nommez aussi le fournisseur dans authentication({ signInButtons })) et que Compte et sécurité permet d'associer et de dissocier {{name}}.",
    testsProvider:
      'Ajoutez un test du parcours de connexion et exécutez lint, typecheck, test et build. Aucune migration de base de données n’est nécessaire.',
    configIntro: 'Configuration de départ :',
    config: {
      noImplicitLinking:
        'ne jamais lier une connexion à un utilisateur existant par e-mail',
      chooseOne: "Utilisez l'une des deux.",
      discovery:
        "A. Le fournisseur publie la découverte OIDC : Better Auth prend l'ID de compte dans la revendication sub ; ne définissez pas accountSubject.",
      plainOauth:
        "B. OAuth 2.0 simple : Better Auth lit l'ID de compte dans le champ id des informations utilisateur.",
      accountSubject:
        'Uniquement si le fournisseur nomme autrement son ID de compte stable, par exemple user_id :',
      profileOnly:
        "Données de profil uniquement : l'ID de compte ne vient jamais d'ici.",
      noClientPlugin:
        "Le navigateur n'a besoin d'aucun plugin client : la connexion et la liaison passent par signIn.social et linkSocial.",
    },
    doneProvider:
      'Une fois terminé, indiquez-moi les fichiers que vous avez modifiés et les variables d’environnement que le déploiement doit définir.',
    twoFactor: {
      intro:
        "Activez l'authentification à deux facteurs dans cette application NocoBase (le plugin officiel Better Auth twoFactor).",
      add: 'Dans server/config/auth.ts, ajoutez twoFactor({ issuer: {{appName}} }) de better-auth/plugins aux plugins, et dans client/config/auth.ts ajoutez twoFactorClient() de better-auth/client/plugins, en conservant les plugins déjà présents.',
      migration:
        "Ajoutez une migration dans database/main/migrations/ qui suit le schéma twoFactor de la version installée de better-auth (le Skill fournit celui de la 1.7.21) : créez la table twoFactor et ajoutez twoFactorEnabled à user, avec un down. N'exécutez pas le migrate ni la génération de schéma propres à better-auth.",
      account:
        "Ajoutez une section Authentification à deux facteurs à Compte et sécurité (étendez la page ou remplacez-la avec authentication({ accountSecurityComponentLoader })) : les personnes l'activent avec leur mot de passe, scannent le code avec une application d'authentification, le vérifient, conservent leurs codes de secours et peuvent la désactiver. Elle reste facultative pour tout le monde.",
      signIn:
        'Sur la page de connexion, lorsque la connexion répond twoFactorRedirect, demandez le code et terminez avec twoFactor.verifyTotp, ou twoFactor.verifyBackupCode pour un code de secours.',
      tests:
        'Vérifiez que Compte et sécurité affiche la section Authentification à deux facteurs. Ajoutez un test de migration et un test du parcours de connexion, puis exécutez lint, typecheck, test et build.',
    },
    passkey: {
      intro:
        "Activez les clés d'accès dans cette application NocoBase (le plugin officiel Better Auth passkey, du paquet @better-auth/passkey).",
      add: "Installez @better-auth/passkey dans la même version que better-auth. Dans server/config/auth.ts, ajoutez passkey de @better-auth/passkey aux plugins avec rpName {{appName}}, en lisant rpID (le nom d'hôte) et origin depuis app.publicOrigin au lieu de les coder en dur ; l'adresse publique est {{origin}}, définissez donc app.publicOrigin sur cette valeur. Passez schema: { passkey: { fields: { credentialID: 'credentialId' } } }, car les noms de colonnes en snake_case ne permettent pas de retrouver credentialID. Dans client/config/auth.ts, ajoutez passkeyClient de @better-auth/passkey/client, en conservant les plugins déjà présents.",
      migration:
        "Ajoutez une migration dans database/main/migrations/ qui suit le schéma passkey de la version installée (le Skill fournit celui de la 1.7.21), en stockant credentialID sous le nom credentialId : créez la table passkey, avec un down. N'exécutez pas le migrate ni la génération de schéma propres à better-auth.",
      account:
        "Ajoutez une section Clés d'accès à Compte et sécurité (étendez la page ou remplacez-la avec authentication({ accountSecurityComponentLoader })) où les personnes ajoutent, renomment et suppriment leurs clés d'accès.",
      signIn:
        "Ajoutez « Se connecter avec une clé d'accès » à la page de connexion (signIn.passkey).",
      tests:
        "Vérifiez que Compte et sécurité affiche la section Clés d'accès et que la page de connexion affiche le bouton de clé d'accès. Ajoutez un test de migration et exécutez lint, typecheck, test et build.",
    },
    doneMethod:
      "Une fois terminé, indiquez-moi les fichiers que vous avez modifiés et les points d'attention pour le déploiement.",
  },
  sso: {
    breadcrumb: "Activer l'authentification unique ou la connexion sociale",
    title: "Activer l'authentification unique (OIDC)",
    socialTitle: 'Activer la connexion sociale',
    description:
      "Créez une application auprès du fournisseur d'identité, puis donnez le prompt ci-dessous à votre agent de développement (Claude Code, Codex, etc., dans le dépôt de l'application). Le secret client reste dans les variables d'environnement du déploiement et n'est jamais saisi ici. Cette page n'enregistre rien.",
    provider: "Fournisseur d'identité",
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'Autre',
    id: 'Identifiant',
    idLocked:
      "L'identifiant propre à Better Auth pour {{name}}, requis par socialProviders. Pour un autre fournisseur, choisissez Autre.",
    idHint:
      "Fait partie de l'URL de rappel. Ne le modifiez pas après le déploiement, sinon les comptes associés cessent de fonctionner.",
    createApp: "1. Créer l'application dans {{name}}",
    copy: 'Copier',
    copied: 'Copié',
    callbackHint:
      "Saisissez cette URL de rappel comme URL de redirection dans la console développeur de {{name}}, et notez l'ID client et le secret client.",
    publicOriginMissing:
      "app.publicOrigin n'est pas défini, l'URL de rappel utilise donc l'adresse que vous consultez. Vérifiez qu'il s'agit bien de l'adresse publique.",
    firstSignIn: '2. Première connexion',
    create: 'Créer automatiquement un compte',
    createHint:
      "La première connexion avec {{name}} crée un nouvel utilisateur, avec les mêmes rôles que l'auto-inscription.",
    existing: 'Comptes existants uniquement',
    existingHint:
      "Invitez d'abord les personnes dans Utilisateurs ; elles associent {{name}} dans Compte et sécurité avant de se connecter avec.",
    handOver: '3. Confier à un agent',
    promptHint:
      'Se met à jour selon les choix ci-dessus ; modifiez-le avant de le copier si nécessaire.',
    deploy: '4. Déployer',
    deployDescription:
      'Définissez {{prefix}}_CLIENT_ID et {{prefix}}_CLIENT_SECRET dans le déploiement et redéployez. Sous Méthodes de connexion, la ligne affiche Activé, et la page de connexion affiche « Se connecter avec {{name}} ».',
    back: 'Retour',
  },
  account: {
    title: 'Compte et sécurité',
    navigationDescription:
      'Vos informations de connexion, votre mot de passe et vos appareils.',
    description:
      'Vos informations de connexion, votre mot de passe et les appareils sur lesquels vous êtes connecté. Les modifications ici ne concernent que vous.',
    cancel: 'Annuler',
    save: 'Enregistrer',
    failed: "Quelque chose s'est mal passé. Veuillez réessayer.",
    loadFailed: 'Impossible de charger vos comptes de connexion.',
    signIn: {
      title: 'Informations de connexion',
      username: "Nom d'utilisateur",
      email: 'E-mail',
      contactAdmin:
        "Demandez à un administrateur de modifier votre nom d'utilisateur ou votre e-mail.",
    },
    password: {
      title: 'Mot de passe',
      changedAt: 'Dernière modification le {{date}}',
      change: 'Changer le mot de passe',
      none: 'Vous vous connectez sans mot de passe, via un compte associé.',
      mismatch: 'Les nouveaux mots de passe ne correspondent pas.',
      changed: 'Mot de passe modifié',
      current: 'Mot de passe actuel',
      new: 'Nouveau mot de passe',
      confirm: 'Confirmer le nouveau mot de passe',
      revokeOthers: 'Se déconnecter des autres appareils',
      revokeOthersCount_one: 'Se déconnecter des autres appareils ({{count}})',
      revokeOthersCount_many: 'Se déconnecter des autres appareils ({{count}})',
      revokeOthersCount_other:
        'Se déconnecter des autres appareils ({{count}})',
    },
    devices: {
      title: 'Appareils connectés',
      count_one: '{{count}} appareil',
      count_many: '{{count}} appareils',
      count_other: '{{count}} appareils',
      signOutOthers: 'Se déconnecter de tous les autres appareils',
      signedOutOthers: 'Déconnecté de tous les autres appareils',
      signOutOthersTitle: 'Se déconnecter de tous les autres appareils ?',
      signOutOthersDescription_one:
        "L'autre appareil ({{count}}) devra se reconnecter. Cet appareil reste connecté.",
      signOutOthersDescription_many:
        'Les {{count}} autres appareils devront se reconnecter. Cet appareil reste connecté.',
      signOutOthersDescription_other:
        'Les {{count}} autres appareils devront se reconnecter. Cet appareil reste connecté.',
      loadFailed: 'Impossible de charger vos appareils.',
      commandLine: '{{client}} · ligne de commande',
      unknown: 'Appareil inconnu',
      noAddress: 'Adresse inconnue',
      current: 'Cet appareil',
      lastUsed: 'Dernière utilisation le {{date}}',
      signOut: 'Se déconnecter',
      signedOut: 'Appareil déconnecté',
      note: 'Les outils en ligne de commande approuvés via /device apparaissent aussi ici ; en déconnecter un révoque sa connexion. Les clés API ne sont pas listées ici.',
    },
    linked: {
      title: 'Comptes associés',
      description:
        "Comptes d'authentification unique et de réseaux sociaux avec lesquels vous pouvez vous connecter",
      linkedAs: 'Associé · {{id}}',
      notLinked: 'Non associé',
      link: 'Associer',
      unlink: 'Dissocier',
      unlinked: 'Compte dissocié',
      unlinkTitle: 'Dissocier {{name}} ?',
      unlinkDescription:
        'Vous ne pourrez plus vous connecter avec {{name}} tant que vous ne l’aurez pas associé à nouveau.',
      loadFailed: 'Impossible de charger vos comptes associés.',
      lastMethod:
        'Vous ne pouvez pas dissocier votre seule méthode de connexion.',
    },
  },
};

export default frFR;
