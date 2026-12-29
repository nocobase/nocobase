import type { AuditLocaleResource } from './en-US.js';

const deDE: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: 'Anmelden',
      signInWithEmail: 'Mit E-Mail-Adresse anmelden',
      signInWithUsername: 'Mit Benutzernamen anmelden',
      signUp: 'Registrieren',
      signOut: 'Abmelden',
      changePassword: 'Passwort ändern',
      resetPassword: 'Passwort zurücksetzen',
      updateProfile: 'Profil aktualisieren',
      createApiKey: 'API-Schlüssel erstellen',
      revokeApiKey: 'API-Schlüssel widerrufen',
      signInWithProvider: 'Mit einem Anbieter anmelden',
      requestPasswordReset: 'Passwortzurücksetzung anfordern',
      changeEmail: 'E-Mail-Adresse ändern',
      deleteAccount: 'Konto löschen',
      revokeSessions: 'Sitzungen widerrufen',
      linkAccount: 'Konto verknüpfen',
      unlinkAccount: 'Kontoverknüpfung aufheben',
      deviceAuthorization: 'Gerät autorisieren',
      twoFactor: 'Zwei-Faktor-Authentifizierung',
      passkey: 'Passkey',
      testAuthenticator: 'Anmeldemethode testen',
    },
  },
  authenticators: {
    types: {
      username: 'Anmeldung mit Benutzernamen',
      deviceAuthorization: 'Anmeldung über die Befehlszeile',
      bearer: 'Bearer-Token',
      twoFactor: 'Zwei-Faktor-Authentifizierung',
      social: 'Social-Anmeldung',
      oidc: 'Single Sign-on (OIDC)',
    },
    fields: {
      verificationUri: 'Genehmigungsseite',
      verificationUriHint:
        'Wo Personen eine Anmeldung genehmigen, zum Beispiel /device.',
      expiresIn: 'Gültigkeit des Codes',
      expiresInHint:
        'Wie lange ein Code genehmigt werden kann, zum Beispiel 10m.',
      interval: 'Abfrageintervall',
      intervalHint:
        'Wie oft die Befehlszeile das Ergebnis abfragt, zum Beispiel 5s.',
      clientIds: 'Zugelassene Clients',
      clientIdsHint:
        'Die Befehlszeilen-Clients, die eine Anmeldung anfordern dürfen. Leer steht für nocobase-cli.',
      provider: 'Anbieter',
      clientId: 'Client-ID',
      clientSecret: 'Client-Secret',
      tenantId: 'Mandanten-ID',
      tenantIdHint:
        'Nur für Microsoft: der Entra-ID-Mandant, dessen Konten sich anmelden dürfen.',
      signUp: 'Unbekannte Konten',
      signUpHint:
        'Ob die Anmeldung mit einem noch nicht verknüpften Konto einen Benutzer anlegt oder sich nur vorhandene Benutzer anmelden dürfen.',
      label: 'Name auf der Anmeldeseite',
      labelHint:
        'Text der Anmeldeschaltfläche. Leer steht für den Namen der Anmeldemethode.',
      socialLabelHint:
        'Text der Anmeldeschaltfläche. Leer steht für den Namen des Anbieters, etwa GitHub.',
      discoveryUrl: 'Discovery-URL',
      discoveryUrlHint:
        'Die Adresse der OpenID-Connect-Konfiguration des Anbieters. Die übrigen Adressen werden automatisch ermittelt.',
      authorizationUrl: 'Autorisierungs-URL',
      authorizationUrlHint:
        'Nur für Anbieter ohne Discovery-URL, zusammen mit der Token-URL.',
      tokenUrl: 'Token-URL',
      userInfoUrl: 'Benutzerinfo-URL',
      scopes: 'Scopes',
      scopesHint:
        'Was die Anwendung beim Anbieter anfordert. Leer steht für openid, profile und email.',
      pkce: 'PKCE',
      pkceHint:
        'Verhindert, dass andere den Anmeldecode verwenden. Nur ausschalten, wenn der Anbieter es nicht unterstützt.',
      issuer: 'Name in der Authentifizierungs-App',
      issuerHint:
        'Steht in Google Authenticator, 1Password und anderen Apps neben dem Code. Ohne Angabe NocoBase.',
      trustDeviceDays: 'Geräten vertrauen (Tage)',
      trustDeviceDaysHint:
        '0 bis 365. So lange fragt ein vertrautes Gerät nicht nach einem Code; bei 0 wird bei jeder Anmeldung gefragt.',
    },
    signUp: {
      create: 'Benutzer anlegen',
      existing: 'Nur vorhandene Benutzer dürfen sich anmelden',
    },
    hints: {
      callbackUrl: 'Callback-URL',
      savedNotInUse: 'Gespeichert, aber nicht in Verwendung: {{message}}',
      shadowed:
        'Eine Umgebungsvariable legt den Wert fest: {{paths}}. Entfernen Sie sie, um den Wert hier zu ändern.',
    },
    usedBy: {
      notificationChannel: 'Benachrichtigungskanal: {{name}}',
      userSync: 'Benutzersynchronisierung: {{name}}',
    },
    test: {
      connected: 'Die Verbindung funktioniert.',
      failed: 'Die Verbindung ist fehlgeschlagen.',
      unreachable:
        'Der Anbieter ist nicht erreichbar. Prüfen Sie die Adresse und das Netzwerk.',
      discoveryInvalid:
        'Die Adresse lieferte keine gültige OpenID-Connect-Konfiguration. Prüfen Sie die Discovery-URL.',
      credentialsRejected:
        'Der Anbieter hat die Client-ID oder das Client-Secret abgelehnt.',
      tokenEndpointFailed:
        'Die Token-Adresse des Anbieters hat nicht wie erwartet geantwortet. Prüfen Sie die Token-URL.',
    },
    problems: {
      duration:
        '{{label}} muss eine Zeitdauer sein, zum Beispiel 30s, 10m oder 1h.',
      trustDeviceDays: '{{label}} muss eine ganze Zahl von 0 bis 365 sein.',
    },
    errors: {
      readOnly:
        'Diese Anwendung kann ihre Konfiguration nicht zur Laufzeit ändern.',
      notFound: 'Es gibt keine Anmeldemethode mit dem Namen {{name}}.',
      nameTaken: 'Der Name {{name}} ist vergeben. Wählen Sie einen anderen.',
      typeUnknown:
        'Kein Plugin dieser Anwendung stellt den Typ {{type}} bereit.',
      singletonExists:
        'Von diesem Typ ist nur eine Anmeldemethode erlaubt, und {{name}} besteht bereits.',
      notRestorable:
        '{{name}} wurde hier hinzugefügt, daher gibt es keine bereitgestellte Definition zum Wiederherstellen.',
      notDeletable:
        '{{name}} kann nicht gelöscht werden, weil die Bereitstellung es definiert. Schalten Sie es stattdessen aus.',
      inUse:
        '{{name}} wird verwendet: {{labels}}. Wählen Sie dort zuerst eine andere Anmeldemethode.',
      identityChange:
        'Diese Änderung kann {{total}} verknüpfte Konten von der Anmeldung ausschließen. Bestätigen Sie sie, um fortzufahren.',
      identityChangeUsedBy:
        'Diese Änderung kann Synchronisierungsquellen, die diese Anmeldemethode verwenden, an der Synchronisierung hindern: {{names}}. Bestätigen Sie sie, um fortzufahren.',
      identityChangeLinkedAndUsedBy:
        'Diese Änderung kann {{total}} verknüpfte Konten von der Anmeldung ausschließen und Synchronisierungsquellen, die diese Anmeldemethode verwenden, an der Synchronisierung hindern: {{names}}. Bestätigen Sie sie, um fortzufahren.',
      lastSignInMethod:
        'Dies ist die letzte Anmeldemöglichkeit. Aktivieren Sie zuerst eine andere Anmeldemethode.',
      secretRequired:
        'Die Adresse gehört zu einem anderen Server, daher muss das Secret erneut eingegeben werden. Wenn die Bereitstellung das Secret festlegt, ändern Sie die Adresse dort.',
      testLimited:
        'Zu viele Verbindungstests. Versuchen Sie es in einer Minute erneut.',
      testUnsupported:
        'Anmeldemethoden vom Typ {{type}} haben keinen Verbindungstest.',
      invalid:
        '{{name}} kann mit diesen Einstellungen nicht verwendet werden: {{message}}',
    },
  },
};

export default deDE;
