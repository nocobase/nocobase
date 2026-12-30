import type { AuthLdapServerResource } from './en-US.js';

const deDE: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: 'Name auf der Anmeldeseite',
    labelHint: 'Ohne Angabe wird der Name der Anmeldemethode angezeigt.',
    directoryType: 'Verzeichnistyp',
    url: 'Server',
    userSearch_base: 'Basis der Benutzersuche',
    bindDn: 'DN des Dienstkontos',
    bindPassword: 'Passwort des Dienstkontos',
    tls_ca: 'CA-Zertifikat',
    attributes_id: 'Attribut der externen ID',
    userSearch_filter: 'Filter der Benutzersuche',
    attributes_username: 'Attribut des Benutzernamens',
    attributes_email: 'Attribut der E-Mail-Adresse',
    attributes_name: 'Attribut des Namens',
    users_autoCreate: 'Benutzer bei der ersten Anmeldung erstellen',
    users_linkExistingBy: 'Vorhandene Benutzer verknüpfen über',
    users_syncName: 'Namen bei der Anmeldung aktualisieren',
    users_syncEmail: 'E-Mail-Adresse bei der Anmeldung aktualisieren',
    users_defaultPermissionSets: 'Berechtigungssätze für neue Benutzer',
    baseDn: 'Basis-DN',
    baseDnHint: 'Nur was sich darunter befindet, wird synchronisiert.',
    userFilter: 'Benutzerfilter',
    userFilterHint:
      'Ein LDAP-Filter für die zu synchronisierenden Personen. Ein eigener Filter für Active Directory muss Computerkonten ausschließen.',
  },
  problems: {
    hiddenSet:
      'Ein gespeicherter Berechtigungssatz kann hier nicht angezeigt werden. Entfernen Sie ihn und wählen Sie die Berechtigungssätze erneut aus.',
    url: '{{label}}: Geben Sie höchstens 10 Adressen mit ldap:// oder ldaps:// an, die nur aus einem Host und einem optionalen Port bestehen.',
    ca: '{{label}}: Geben Sie den Text eines PEM-Zertifikats ein.',
    filter:
      '{{label}}: Geben Sie einen Filter in Klammern an, der den Platzhalter für den Benutzernamen enthält.',
    attribute: '{{label}}: Geben Sie den Namen eines Verzeichnisattributs ein.',
    baseDn:
      '{{label}}: Geben Sie einen Distinguished Name ein, z. B. DC=example,DC=com.',
    userFilter:
      '{{label}}: Geben Sie einen gültigen LDAP-Filter in Klammern ohne Platzhalter für den Benutzernamen ein.',
  },
  syncErrors: {
    authenticatorInvalid:
      'Die Einstellungen des Authentifikators sind nicht verwendbar. Prüfen Sie sie auf der Seite „Authentifizierung“.',
    connectionInvalid:
      'Die Verbindungseinstellungen sind nicht verwendbar. Prüfen Sie sie in den Einstellungen der Quelle.',
    baseDnMissing:
      'Geben Sie in den Einstellungen der Quelle einen Basis-DN ein.',
    userFilterMissing:
      'Geben Sie in den Einstellungen der Quelle einen Benutzerfilter ein.',
    baseDnNotFound:
      'Der Basis-DN existiert nicht, liegt auf einem anderen Server oder ist für das Dienstkonto nicht sichtbar.',
    userFilterRefused: 'Das Verzeichnis akzeptiert den Benutzerfilter nicht.',
    accessDenied:
      'Das Dienstkonto darf den Basis-DN nicht lesen. Prüfen Sie das Konto und seine Berechtigungen.',
    tooManyUsers:
      'Mehr als 10.000 Benutzer entsprechen dem Filter. Teilen Sie sie auf mehrere Quellen mit eigenem Basis-DN oder Benutzerfilter auf.',
    tooManyUnits:
      'Unter dem Basis-DN gibt es mehr als 2.500 Organisationseinheiten. Teilen Sie sie auf mehrere Quellen mit eigenem Basis-DN auf.',
    serverLimit:
      'Der Server begrenzt die Anzahl der zurückgegebenen Einträge, daher konnte nicht alles gelesen werden. Erhöhen Sie seine Grenzwerte für das Dienstkonto.',
    interrupted:
      'Das Lesen des Verzeichnisses wurde vorzeitig unterbrochen. Versuchen Sie es später erneut.',
    unitWithoutId:
      'Eine Organisationseinheit hat keine verwendbare externe ID. Prüfen Sie das Attribut der externen ID und die Berechtigungen des Dienstkontos.',
  },
  testFailures: {
    SERVICE_BIND_REFUSED:
      'Das Verzeichnis hat das Dienstkonto abgelehnt. Prüfen Sie DN und Passwort.',
    BIND_FAILED: 'Das Verzeichnis konnte das Dienstkonto nicht prüfen.',
    SEARCH_FAILED:
      'Das Verzeichnis konnte die Basis der Benutzersuche nicht durchsuchen.',
    LDAP_RESULT: 'Das Verzeichnis hat mit einem Fehler geantwortet.',
    PERMISSION_SET_MISSING:
      'Ein Berechtigungssatz für neue Benutzer ist nicht mehr vorhanden, daher können sich Personen ohne Konto nicht anmelden. Wählen Sie einen anderen.',
    RATE_LIMITED:
      'Zu viele Verbindungstests. Versuchen Sie es in einer Minute erneut.',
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
