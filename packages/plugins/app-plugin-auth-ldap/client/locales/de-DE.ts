import type { AuthLdapResource } from './en-US.js';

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
    humanOnly:
      'Der Test bindet das Dienstkonto des Verzeichnisses; nur eine Person darf ihn ausführen.',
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
  diagnostics: {
    CONNECTION_REFUSED: 'Der Server hat die Verbindung abgelehnt.',
    HOST_NOT_FOUND: 'Der Hostname konnte nicht aufgelöst werden.',
    HOST_UNREACHABLE: 'Der Host ist nicht erreichbar.',
    CONNECTION_CLOSED: 'Der Server hat die Verbindung geschlossen.',
    TIMEOUT: 'Der Server hat nicht rechtzeitig geantwortet.',
    TLS_FAILED:
      'Der TLS-Handshake ist fehlgeschlagen: Das Serverzertifikat ist nicht vertrauenswürdig oder passt nicht zum Hostnamen.',
    STARTTLS_FAILED:
      'StartTLS ist fehlgeschlagen: Der Server hat es abgelehnt, oder sein Zertifikat ist nicht vertrauenswürdig oder passt nicht zum Hostnamen.',
    SERVICE_BIND_REFUSED:
      'Das Verzeichnis hat das Dienstkonto (bindDn / bindPassword) abgelehnt.',
    BIND_FAILED: 'Der Bind ist mit LDAP-Ergebnis {{result}} fehlgeschlagen.',
    SEARCH_BASE_MISSING: 'Die Suchbasis für Benutzer existiert nicht.',
    SEARCH_FAILED: 'Die Suche ist mit LDAP-Ergebnis {{result}} fehlgeschlagen.',
    GROUPS_FAILED:
      'Das Lesen der Gruppen des Benutzers ist mit LDAP-Ergebnis {{result}} fehlgeschlagen.',
    CA_UNREADABLE: 'Die CA-Zertifikatsdatei kann nicht gelesen werden.',
    INSECURE_TRANSPORT:
      'Server {{index}} ist unverschlüsselt und allowInsecureTransport ist aus.',
    NO_SERVER: 'Es ist keine verwendbare Server-URL konfiguriert.',
    DEADLINE_EXCEEDED:
      'Das Verzeichnis wurde nicht innerhalb der Frist fertig.',
    LDAP_RESULT: 'Der Server hat mit LDAP-Ergebnis {{result}} geantwortet.',
    UNKNOWN: 'Das Verzeichnis konnte nicht verwendet werden.',
    USER_NOT_FOUND: 'Kein Benutzer entspricht dem Filter.',
    USER_AMBIGUOUS:
      'Mehrere Benutzer entsprechen dem Filter; sorgen Sie dafür, dass er nur einen Eintrag trifft.',
    USER_DISABLED: 'Der Benutzer ist im Verzeichnis deaktiviert.',
    USER_NO_IDENTIFIER:
      'Der Benutzer hat keine verwendbare {{attribute}}-Kennung.',
    USER_REFUSED: 'Der Benutzer kann sich nicht anmelden.',
    NOT_REACHED: 'Nicht erreicht.',
    RESOLVED: 'Aufgelöst.',
    PARTLY_RESOLVED: 'Aufgelöst; nicht aufgelöst: {{hosts}}.',
    CONNECTED: 'Mit {{url}} verbunden.',
    CONNECTED_STARTTLS: 'Mit {{url}} verbunden und TLS gestartet.',
    SERVICE_BOUND: 'Das Dienstkonto wurde angemeldet.',
    ANONYMOUS_BOUND: 'Anonym gebunden.',
    NO_SEARCH_BASE:
      'Keine Suchbasis für Benutzer: Benutzer werden direkt über die DN-Vorlage gebunden.',
    SEARCH_BASE_READABLE: 'Die Suchbasis für Benutzer kann gelesen werden.',
    USER_FOUND: '{{dn}} gefunden.',
    GROUPS_NOT_READ: 'Gruppen werden nicht gelesen.',
    GROUPS_COUNTED: '{{count}} Gruppe(n).',
    GROUPS_INCOMPLETE:
      'Die Gruppen des Benutzers konnten nicht vollständig gelesen werden: Das Verzeichnis lieferte eine Teilliste oder verwies auf einen anderen Server.',
    GROUPS_USERNAME_MISSING:
      'Der Gruppensuchfilter benötigt das Attribut {{attribute}} des Benutzers, das das Verzeichnis nicht geliefert hat.',
    DN_TEMPLATE_NOT_TESTED:
      'Benutzer binden direkt über die DN-Vorlage; geben Sie einen Benutzernamen ein, um den benannten Eintrag zu lesen.',
    DN_TEMPLATE_UNREADABLE:
      'Der Eintrag {{dn}} existiert nicht oder kann ohne das Passwort des Benutzers nicht gelesen werden; Suche und Gruppen wurden nicht getestet.',
    GROUPS_MAPPING_AMBIGUOUS:
      'Die Zuordnung nach Namen {{group}} passt auf mehr als eine Gruppe des Benutzers, daher wird seine Anmeldung abgelehnt. Ordnen Sie diese Gruppen über ihren vollständigen DN zu.',
    STRONGER_AUTH_REQUIRED:
      'Das Verzeichnis lehnt einen einfachen Bind auf dieser Verbindung ab (strongerAuthRequired): Verwenden Sie ldaps:// oder startTls; ein Domänencontroller, der LDAP-Signierung verlangt, lehnt ihn über unverschlüsseltes LDAP ab.',
    CLIENT_CERT_UNREADABLE:
      'Das Client-Zertifikat oder sein Schlüssel (tls.cert, tls.key) kann nicht gelesen werden.',
    CLIENT_CERT_REQUIRED:
      'Der Server hat die Verbindung während des TLS-Handshakes geschlossen: Er verlangt möglicherweise ein Client-Zertifikat, und keines ist konfiguriert (tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      'Der Server hat das vorgelegte Client-Zertifikat abgelehnt: Er akzeptiert es nicht (nicht von einer vertrauenswürdigen CA ausgestellt, abgelaufen oder widerrufen).',
    CLIENT_CERT_MAYBE_REJECTED:
      'Jeder Server hat die Verbindung nach dem Vorlegen des Client-Zertifikats ohne Angabe von Gründen geschlossen: Möglicherweise akzeptiert er dieses Zertifikat nicht (nicht von einer vertrauenswürdigen CA ausgestellt, abgelaufen oder widerrufen), oder das Netzwerk hat die Verbindung getrennt.',
  },
};

export default deDE;
