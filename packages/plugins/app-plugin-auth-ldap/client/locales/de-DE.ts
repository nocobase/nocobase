import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/de-DE.js';

const deDE: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Benutzername und Passwort des Verzeichnisses, vom LDAP-Server geprüft',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'Verzeichnis-Benutzername',
    usernamePlaceholder: {
      activeDirectory: 'Name, Name@Domäne oder DOMÄNE\\Name',
      openldap: 'Benutzer-ID (uid)',
    },
    password: 'Passwort',
    showPassword: 'Passwort anzeigen',
    hidePassword: 'Passwort ausblenden',
    submit: 'Anmelden',
    usernameRequired: 'Geben Sie Ihren Benutzernamen ein.',
    passwordRequired: 'Geben Sie Ihr Passwort ein.',
  },
  authenticator: {
    connection: 'Verbindung',
    attributes: 'Attribute',
    users: 'Personen, die sich anmelden',
    required: 'Dieses Feld ist erforderlich.',
    choose: 'Auswählen…',
    locked: 'Durch die Bereitstellung festgelegt und hier nicht änderbar.',
    server: 'Server {{index}}',
    serversHint:
      'ldaps:// oder ldap:// mit StartTLS. Die Server werden der Reihe nach versucht.',
    serverInvalid:
      'Geben Sie eine Adresse mit ldaps:// oder ldap:// an, die nur aus einem Host und einem optionalen Port besteht.',
    addServer: 'Server hinzufügen',
    removeServer: 'Server {{index}} entfernen',
    bindDnHint:
      'Das Konto, mit dem nach Personen gesucht wird. Ohne Angabe wird anonym gesucht.',
    keepPassword: 'Leer lassen, um das gespeicherte Passwort zu behalten',
    passwordRequired: 'Geben Sie das Passwort des Dienstkontos ein.',
    caHint:
      'PEM-Text der vertrauenswürdigen Zertifikate. Ohne Angabe werden die Zertifikate des Systems verwendet.',
    externalIdHint:
      'Erkennt jede Person im Verzeichnis. Nach einer Änderung können sich verknüpfte Konten möglicherweise nicht mehr anmelden, und Synchronisierungsquellen, die bereits Daten geschrieben haben, können nicht mehr synchronisieren.',
    filterHint:
      '{{placeholder}} steht für die Eingabe. Ohne Angabe wird der Filter des Verzeichnistyps verwendet.',
    autoCreateHint:
      'Wenn ausgeschaltet, können sich nur Personen anmelden, deren Konto bereits verknüpft ist oder über die Einstellungen unten verknüpft wird.',
    linkBy: {
      username: 'Vorhandenes Konto mit demselben Benutzernamen verknüpfen',
      email: 'Vorhandenes Konto mit derselben E-Mail-Adresse verknüpfen',
    },
    linkWarning:
      'Wird ein Benutzername oder eine E-Mail-Adresse neu vergeben, meldet sich die neue Person beim vorhandenen Konto an.',
    syncEmailHint: 'Ersetzt auch die Adresse zur Wiederherstellung des Kontos.',
    setsNone: 'Keine',
    setsSearch: 'Berechtigungssätze suchen',
    setsEmpty: 'Keine Berechtigungssätze gefunden.',
    setsUnavailable:
      'Zum Ändern benötigen Sie die Berechtigung, Rollen anzuzeigen.',
    setHidden: 'Gespeichert, kann nicht angezeigt werden',
    setMissing: '{{name}} (nicht vorhanden)',
    legacyTitle: 'Verwendet die Konten der bestehenden LDAP-Anmeldung',
    legacyDescription:
      'Die Anwendung meldet Personen bereits per LDAP unter dem Namen {{name}} an. Eine Anmeldemethode mit demselben Namen meldet sie bei den dort verknüpften Konten an.',
    legacyConfirm: 'Diese Konten verwenden',
    legacyRequired: 'Bestätigen Sie dies oder wählen Sie einen anderen Namen.',
  },
  syncSource: {
    externalIdHint:
      'Erkennt jede Person und Abteilung im Verzeichnis. Nachdem Daten geschrieben wurden, kann es nicht mehr geändert werden.',
    bindDnHint:
      'Das Konto, das die zu synchronisierenden Benutzer und Organisationseinheiten liest.',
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
      'Nur lesen. Ändern Sie den Abschnitt ldap der Konfiguration oder die Umgebungsvariablen LDAP_*, laden Sie dann die Konfiguration neu oder starten Sie die Anwendung neu.',
    enabled: 'Aktiv',
    disabled: 'Aus',
    issues: 'Konfiguration korrigieren',
    warnings: 'Konfiguration prüfen',
    endpointMissing:
      'Die LDAP-Anmeldung ist aktiviert, wird von der Anwendung aber nicht bereitgestellt: Fügen Sie ldap(runtime) aus @nocobase/app-plugin-auth-ldap/server zu auth.plugins in server/config/auth.ts hinzu.',
    loading: 'Wird geladen',
    loadError: 'Die LDAP-Einstellungen konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
    yes: 'Ja',
    no: 'Nein',
    none: 'Keine',
    connection: {
      title: 'Verbindung',
      servers: 'Server',
      encryption: 'Verschlüsselung',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Keine (Passwörter werden im Klartext übertragen)',
      insecureAllowed:
        'allowInsecureTransport ist aktiv: Passwörter können unverschlüsselt über das Netzwerk gehen. Verwenden Sie es nur mit einem Testverzeichnis.',
      certificate: 'Serverzertifikat',
      verified: 'Geprüft',
      verifiedWithCa: 'Mit der konfigurierten CA geprüft',
      notVerified: 'Nicht geprüft',
      serviceAccount: 'Dienstkonto',
      anonymous: 'Anonym',
      passwordSet: 'Passwort gesetzt',
      passwordMissing: 'kein Passwort',
      timeouts: 'Zeitlimits',
      timeoutValue:
        'Verbindung {{connect}} ms, Vorgang {{operation}} ms, gesamte Anmeldung {{deadline}} ms',
      clientCertificate: 'Client-Zertifikat',
      clientCertificateSet:
        'Festgelegt (wird Servern vorgelegt, die eines verlangen)',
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
      syncName: 'Namen bei der Anmeldung aktualisieren',
      syncEmail: 'E-Mail bei der Anmeldung aktualisieren',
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
      matchByName: 'Gruppen nach Namen zuordnen',
      mappings: 'Gruppenzuordnungen',
      missingSet: '(existiert nicht)',
    },
    test: {
      title: 'Verbindung testen',
      description:
        'Verbindet sich mit den obigen Einstellungen und verwendet dabei die Zugangsdaten des Dienstkontos, sofern eines eingerichtet ist. Geben Sie einen Benutzernamen ein, um auch diesen Benutzer zu finden und seine Gruppen mit den Berechtigungssätzen aufzulisten, die sie vergeben. Das Passwort dieses Benutzers wird nicht gesendet, und niemand wird mit seinem Konto angemeldet.',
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
      noPermission:
        'Das Testen der Verbindung erfordert die Berechtigung „Verbindung testen“ des LDAP-Verzeichnisses, die Ihre Rolle nicht hat.',
      groupsTitle:
        'Die Gruppen des Benutzers und die Berechtigungssätze, die sie vergeben',
      noSets: 'kein Berechtigungssatz',
    },
    enabledWithErrors: 'Ein, mit Fehlern',
  },
  permissions: {
    directory: 'LDAP-Verzeichnis',
    testConnection: 'Verbindung testen',
  },
  audit: {
    operations: {
      testConnection: 'LDAP-Verbindung testen',
    },
  },
  issues: {
    BOOLEAN: 'muss true oder false sein.',
    TEXT: 'muss Text sein.',
    ONE_OF: 'muss einer dieser Werte sein: {{values}}.',
    PROVIDER_ID:
      'muss mit einem Kleinbuchstaben beginnen und darf nur Kleinbuchstaben, Ziffern und Bindestriche enthalten (höchstens 64).',
    NUMBER_RANGE: 'muss eine ganze Zahl von {{min}} bis {{max}} sein.',
    URL_LIST: 'muss eine URL oder eine Liste von URLs sein.',
    URL_INVALID:
      'Server {{index}} ist keine ldap://- oder ldaps://-URL aus Host und optionalem Port; sie darf keinen Benutzernamen, kein Passwort, keinen Pfad, keine Abfrage und kein Fragment enthalten.',
    URL_TOO_MANY: 'enthält mehr als {{max}} Server.',
    URL_INSECURE:
      'Server {{index}} verwendet unverschlüsseltes ldap:// ohne startTls, sodass Passwörter im Klartext über das Netzwerk gehen würden. Verwenden Sie ldaps:// oder startTls, oder setzen Sie allowInsecureTransport für ein Testverzeichnis.',
    STARTTLS_WITH_LDAPS:
      'gilt nur für ldap://-URLs; eine ldaps://-URL ist bereits verschlüsselt.',
    CERTIFICATE_UNCHECKED:
      'ist false, sodass jeder zwischen Anwendung und Verzeichnis die Passwörter lesen kann. Konfigurieren Sie stattdessen tls.ca oder setzen Sie allowInsecureTransport für ein Testverzeichnis.',
    INSECURE_ALLOWED:
      'ist aktiv: Passwörter können unverschlüsselt über das Netzwerk gehen oder einen ungeprüften Server erreichen. Verwenden Sie es nur mit einem Testverzeichnis.',
    PLACEHOLDER_UNKNOWN:
      'verwendet den Platzhalter {{name}}; nur {{allowed}} sind erlaubt.',
    PLACEHOLDER_MISSING:
      'muss {{placeholders}} verwenden, sonst treffen alle Anmeldungen dieselben Einträge.',
    FILTER_SHAPE: 'muss genau ein LDAP-Filter in Klammern sein.',
    ATTRIBUTE_NAME: 'muss ein Attributname sein.',
    IDENTIFIER_UNSUPPORTED:
      'muss objectGUID oder entryUUID sein; andere Attribute, auch der DN und binäre wie objectSid, sind keine unterstützten Kennungen.',
    LINK_ATTRIBUTES: 'muss eine Liste aus username und email sein.',
    PERMISSION_SETS:
      'muss eine Liste von Schlüsseln für Berechtigungssätze sein.',
    MAPPINGS: 'muss eine Liste von { group, permissionSets } sein.',
    MAPPING_NOT_DN:
      'Eintrag {{index}} nennt eine Gruppe nur beim Namen; geben Sie den vollständigen DN der Gruppe an oder aktivieren Sie groups.matchByName.',
    MAPPING_INVALID_DN: 'Eintrag {{index}} ist kein gültiger DN.',
    MATCH_BY_NAME:
      'ist aktiv: Eine Zuordnung nach Namen trifft jede Gruppe dieses Namens, in jeder Organisationseinheit. Bevorzugen Sie vollständige DNs.',
    REQUIRED: 'ist erforderlich, solange LDAP aktiviert ist.',
    SEARCH_BASE_REQUIRED:
      'ist erforderlich, solange LDAP aktiviert ist, es sei denn, userDnTemplate ist gesetzt.',
    BIND_PASSWORD_REQUIRED:
      'ist mit bindDn erforderlich; setzen Sie LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      'erfordert Active Directory; andere Verzeichnisse kennen keine transitive Mitgliedschaftsregel.',
    CA_UNREADABLE: 'ist weder PEM-Text noch eine lesbare Datei.',
    AUTHORIZATION_MISSING:
      'benötigt das Autorisierungs-Plugin, um Berechtigungssätze zuzuweisen; registrieren Sie es oder entfernen Sie die Einstellung.',
    ENDPOINT_MISSING:
      'ist true, aber auth.plugins enthält kein ldap(runtime)-Plugin. Fügen Sie ldap(runtime) aus @nocobase/app-plugin-auth-ldap/server zu auth.plugins in server/config/auth.ts hinzu.',
    ENDPOINT_DUPLICATE:
      'ist true, aber auth.plugins enthält mehr als ein ldap(runtime).',
    PERMISSION_SET_MISSING:
      'nennt Berechtigungssätze, die nicht existieren: {{keys}}. Anmeldungen von Benutzern, die sie erhalten würden, werden abgelehnt, bis sie angelegt sind.',
    LABEL: 'muss Gebietsschemas ({{locales}}) nicht leerem Text zuordnen.',
    ENDPOINT_FOREIGN:
      'kann nicht angewendet werden: auth.plugins enthält ein ldap(runtime), das nicht mit der Runtime dieser Anwendung erstellt wurde. Erstellen Sie es in server/config/auth.ts dieser Anwendung als ldap(runtime) mit der Runtime, die defineAuthConfig({ defaults: (runtime) => … }) erhält, und teilen Sie eine Instanz nie zwischen Anwendungen.',
    ENDPOINT_NOT_SERVED:
      'ist true, aber der Authentifizierungsdienst stellt keinen einzelnen für diese Anwendung erstellten ldap(runtime)-Endpunkt bereit. Fügen Sie ldap(runtime) aus @nocobase/app-plugin-auth-ldap/server zu auth.plugins in server/config/auth.ts hinzu.',
    PROVIDER_ID_RESERVED:
      'ist bereits die Konto-Provider-ID einer anderen Anmeldemethode ({{method}}), deren Kontoverknüpfungen LDAP teilen würde. Geben Sie LDAP eine eigene ID, etwa ldap oder ldap-corp.',
    CLIENT_CERT_PAIR:
      'benötigt tls.cert und tls.key: Ein Client-Zertifikat wird mit seinem privaten Schlüssel vorgelegt.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: 'ist festgelegt, tls.key aber nicht.',
    CLIENT_CERT_UNREADABLE:
      'ist weder PEM-Text noch eine lesbare Datei mit einem Zertifikat.',
    CLIENT_KEY_UNREADABLE:
      'ist weder PEM-Text noch eine lesbare Datei mit einem privaten Schlüssel, oder seine Passphrase (tls.passphrase) fehlt oder ist falsch.',
    CLIENT_KEY_MISMATCH:
      'ist nicht der private Schlüssel des Zertifikats in tls.cert.',
  },
  diagnostics: server.diagnostics,
};

export default deDE;
