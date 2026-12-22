import type { AuthLdapResource } from './en-US.js';

const frFR: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Nom d’utilisateur et mot de passe de l’annuaire, vérifiés par le serveur LDAP',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'Nom d’utilisateur de l’annuaire',
    usernamePlaceholder: {
      activeDirectory: 'nom, nom@domaine ou DOMAINE\\nom',
      openldap: 'identifiant (uid)',
    },
  },
  errors: {
    LDAP_SIGN_IN_DISABLED:
      'La connexion avec un compte de l’annuaire n’est pas activée.',
    LDAP_UNAVAILABLE:
      'L’annuaire est injoignable. Réessayez plus tard ou contactez votre administrateur.',
    LDAP_USER_NOT_PROVISIONED:
      'Votre compte de l’annuaire n’a pas accès à cette application. Demandez l’accès à un administrateur.',
    LDAP_ACCOUNT_CONFLICT:
      'Un compte avec la même adresse e-mail existe déjà. Demandez à un administrateur de le relier.',
    LDAP_SIGN_IN_REFUSED:
      'Cette connexion a été refusée. Contactez un administrateur.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Lecture seule. Modifiez la section ldap de la configuration ou les variables d’environnement LDAP_*, puis rechargez la configuration ou redémarrez l’application.',
    enabled: 'Activé',
    disabled: 'Désactivé',
    issues: 'Configuration à corriger',
    warnings: 'Vérifier la configuration',
    endpointMissing:
      'La connexion LDAP est activée, mais l’application ne la propose pas : ajoutez ldap(runtime) de @nocobase/app-plugin-auth-ldap/server à auth.plugins dans server/config/auth.ts.',
    loading: 'Chargement',
    loadError: 'Impossible de charger les paramètres LDAP.',
    retry: 'Réessayer',
    yes: 'Oui',
    no: 'Non',
    none: 'Aucun',
    connection: {
      title: 'Connexion',
      servers: 'Serveurs',
      encryption: 'Chiffrement',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Aucun (les mots de passe circulent en clair)',
      insecureAllowed:
        'allowInsecureTransport est activé : les mots de passe peuvent circuler sur le réseau sans chiffrement. Ne l’utilisez qu’avec un annuaire de test.',
      certificate: 'Certificat du serveur',
      verified: 'Vérifié',
      verifiedWithCa: 'Vérifié avec l’AC configurée',
      notVerified: 'Non vérifié',
      serviceAccount: 'Compte de service',
      anonymous: 'Anonyme',
      passwordSet: 'mot de passe défini',
      passwordMissing: 'aucun mot de passe',
      timeouts: 'Délais',
      timeoutValue:
        'connexion {{connect}} ms, opération {{operation}} ms, connexion complète {{deadline}} ms',
      clientCertificate: 'Certificat client',
      clientCertificateSet: 'Défini (présenté aux serveurs qui le demandent)',
    },
    users: {
      title: 'Utilisateurs',
      searchBase: 'Base de recherche',
      filter: 'Filtre de recherche',
      dnTemplate: 'Modèle de DN de liaison',
      idAttribute: 'Reliés par',
      attributes: 'Attributs',
      autoCreate: 'Créer les utilisateurs à la première connexion',
      linkExisting: 'Relier les utilisateurs existants par',
      syncName: 'Mettre à jour le nom à la connexion',
      syncEmail: 'Mettre à jour l’e-mail à la connexion',
      defaultPermissionSets:
        'Ensembles d’autorisations des nouveaux utilisateurs',
    },
    groups: {
      title: 'Groupes et ensembles d’autorisations',
      mode: 'Groupes depuis',
      modes: {
        memberOf: 'Attribut de groupe ({{attribute}})',
        search: 'Recherche de groupes',
        none: 'Non lus',
      },
      nested: 'Groupes imbriqués',
      matchByName: 'Associer les groupes par nom',
      mappings: 'Correspondances de groupes',
      missingSet: '(n’existe pas)',
    },
    test: {
      title: 'Tester la connexion',
      description:
        'Se connecte avec les paramètres ci-dessus, en utilisant les identifiants du compte de service s’il est configuré. Saisissez un nom d’utilisateur pour aussi trouver cet utilisateur et lister ses groupes avec les ensembles de permissions qu’ils accordent. Le mot de passe de cet utilisateur n’est pas envoyé et personne n’est connecté en son nom.',
      username: 'Nom d’utilisateur (facultatif)',
      run: 'Tester',
      running: 'Test en cours…',
      ok: 'L’annuaire est utilisable.',
      failed: 'Le test a échoué.',
      error: 'Le test n’a pas pu s’exécuter.',
      stages: {
        config: 'Configuration',
        dns: 'Nom d’hôte',
        connect: 'Connexion',
        tls: 'TLS',
        bind: 'Compte de service',
        search: 'Recherche',
        groups: 'Groupes',
      },
      status: {
        ok: 'Réussi',
        failed: 'Échoué',
        skipped: 'Ignoré',
      },
      noPermission:
        'Tester la connexion nécessite la permission « Tester la connexion » de l’annuaire LDAP, que votre rôle n’a pas.',
      groupsTitle:
        'Les groupes de l’utilisateur et les ensembles de permissions qu’ils accordent',
      noSets: 'aucun ensemble de permissions',
    },
    enabledWithErrors: 'Activé, avec des erreurs',
  },
  permissions: {
    directory: 'Annuaire LDAP',
    testConnection: 'Tester la connexion',
    humanOnly:
      'Le test lie le compte de service de l’annuaire ; seule une personne peut l’exécuter.',
  },
  audit: {
    operations: {
      testConnection: 'Tester la connexion LDAP',
    },
  },
  issues: {
    BOOLEAN: 'doit être true ou false.',
    TEXT: 'doit être du texte.',
    ONE_OF: 'doit être l’une de ces valeurs : {{values}}.',
    PROVIDER_ID:
      'doit commencer par une lettre minuscule et ne contenir que des minuscules, des chiffres et des tirets (64 au maximum).',
    NUMBER_RANGE: 'doit être un entier de {{min}} à {{max}}.',
    URL_LIST: 'doit être une URL ou une liste d’URL.',
    URL_INVALID:
      'le serveur {{index}} n’est pas une URL ldap:// ou ldaps:// composée d’un hôte et d’un port facultatif ; elle ne doit contenir ni nom d’utilisateur, ni mot de passe, ni chemin, ni requête, ni fragment.',
    URL_TOO_MANY: 'contient plus de {{max}} serveurs.',
    URL_INSECURE:
      'le serveur {{index}} utilise ldap:// sans chiffrement et sans startTls, donc les mots de passe circuleraient en clair sur le réseau. Utilisez ldaps:// ou startTls, ou définissez allowInsecureTransport pour un annuaire de test.',
    STARTTLS_WITH_LDAPS:
      'ne s’applique qu’aux URL ldap:// ; une URL ldaps:// est déjà chiffrée.',
    CERTIFICATE_UNCHECKED:
      'est false : toute personne située entre l’application et l’annuaire peut lire les mots de passe. Configurez plutôt tls.ca, ou définissez allowInsecureTransport pour un annuaire de test.',
    INSECURE_ALLOWED:
      'est activé : les mots de passe peuvent circuler sans chiffrement ou parvenir à un serveur non vérifié. Ne l’utilisez qu’avec un annuaire de test.',
    PLACEHOLDER_UNKNOWN:
      'utilise l’espace réservé {{name}} ; seul {{allowed}} peut être utilisé.',
    PLACEHOLDER_MISSING:
      'doit utiliser {{placeholders}}, sinon chaque connexion correspond aux mêmes entrées.',
    FILTER_SHAPE: 'doit être un seul filtre LDAP entre parenthèses.',
    ATTRIBUTE_NAME: 'doit être un nom d’attribut.',
    IDENTIFIER_UNSUPPORTED:
      'doit être objectGUID ou entryUUID ; les autres attributs, dont le DN et les attributs binaires comme objectSid, ne sont pas des identifiants pris en charge.',
    LINK_ATTRIBUTES: 'doit être une liste de username et email.',
    PERMISSION_SETS: 'doit être une liste de clés d’ensembles d’autorisations.',
    MAPPINGS: 'doit être une liste de { group, permissionSets }.',
    MAPPING_NOT_DN:
      'l’entrée {{index}} désigne un groupe par son nom ; saisissez le DN complet du groupe ou activez groups.matchByName.',
    MAPPING_INVALID_DN: 'l’entrée {{index}} n’est pas un DN valide.',
    MATCH_BY_NAME:
      'est activé : une correspondance par nom couvre tous les groupes portant ce nom, dans n’importe quelle unité d’organisation. Préférez les DN complets.',
    REQUIRED: 'est obligatoire tant que LDAP est activé.',
    SEARCH_BASE_REQUIRED:
      'est obligatoire tant que LDAP est activé, sauf si userDnTemplate est défini.',
    BIND_PASSWORD_REQUIRED:
      'est obligatoire avec bindDn ; définissez LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      'nécessite Active Directory ; les autres annuaires n’ont pas de règle d’appartenance transitive.',
    CA_UNREADABLE: 'n’est ni du texte PEM ni un fichier lisible.',
    AUTHORIZATION_MISSING:
      'nécessite le plugin d’autorisation pour attribuer des ensembles d’autorisations ; enregistrez-le ou supprimez ce paramètre.',
    ENDPOINT_MISSING:
      'est true, mais auth.plugins ne contient aucun plugin ldap(runtime). Ajoutez ldap(runtime) de @nocobase/app-plugin-auth-ldap/server à auth.plugins dans server/config/auth.ts.',
    ENDPOINT_DUPLICATE:
      'est true, mais auth.plugins contient plusieurs ldap(runtime).',
    PERMISSION_SET_MISSING:
      'cite des ensembles de permissions qui n’existent pas : {{keys}}. Les connexions des utilisateurs qui les recevraient sont refusées tant qu’ils ne sont pas créés.',
    LABEL:
      'doit associer des paramètres régionaux ({{locales}}) à un texte non vide.',
    ENDPOINT_FOREIGN:
      'ne peut pas s’appliquer : auth.plugins contient un ldap(runtime) qui n’a pas été créé avec le runtime de cette application. Créez-le dans le server/config/auth.ts de cette application sous la forme ldap(runtime), avec le runtime que reçoit defineAuthConfig({ defaults: (runtime) => … }), et ne partagez jamais une instance entre applications.',
    ENDPOINT_NOT_SERVED:
      'vaut true, mais le service d’authentification ne sert aucun point d’accès ldap(runtime) unique créé pour cette application. Ajoutez ldap(runtime) de @nocobase/app-plugin-auth-ldap/server à auth.plugins dans server/config/auth.ts.',
    PROVIDER_ID_RESERVED:
      'est déjà le provider id de compte d’une autre méthode de connexion ({{method}}), dont LDAP partagerait les liens de compte. Donnez à LDAP un id qui lui est propre, comme ldap ou ldap-corp.',
    CLIENT_CERT_PAIR:
      'nécessite tls.cert et tls.key : un certificat client est présenté avec sa clé privée.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: 'est défini, mais tls.key ne l’est pas.',
    CLIENT_CERT_UNREADABLE:
      'n’est ni du texte PEM ni un fichier lisible contenant un certificat.',
    CLIENT_KEY_UNREADABLE:
      'n’est ni du texte PEM ni un fichier lisible contenant une clé privée, ou sa phrase secrète (tls.passphrase) manque ou est fausse.',
    CLIENT_KEY_MISMATCH: 'n’est pas la clé privée du certificat de tls.cert.',
  },
  diagnostics: {
    CONNECTION_REFUSED: 'Le serveur a refusé la connexion.',
    HOST_NOT_FOUND: 'Le nom d’hôte n’a pas pu être résolu.',
    HOST_UNREACHABLE: 'L’hôte est injoignable.',
    CONNECTION_CLOSED: 'Le serveur a fermé la connexion.',
    TIMEOUT: 'Le serveur n’a pas répondu à temps.',
    TLS_FAILED:
      'Échec de la négociation TLS : le certificat du serveur n’est pas approuvé ou ne correspond pas au nom d’hôte.',
    STARTTLS_FAILED:
      'Échec de StartTLS : le serveur l’a refusé, ou son certificat n’est pas approuvé ou ne correspond pas au nom d’hôte.',
    SERVICE_BIND_REFUSED:
      'L’annuaire a refusé le compte de service (bindDn / bindPassword).',
    BIND_FAILED: 'Le bind a échoué avec le résultat LDAP {{result}}.',
    SEARCH_BASE_MISSING: 'La base de recherche des utilisateurs n’existe pas.',
    SEARCH_FAILED: 'La recherche a échoué avec le résultat LDAP {{result}}.',
    GROUPS_FAILED:
      'La lecture des groupes de l’utilisateur a échoué avec le résultat LDAP {{result}}.',
    CA_UNREADABLE: 'Le fichier du certificat CA est illisible.',
    INSECURE_TRANSPORT:
      'Le serveur {{index}} n’est pas chiffré et allowInsecureTransport est désactivé.',
    NO_SERVER: 'Aucune URL de serveur utilisable n’est configurée.',
    DEADLINE_EXCEEDED: 'L’annuaire n’a pas terminé dans le délai imparti.',
    LDAP_RESULT: 'Le serveur a répondu avec le résultat LDAP {{result}}.',
    UNKNOWN: 'L’annuaire n’a pas pu être utilisé.',
    USER_NOT_FOUND: 'Aucun utilisateur ne correspond au filtre.',
    USER_AMBIGUOUS:
      'Plusieurs utilisateurs correspondent au filtre ; faites-le correspondre à une seule entrée.',
    USER_DISABLED: 'L’utilisateur est désactivé dans l’annuaire.',
    USER_NO_IDENTIFIER:
      'L’utilisateur n’a pas d’identifiant {{attribute}} utilisable.',
    USER_REFUSED: 'L’utilisateur ne peut pas se connecter.',
    NOT_REACHED: 'Non atteint.',
    RESOLVED: 'Résolu.',
    PARTLY_RESOLVED: 'Résolu ; non résolus : {{hosts}}.',
    CONNECTED: 'Connecté à {{url}}.',
    CONNECTED_STARTTLS: 'Connecté à {{url}} et TLS démarré.',
    SERVICE_BOUND: 'Le compte de service s’est connecté.',
    ANONYMOUS_BOUND: 'Lié anonymement.',
    NO_SEARCH_BASE:
      'Aucune base de recherche des utilisateurs : les utilisateurs se lient directement via le modèle de DN.',
    SEARCH_BASE_READABLE: 'La base de recherche des utilisateurs est lisible.',
    USER_FOUND: '{{dn}} trouvé.',
    GROUPS_NOT_READ: 'Les groupes ne sont pas lus.',
    GROUPS_COUNTED: '{{count}} groupe(s).',
    GROUPS_INCOMPLETE:
      'Les groupes de l’utilisateur n’ont pas pu être lus entièrement : l’annuaire a renvoyé une liste partielle ou une référence vers un autre serveur.',
    GROUPS_USERNAME_MISSING:
      'Le filtre de recherche des groupes a besoin de l’attribut {{attribute}} de l’utilisateur, que l’annuaire n’a pas renvoyé.',
    DN_TEMPLATE_NOT_TESTED:
      'Les utilisateurs se lient directement par le modèle de DN ; saisissez un nom d’utilisateur pour lire l’entrée qu’il désigne.',
    DN_TEMPLATE_UNREADABLE:
      'L’entrée {{dn}} n’existe pas ou ne peut pas être lue sans le mot de passe de l’utilisateur : la recherche et les groupes n’ont pas été testés.',
    GROUPS_MAPPING_AMBIGUOUS:
      'La correspondance par nom {{group}} désigne plusieurs groupes de l’utilisateur : sa connexion est refusée. Associez ces groupes par leur DN complet.',
    STRONGER_AUTH_REQUIRED:
      'L’annuaire refuse un bind simple sur cette connexion (strongerAuthRequired) : utilisez ldaps:// ou startTls ; un contrôleur de domaine qui exige la signature LDAP le refuse sur LDAP non chiffré.',
    CLIENT_CERT_UNREADABLE:
      'Le certificat client ou sa clé (tls.cert, tls.key) ne peut pas être lu.',
    CLIENT_CERT_REQUIRED:
      'Le serveur a fermé la connexion pendant la négociation TLS : il exige peut-être un certificat client, et aucun n’est configuré (tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      'Le serveur a refusé le certificat client présenté : il ne l’accepte pas (non émis par une autorité de confiance, expiré ou révoqué).',
    CLIENT_CERT_MAYBE_REJECTED:
      'Chaque serveur a fermé la connexion après la présentation du certificat client, sans dire pourquoi : il n’accepte peut-être pas ce certificat (non émis par une autorité de confiance, expiré ou révoqué), ou le réseau a coupé la connexion.',
  },
};

export default frFR;
