import type { AuthLdapResource } from './en-US.js';

const deDE: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Benutzername und Passwort des Verzeichnisses, vom LDAP-Server geprüft',
  },
  login: {
    label: 'Verzeichniskonto',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED:
      'Die Anmeldung mit einem Verzeichniskonto ist nicht aktiviert.',
    LDAP_UNAVAILABLE:
      'Das Verzeichnis ist nicht erreichbar. Versuchen Sie es später erneut oder wenden Sie sich an Ihren Administrator.',
    LDAP_USER_NOT_PROVISIONED:
      'Ihr Verzeichniskonto hat keinen Zugriff auf diese Anwendung. Bitten Sie einen Administrator um Zugriff.',
    LDAP_ACCOUNT_CONFLICT:
      'Es gibt bereits ein Konto mit derselben E-Mail-Adresse. Bitten Sie einen Administrator, es zu verknüpfen.',
    LDAP_SIGN_IN_REFUSED:
      'Diese Anmeldung wurde abgelehnt. Wenden Sie sich an einen Administrator.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Nur lesen. Ändern Sie den Abschnitt ldap der Konfiguration oder die Umgebungsvariablen LDAP_* und starten Sie die Anwendung neu.',
    enabled: 'Aktiv',
    disabled: 'Aus',
    issues: 'Konfiguration korrigieren',
    loadError: 'Die LDAP-Einstellungen konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
    yes: 'Ja',
    no: 'Nein',
    none: 'Keine',
    loading: 'Wird geladen',
    connection: {
      title: 'Verbindung',
      servers: 'Server',
      encryption: 'Verschlüsselung',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Keine (Passwörter werden im Klartext übertragen)',
      certificate: 'Serverzertifikat',
      verified: 'Geprüft',
      verifiedWithCa: 'Mit der konfigurierten CA geprüft',
      notVerified: 'Nicht geprüft',
      serviceAccount: 'Dienstkonto',
      anonymous: 'Anonym',
      passwordSet: 'Passwort gesetzt',
      passwordMissing: 'kein Passwort',
      timeouts: 'Zeitlimits',
      timeoutValue: 'Verbindung {{connect}} ms, Vorgang {{operation}} ms',
    },
    users: {
      title: 'Benutzer',
      searchBase: 'Suchbasis',
      filter: 'Suchfilter',
      dnTemplate: 'Bind-DN-Vorlage',
      idAttribute: 'Verknüpft über',
      attributes: 'Attribute',
      autoCreate: 'Benutzer bei der ersten Anmeldung anlegen',
      linkExisting: 'Vorhandene Benutzer verknüpfen über',
      updateOnSignIn: 'Name und E-Mail bei der Anmeldung aktualisieren',
      defaultPermissionSets: 'Berechtigungssätze für neue Benutzer',
    },
    groups: {
      title: 'Gruppen und Berechtigungssätze',
      mode: 'Gruppen aus',
      modes: {
        memberOf: 'Gruppenattribut ({{attribute}})',
        search: 'Gruppensuche',
        none: 'Nicht gelesen',
      },
      nested: 'Verschachtelte Gruppen',
      mappings: 'Gruppenzuordnungen',
    },
    test: {
      title: 'Verbindung testen',
      description:
        'Verbindet sich mit den obigen Einstellungen und meldet das Dienstkonto an. Geben Sie einen Benutzernamen ein, um auch diesen Benutzer zu suchen. Es wird kein Passwort gesendet und niemand wird angemeldet.',
      username: 'Benutzername (optional)',
      run: 'Testen',
      running: 'Wird getestet…',
      ok: 'Das Verzeichnis ist nutzbar.',
      failed: 'Der Test ist fehlgeschlagen.',
      error: 'Der Test konnte nicht ausgeführt werden.',
      stages: {
        config: 'Konfiguration',
        dns: 'Hostname',
        connect: 'Verbindung',
        tls: 'TLS',
        bind: 'Dienstkonto',
        search: 'Suche',
        groups: 'Gruppen',
      },
      status: {
        ok: 'Bestanden',
        failed: 'Fehlgeschlagen',
        skipped: 'Übersprungen',
      },
    },
  },
};

export default deDE;
