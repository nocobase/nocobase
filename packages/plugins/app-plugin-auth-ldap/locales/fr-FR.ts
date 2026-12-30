import type { AuthLdapServerResource } from './en-US.js';

const frFR: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: 'Nom sur la page de connexion',
    labelHint: 'Le nom de la méthode est affiché si ce champ est vide.',
    directoryType: 'Type d’annuaire',
    url: 'Serveurs',
    userSearch_base: 'Base de recherche des utilisateurs',
    bindDn: 'DN du compte de service',
    bindPassword: 'Mot de passe du compte de service',
    tls_ca: 'Certificat de l’autorité (CA)',
    attributes_id: 'Attribut de l’identifiant externe',
    userSearch_filter: 'Filtre de recherche des utilisateurs',
    attributes_username: 'Attribut du nom d’utilisateur',
    attributes_email: 'Attribut de l’adresse e-mail',
    attributes_name: 'Attribut du nom',
    users_autoCreate: 'Créer les utilisateurs à la première connexion',
    users_linkExistingBy: 'Lier les utilisateurs existants par',
    users_syncName: 'Mettre à jour le nom à la connexion',
    users_syncEmail: 'Mettre à jour l’adresse e-mail à la connexion',
    users_defaultPermissionSets:
      'Ensembles d’autorisations des nouveaux utilisateurs',
    baseDn: 'DN de base',
    baseDnHint: 'Seul ce qui se trouve en dessous est synchronisé.',
    userFilter: 'Filtre des utilisateurs',
    userFilterHint:
      'Un filtre LDAP pour les personnes à synchroniser. Un filtre personnalisé pour Active Directory doit exclure les comptes d’ordinateur.',
  },
  problems: {
    hiddenSet:
      'Un ensemble d’autorisations enregistré ne peut pas être affiché ici. Retirez-le, puis choisissez à nouveau les ensembles d’autorisations.',
    url: '{{label}} : saisissez au plus 10 adresses ldap:// ou ldaps:// composées d’un hôte et d’un port facultatif.',
    ca: '{{label}} : saisissez le texte d’un certificat PEM.',
    filter:
      '{{label}} : saisissez un seul filtre entre parenthèses contenant l’espace réservé du nom d’utilisateur.',
    attribute: '{{label}} : saisissez le nom d’un attribut de l’annuaire.',
    baseDn:
      '{{label}} : saisissez un nom distinctif, par exemple DC=example,DC=com.',
    userFilter:
      '{{label}} : saisissez un filtre LDAP valide entre parenthèses, sans espace réservé pour le nom d’utilisateur.',
  },
  syncErrors: {
    authenticatorInvalid:
      'Les paramètres de l’authentificateur ne sont pas utilisables. Vérifiez-les sur la page Authentification.',
    connectionInvalid:
      'Les paramètres de connexion ne sont pas utilisables. Vérifiez-les dans les paramètres de la source.',
    baseDnMissing: 'Saisissez un DN de base dans les paramètres de la source.',
    userFilterMissing:
      'Saisissez un filtre des utilisateurs dans les paramètres de la source.',
    baseDnNotFound:
      'Le DN de base n’existe pas, se trouve sur un autre serveur ou n’est pas visible par le compte de service.',
    userFilterRefused: 'L’annuaire n’accepte pas le filtre des utilisateurs.',
    accessDenied:
      'L’annuaire ne permet pas au compte de service de lire le DN de base. Vérifiez le compte et ses autorisations.',
    tooManyUsers:
      'Plus de 10 000 utilisateurs correspondent. Répartissez-les entre plusieurs sources, chacune avec son DN de base ou son filtre.',
    tooManyUnits:
      'Il y a plus de 2 500 unités d’organisation sous le DN de base. Répartissez-les entre plusieurs sources, chacune avec son DN de base.',
    serverLimit:
      'Le serveur limite le nombre de résultats, tout n’a donc pas pu être lu. Augmentez ses limites pour le compte de service.',
    interrupted:
      'La lecture de l’annuaire a été interrompue avant la fin. Réessayez plus tard.',
    unitWithoutId:
      'Une unité d’organisation n’a pas d’ID externe utilisable. Vérifiez l’attribut de l’ID externe et les autorisations du compte de service.',
  },
  testFailures: {
    SERVICE_BIND_REFUSED:
      'L’annuaire a refusé le compte de service. Vérifiez son DN et son mot de passe.',
    BIND_FAILED: 'L’annuaire n’a pas pu vérifier le compte de service.',
    SEARCH_FAILED:
      'L’annuaire n’a pas pu parcourir la base de recherche des utilisateurs.',
    LDAP_RESULT: 'L’annuaire a répondu par une erreur.',
    PERMISSION_SET_MISSING:
      'Un ensemble d’autorisations des nouveaux utilisateurs n’existe plus : les personnes sans compte ne peuvent pas se connecter. Choisissez-en un autre.',
    RATE_LIMITED: 'Trop de tests de connexion. Réessayez dans une minute.',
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
