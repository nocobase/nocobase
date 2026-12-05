import type { AuthLdapResource } from './en-US.js';

const frFR: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Nom d’utilisateur et mot de passe de l’annuaire, vérifiés par le serveur LDAP',
  },
  login: {
    label: 'Compte de l’annuaire',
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
      'Lecture seule. Modifiez la section ldap de la configuration ou les variables d’environnement LDAP_*, puis redémarrez l’application.',
    enabled: 'Activé',
    disabled: 'Désactivé',
    issues: 'Configuration à corriger',
    loadError: 'Impossible de charger les paramètres LDAP.',
    retry: 'Réessayer',
    yes: 'Oui',
    no: 'Non',
    none: 'Aucun',
    loading: 'Chargement',
    connection: {
      title: 'Connexion',
      servers: 'Serveurs',
      encryption: 'Chiffrement',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Aucun (les mots de passe circulent en clair)',
      certificate: 'Certificat du serveur',
      verified: 'Vérifié',
      verifiedWithCa: 'Vérifié avec l’AC configurée',
      notVerified: 'Non vérifié',
      serviceAccount: 'Compte de service',
      anonymous: 'Anonyme',
      passwordSet: 'mot de passe défini',
      passwordMissing: 'aucun mot de passe',
      timeouts: 'Délais',
      timeoutValue: 'connexion {{connect}} ms, opération {{operation}} ms',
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
      updateOnSignIn: 'Mettre à jour le nom et l’e-mail à la connexion',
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
      mappings: 'Correspondances de groupes',
    },
    test: {
      title: 'Tester la connexion',
      description:
        'Se connecte avec les paramètres ci-dessus et connecte le compte de service. Saisissez un nom d’utilisateur pour rechercher aussi cet utilisateur. Aucun mot de passe n’est envoyé et personne ne se connecte.',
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
    },
  },
};

export default frFR;
