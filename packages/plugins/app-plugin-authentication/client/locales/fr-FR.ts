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
    SESSION_EXPIRED:
      'Votre session a expiré. Reconnectez-vous, puis réessayez.',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      'Ce compte externe est déjà associé à un autre utilisateur.',
    LINKED_ACCOUNT_ALREADY_EXISTS: 'Vous avez déjà associé ce compte.',
    CREDENTIAL_ACCOUNT_NOT_FOUND: "Votre compte n'a pas de mot de passe.",
    INVALID_CODE:
      'Code incorrect. Vérifiez que l’heure de votre téléphone est juste et saisissez le code actuel.',
    INVALID_BACKUP_CODE:
      'Ce code de secours est incorrect ou a déjà été utilisé.',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      'Trop de codes incorrects. Reconnectez-vous avec votre mot de passe.',
    ACCOUNT_TEMPORARILY_LOCKED:
      'Trop de codes incorrects : le compte est temporairement verrouillé. Réessayez dans 15 minutes.',
    INVALID_TWO_FACTOR_COOKIE:
      'Trop de temps s’est écoulé. Reconnectez-vous avec votre mot de passe.',
    TWO_FACTOR_NOT_ENABLED:
      'L’authentification à deux facteurs n’est pas configurée pour ce compte.',
    TOTP_ALREADY_ENABLED:
      'L’authentification à deux facteurs est déjà configurée. Rechargez la page.',
  },
  settings: {
    title: 'Authentification',
    navigationDescription:
      "Comment les personnes se connectent, s'inscrivent, récupèrent leur mot de passe et restent connectées.",
    description:
      "Comment les personnes se connectent, s'inscrivent, récupèrent leur mot de passe et restent connectées.",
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
      authenticators: 'Méthodes de connexion',
      session: 'Sessions et sécurité',
    },
    status: {
      enabled: 'Activé',
      incomplete: 'Incomplet',
      disabled: 'Désactivé',
      error: 'Non utilisé',
      notConfigured: 'Non configuré',
    },
    methods: {
      missingSettings: '{{provider}} : {{settings}} manquant',
      migration: 'Migration de base de données',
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
    registration: {
      title: 'Auto-inscription',
      selfSignUp: "Les personnes peuvent s'inscrire elles-mêmes",
      allowed: 'Autorisée',
      notAllowed: 'Non autorisée',
      autoSignIn: "Connecté juste après l'inscription",
      requireEmailVerification: "Vérification de l'e-mail",
      required: 'Obligatoire',
      notRequired: 'Non obligatoire',
      invite: 'Invitations',
      inviteAction: 'Inviter dans Utilisateurs',
      inviteLabel: 'Liens d’invitation',
      inviteValue: 'Envoyés depuis Utilisateurs',
      inviteEmail: "E-mails d'invitation",
    },
    password: {
      username: "Nom d'utilisateur",
      usernameValue:
        '{{min}} à {{max}} lettres, chiffres, traits de soulignement ou points, insensible à la casse',
      minLength: 'Longueur minimale',
      maxLength: 'Longueur maximale',
      characters: 'caractères',
    },
    reset: {
      enabled: 'Récupération par e-mail',
      senderMailer: "Utilise l'expéditeur {{name}}",
      senderInline: 'Utilise auth.email ({{provider}})',
      sender_legacyChannel: 'Utilise un ancien canal de notification',
      sender_custom: "Le rappel propre à l'application",
      sender_none: "Aucun service d'envoi d'e-mails n'est configuré",
      publicOrigin: "Adresse publique de l'application",
      publicOriginMissing:
        'Non définie, les liens de réinitialisation ne peuvent donc pas être construits',
      customLabel: 'E-mails de réinitialisation',
      mailer: "Service d'envoi",
      mailerDefault: "Service d'envoi par défaut ({{name}})",
      mailerDefaultNone: "Service d'envoi par défaut",
      addMailChannel: 'Ajouter un canal e-mail dans Notifications',
    },
    session: {
      title: 'Sessions',
      expiresIn: 'Rester connecté pendant',
      updateAge: 'Intervalle de rafraîchissement',
      updateAgeValue: 'Au plus une fois toutes les {{duration}}',
      storage: 'Stockées dans',
      storage_database: 'Base de données',
      storage_cache: 'Cache uniquement',
      cookieCache: 'Cache de cookie',
      cookie: 'Cookie',
      httpsOnly: 'HTTPS uniquement',
      httpAndHttps: 'HTTP et HTTPS',
    },
    security: {
      title: 'Clés et cookies',
      signingKeys: 'Clés de signature',
      keys_authSecret: 'Un seul auth.secret, sans versions',
      keys_authSecrets_one:
        'Défini dans auth.secrets, actuelle v{{version}}, {{count}} ancienne version conservée',
      keys_authSecrets_many:
        'Défini dans auth.secrets, actuelle v{{version}}, {{count}} anciennes versions conservées',
      keys_authSecrets_other:
        'Défini dans auth.secrets, actuelle v{{version}}, {{count}} anciennes versions conservées',
      keys_secretsKeys_one:
        'Dérivée de secrets.keys, actuelle v{{version}}, {{count}} ancienne version conservée',
      keys_secretsKeys_many:
        'Dérivée de secrets.keys, actuelle v{{version}}, {{count}} anciennes versions conservées',
      keys_secretsKeys_other:
        'Dérivée de secrets.keys, actuelle v{{version}}, {{count}} anciennes versions conservées',
      oauthTokens: 'Jetons tiers',
      encrypted: 'Stockés chiffrés',
      notEncrypted: 'Stockés non chiffrés',
      rateLimit: 'Limite de débit de connexion',
      rateLimitEnabled: 'Limiter les requêtes',
      rateLimitWindow: 'Fenêtre de temps',
      rateLimitMax: 'Requêtes par fenêtre',
      requests: 'requêtes',
    },
    blocked: {
      title: 'Comptes qui ne peuvent pas se connecter',
      disabled: 'Utilisateurs désactivés',
      service: 'Comptes de service',
      none: 'Aucun',
      count_one: '{{count}} compte',
      count_many: '{{count}} comptes',
      count_other: '{{count}} comptes',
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
      readOnlyFrom: 'Non modifiable ici, défini par',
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
          "Aucun service d'envoi ne peut encore envoyer les e-mails de vérification. Ajoutez d'abord un canal e-mail.",
        noResetSender:
          "Aucun service d'envoi ne peut encore envoyer les e-mails de réinitialisation. Ajoutez d'abord un canal e-mail.",
        invalid: 'Cette valeur n’a pas été acceptée.',
        conflict:
          'Quelqu’un a modifié ces réglages avant vous. Ses valeurs sont chargées et vos modifications conservées ; vérifiez-les et enregistrez à nouveau.',
        readOnly: 'Ces réglages ne peuvent pas être enregistrés ici.',
        locked:
          'Un réglage modifié est fixé par le déploiement et ne peut pas être changé ici.',
        forbidden: 'Vous n’avez pas l’autorisation de modifier ces réglages.',
        failed: 'Impossible d’enregistrer les réglages. Réessayez.',
        partial: 'Seule une partie des modifications a été enregistrée.',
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
    passkey: {
      title: "Activer les clés d'accès",
      description:
        "Une fois activées, les personnes ajoutent une clé d'accès (empreinte digitale, visage ou clé de sécurité) dans Compte et sécurité, et la page de connexion propose « Se connecter avec une clé d'accès ». Cela demande une modification du code, une migration de base de données et un redéploiement : donnez le prompt ci-dessous à votre agent de développement (Claude Code, Codex, etc., dans le dépôt de l'application). Cette page n'enregistre rien.",
      note1:
        "Les clés d'accès ne fonctionnent qu'en HTTPS (sauf localhost) ; sinon le navigateur les refuse.",
      note2:
        "Changer de domaine après le déploiement invalide toutes les clés d'accès déjà ajoutées.",
      after:
        "La page de connexion propose « Se connecter avec une clé d'accès », et Compte et sécurité affiche une section Clés d'accès.",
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
        "Activez l'authentification unique avec {{name}} dans cette application NocoBase (auth.authenticators, type: oidc).",
      add: 'Dans server/config/auth.ts, ajoutez à authenticators {{id}} avec type: oidc et discoveryUrl {{discovery}}, en conservant les entrées déjà présentes.',
    },
    application:
      "L'application est {{appName}}, accessible à l'adresse {{origin}}.",
    oauth: {
      intro:
        "Activez la connexion avec {{name}} dans cette application NocoBase. type: social ne prend pas en charge {{name}} ; connectez-le donc dans auth.authenticators avec type: oidc, qui accepte aussi les points de terminaison d'un fournisseur OAuth 2.0.",
      add: "Dans server/config/auth.ts, ajoutez à authenticators {{id}} avec type: oidc, en conservant les entrées déjà présentes. Si {{name}} publie la découverte OIDC, définissez son discoveryUrl. Sinon, définissez authorizationUrl, tokenUrl et userInfoUrl d'après la documentation de {{name}} ; les informations utilisateur doivent alors renvoyer l'identifiant du compte sous sub ou id, ainsi qu'une adresse e-mail. Si {{name}} fonctionne autrement, enregistrez pour lui un type d'authentificateur comme le décrit « Provide a type from the application » dans la référence authenticators du Skill.",
    },
    social: {
      intro:
        'Activez la connexion avec {{name}} dans cette application NocoBase (auth.authenticators, type: social).',
      add: 'Dans server/config/auth.ts, ajoutez à authenticators {{id}} avec type: social et provider: {{id}}, en conservant les entrées déjà présentes.',
    },
    custom: {
      intro:
        "Activez l'authentification unique avec {{name}} dans cette application NocoBase. La connexion de {{name}} ne suit pas la norme OIDC, type: oidc ne peut donc pas la prendre en charge : enregistrez pour elle un type d'authentificateur et configurez-le dans auth.authenticators.",
      add: 'Comme le décrit « Provide a type from the application » dans la référence authenticators du Skill, enregistrez le type {{type}} via authenticatorTypesToken dans server/providers/{{id}}-sign-in.ts et ajoutez ce provider à server/providers/index.ts. Ajoutez ensuite {{id}} avec ce type à authenticators dans server/config/auth.ts, en conservant les entrées déjà présentes.',
      feishu:
        "L'ID client est l'App ID de l'application Feishu et le secret client son App Secret ; les comptes sont identifiés par union_id. Pour recevoir les adresses e-mail, activez l'autorisation contact:user.email:readonly dans l'application Feishu et demandez-la dans scopes.",
      dingtalk:
        "L'ID client et le secret client sont ceux de l'application DingTalk, qui a besoin de l'autorisation Contact.User.Read ; les comptes sont identifiés par unionId. Pour n'admettre que votre organisation, demandez les scopes openid et corpid et refusez tout jeton portant un autre corpId.",
      wecom:
        "L'ID client est le CorpID de l'entreprise, le secret client le Secret de l'application et agentId son AgentId ; les comptes sont identifiés par userid. Dans la console d'administration WeCom, définissez le domaine de {{origin}} comme domaine de rappel de l'application pour la connexion web et ajoutez l'adresse IP sortante du serveur aux IP de confiance.",
    },
    credentials:
      "Associez clientId et clientSecret dans env aux variables d'environnement {{prefix}}_CLIENT_ID et {{prefix}}_CLIENT_SECRET ; ne les écrivez jamais dans le code.",
    firstSignIn: {
      create:
        "Première connexion : créer automatiquement un compte, avec les mêmes rôles que l'auto-inscription (signUp: create).",
      existing:
        "Première connexion : comptes existants uniquement (signUp: existing). Les personnes sont d'abord invitées dans Utilisateurs et associent {{name}} dans Compte et sécurité avant de se connecter avec.",
    },
    matching:
      "authenticators fait correspondre les comptes selon l'identité du fournisseur et ne les fusionne jamais avec un utilisateur existant par e-mail ; laissez donc account.accountLinking tel quel.",
    callback:
      "L'URL de rappel est {{callback}}. Assurez-vous que app.publicOrigin vaut {{origin}}.",
    checkProvider:
      "Vérifiez que la page de connexion affiche « Se connecter avec {{name}} » et que Compte et sécurité permet d'associer et de dissocier {{name}}. Les deux l'affichent d'elles-mêmes, client/plugins.ts reste donc inchangé ; seule une page de connexion qui n'appelle pas encore useAuthenticatorSignInButtons() doit l'ajouter.",
    testsProvider:
      'Ajoutez un test du parcours de connexion et exécutez lint, typecheck, test et build. Aucune migration de base de données n’est nécessaire.',
    configIntro: 'Configuration de départ :',
    config: {
      merge:
        'à fusionner dans le defineAuthConfig() existant, en conservant les entrées déjà présentes',
      discovery: 'A. Le fournisseur publie la découverte OIDC.',
      endpoints:
        "B. OAuth 2.0 simple : utilisez plutôt cette entrée. Les informations utilisateur doivent renvoyer sub ou id, ainsi qu'email.",
      placeholderEmail:
        'Better Auth exige une adresse e-mail ; celles qui se terminent par .invalid ne reçoivent jamais de courrier.',
      authCode:
        'DingTalk renvoie le code sous le nom authCode ; Better Auth lit code.',
      corpToken:
        "Ne renvoyez jamais le jeton d'accès de l'entreprise : Better Auth l'enregistrerait comme celui de cette personne.",
    },
    doneProvider:
      'Une fois terminé, indiquez-moi les fichiers que vous avez modifiés et les variables d’environnement que le déploiement doit définir.',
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
      "L'identifiant de {{name}}, qui fait partie de l'URL de rappel. Pour un autre fournisseur, choisissez Autre.",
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
  authenticatorUi: {
    listFailed: 'Impossible de charger les méthodes.',
    loadFailed: 'Impossible de charger cette partie de la page.',
    copy: 'Copier {{name}}',
    copied: 'Copié',
    copyFailed:
      'Copie impossible. Sélectionnez le texte et copiez-le vous-même.',
    columns: {
      name: 'Nom',
      type: 'Type',
      config: 'Configuré dans {{path}}',
    },
    signIn: {
      failed: 'Connexion impossible. Veuillez réessayer.',
      notLinked:
        'Ce compte n’est pas encore lié à un utilisateur. Connectez-vous autrement, puis liez-le dans Compte et sécurité.',
      signUpDisabled:
        'Aucun utilisateur ne correspond à ce compte. Demandez l’accès à un administrateur.',
      cancelled: 'La connexion a été annulée.',
    },
    form: {
      addTitle: 'Ajouter une méthode',
      addDescription:
        'Elle est utilisée dès l’enregistrement, sans redémarrage.',
      nameHint:
        'Lettres minuscules, chiffres et tirets, en commençant par une lettre. Non modifiable ensuite.',
      callbackUrl: 'URL de rappel',
      callbackHint:
        'Enregistrez cette adresse auprès du fournisseur d’identité.',
      locked: 'Défini par le déploiement, donc non modifiable ici.',
      onePerLine: 'Saisissez-en un par ligne.',
      choose: 'Choisir',
      keepSecret: 'Enregistré. Laissez vide pour le conserver.',
      test: 'Tester la connexion',
      testPassed: 'La connexion fonctionne.',
      testFailed: 'Impossible de tester la connexion. Veuillez réessayer.',
      saved: '{{name}} a été enregistrée',
      saveFailed: 'Impossible d’enregistrer la méthode. Veuillez réessayer.',
      errors: {
        required: 'Remplissez ce champ.',
        name: 'Utilisez au plus 32 lettres minuscules, chiffres et tirets, en commençant par une lettre.',
        nameTaken: 'Ce nom est déjà utilisé.',
      },
      added: '{{name}} : ajouté',
      create: 'Ajouter et activer',
      advanced: 'Paramètres avancés',
    },
    restore: {
      title: 'Restaurer {{name}} ?',
      description:
        'Les paramètres enregistrés ici sont retirés, et ceux du déploiement s’appliquent de nouveau.',
      action: 'Restaurer les paramètres du déploiement',
      done: '{{name}} a été restaurée',
    },
    identityChange: {
      title: 'Changer la façon de reconnaître les comptes ?',
      description:
        'Comptes liés à {{name}} : {{total}}. Après ce changement, le fournisseur peut identifier ces personnes autrement, et elles risquent de ne plus pouvoir se connecter.',
      action: 'Changer quand même',
    },
    actionsFor: 'Actions pour {{name}}',
    use: 'Utiliser {{name}}',
    turnOn: 'Activer',
    turnOff: 'Désactiver',
    turnedOn: '{{name}} : activé',
    turnedOff: '{{name}} : désactivé',
    toggleFailed: 'Impossible de modifier {{name}}. Réessayez.',
    linkedAccounts: 'Comptes associés',
    usedByLabel: 'Utilisé par',
    usedBy: 'Utilisé par {{names}}',
    inCode:
      'Le code de l’application configure ceci dans {{path}} ; il est seulement affiché ici.',
    notOnPage: 'Activé, mais votre page de connexion ne l’affiche pas.',
    openSettings: 'Ouvrir les paramètres',
    password: {
      title: 'E-mail et mot de passe',
      rules: 'Connexion et mot de passe',
      registration: 'Inscription et invitations',
      recovery: 'Récupération du mot de passe',
      off: 'Personne ne peut se connecter, s’inscrire ni récupérer un compte avec un mot de passe. Les mots de passe, les noms d’utilisateur et ces paramètres sont conservés.',
      username: 'Connexion avec un nom d’utilisateur',
      usernameHint:
        'Une fois désactivée, seule la connexion par e-mail et mot de passe reste possible.',
    },
    commandLine: {
      bearer: 'Accès par jeton Bearer',
      bearerHint:
        'Les outils en ligne de commande appellent l’API avec ce jeton après la connexion.',
    },
    apiKeys: {
      description:
        'Les clés sont créées et révoquées sur la page des clés d’API. Lorsque c’est désactivé, les clés existantes sont conservées mais refusées.',
      manage: 'Gérer les clés d’API',
    },
    twoFactor: {
      description:
        'Demande un code à usage unique après le mot de passe. Personne n’est obligé de l’utiliser : chacun la configure dans Compte et sécurité.',
    },
    activation: {
      title: 'Activer {{name}}',
      hint: 'Donnez cette ligne à votre agent de développement. Une fois l’application redéployée, ce type pourra être ajouté ici.',
    },
    remove: {
      title: 'Supprimer {{name}} ?',
      description:
        'La connexion par ce moyen ne sera plus possible dès maintenant, et ses paramètres seront supprimés.',
      linked:
        'La connexion par ce moyen ne sera plus possible dès maintenant, et ses paramètres seront supprimés. Comptes associés : {{total}}.',
      action: 'Supprimer',
      done: '{{name}} : supprimé',
      failed: 'Impossible de supprimer {{name}}. Réessayez.',
    },
  },
  twoFactorSignIn: {
    title: 'Authentification à deux facteurs',
    description:
      'Saisissez le code à six chiffres de votre application d’authentification.',
    code: 'Code de vérification',
    backupDescription:
      'Saisissez l’un des codes de secours que vous avez enregistrés. Chacun ne sert qu’une fois.',
    backupCode: 'Code de secours',
    trust: 'Faire confiance à cet appareil pendant {{duration}}',
    submit: 'Vérifier',
    useBackup: 'Utiliser un code de secours',
    useApp: 'Utiliser l’application d’authentification',
    back: 'Retour à la connexion',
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
    profile: {
      title: 'Profil',
      name: "Nom d'affichage",
      change: "Modifier le nom d'affichage",
      changed: "Nom d'affichage modifié",
    },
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
    twoFactor: {
      title: 'Authentification à deux facteurs',
      descriptionOn:
        'À la connexion, un code de votre application d’authentification est demandé après le mot de passe.',
      descriptionOff:
        'À la connexion, un code d’une application d’authentification est demandé après le mot de passe : votre mot de passe seul ne suffit plus pour se connecter.',
      noPassword:
        'Votre compte n’a pas de mot de passe, une seconde étape est donc inutile.',
      setUp: 'Configurer',
      newCodes: 'Nouveaux codes de secours',
      turnOff: 'Désactiver',
      setUpTitle: 'Configurer l’authentification à deux facteurs',
      setUpDescription:
        'Il vous faut une application d’authentification sur votre téléphone, comme Google Authenticator, Microsoft Authenticator ou 1Password. Saisissez votre mot de passe pour commencer.',
      continue: 'Continuer',
      scan: 'Scannez le QR code avec votre application d’authentification, puis saisissez le code affiché.',
      qrCode: 'QR code pour votre application d’authentification',
      keyHint:
        'Impossible de le scanner ? Saisissez cette clé dans l’application :',
      key: 'Clé de configuration',
      code: 'Code à six chiffres',
      verify: 'Vérifier et activer',
      codesTitle: 'Enregistrez vos codes de secours',
      codesDescription:
        'Sans votre téléphone, chaque code permet de vous connecter une fois. Ils ne sont affichés que maintenant : conservez-les en lieu sûr.',
      copyCodes: 'Copier les codes',
      done: 'Je les ai enregistrés',
      newCodesTitle: 'Créer de nouveaux codes de secours ?',
      newCodesDescription:
        'Vos codes de secours actuels ne fonctionneront plus. Saisissez votre mot de passe pour continuer.',
      createCodes: 'Créer de nouveaux codes',
      turnOffTitle: 'Désactiver l’authentification à deux facteurs ?',
      turnOffDescription:
        'Votre mot de passe suffira pour vous connecter et vos codes de secours ne fonctionneront plus. Saisissez votre mot de passe pour continuer.',
      turnedOn: 'L’authentification à deux facteurs est activée',
      turnedOff: 'L’authentification à deux facteurs est désactivée',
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
