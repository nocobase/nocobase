import auditLabels from '../../locales/de-DE.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: 'Etwas ist schief gelaufen. Bitte versuchen Sie es erneut.',
    network:
      'Der Server konnte nicht erreicht werden. Überprüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    rateLimited:
      'Zu viele Versuche. Bitte warten Sie einen Moment und versuchen Sie es erneut.',
    INVALID_EMAIL_OR_PASSWORD: 'Falsche E-Mail-Adresse oder falsches Passwort.',
    INVALID_USERNAME_OR_PASSWORD:
      'Falscher Benutzername oder falsches Passwort.',
    INVALID_PASSWORD: 'Falsches Passwort.',
    INVALID_EMAIL: 'Geben Sie eine gültige E-Mail-Adresse ein.',
    INVALID_USERNAME:
      'Benutzernamen dürfen nur Buchstaben, Ziffern, Unterstriche und Punkte enthalten.',
    USERNAME_TOO_SHORT: 'Dieser Benutzername ist zu kurz.',
    USERNAME_TOO_LONG: 'Dieser Benutzername ist zu lang.',
    USERNAME_IS_ALREADY_TAKEN: 'Dieser Benutzername ist bereits vergeben.',
    USER_ALREADY_EXISTS:
      'Ein Konto mit dieser E-Mail-Adresse existiert bereits.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      'Ein Konto mit dieser E-Mail-Adresse existiert bereits. Verwenden Sie eine andere E-Mail.',
    PASSWORD_TOO_SHORT: 'Dieses Passwort ist zu kurz.',
    RESET_PASSWORD_DISABLED:
      'Das Zurücksetzen des Self-Service-Passworts ist nicht aktiviert. Wenden Sie sich an einen Administrator, um Ihr Passwort zurückzusetzen.',
    PASSWORD_TOO_LONG: 'Dieses Passwort ist zu lang.',
    EMAIL_NOT_VERIFIED:
      'Überprüfen Sie Ihre E-Mail-Adresse, bevor Sie sich anmelden.',
    INVALID_TOKEN: 'Dieser Link ist ungültig oder abgelaufen.',
    TOKEN_EXPIRED: 'Dieser Link ist abgelaufen.',
    ACCOUNT_DISABLED:
      'Dieses Konto ist deaktiviert. Kontaktieren Sie Ihren Administrator.',
    SERVICE_ACCOUNT_NO_LOGIN:
      'Ein Dienstkonto kann sich nicht anmelden; es funktioniert nur über API-Tasten.',
    invalidOriginWithAddress:
      'Dieser Ursprung ist nicht vertrauenswürdig. Setzen Sie app.publicOrigin in config.yml auf {{origin}}, starten Sie die Anwendung neu und versuchen Sie es erneut.',
    INVALID_ORIGIN:
      'Dieser Ursprung ist nicht vertrauenswürdig. Überprüfen Sie app.publicOrigin in config.yml, starten Sie die Anwendung neu und versuchen Sie es erneut.',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'Sie können Ihre einzige Anmeldemöglichkeit nicht trennen.',
    INVALID_CSRF_ORIGIN:
      'Diese Anfrage kam von einer anderen Website und wurde abgelehnt. Laden Sie die Seite neu und versuchen Sie es erneut.',
    SESSION_NOT_FRESH:
      'Melden Sie sich zu Ihrer Sicherheit ab und erneut an, und versuchen Sie es dann noch einmal.',
    ACCOUNT_NOT_FOUND:
      'Dieses Konto wurde nicht gefunden. Laden Sie die Seite neu und versuchen Sie es erneut.',
    APP_ACCESS_DENIED: 'Ihr Konto hat keinen Zugriff auf diese Anwendung.',
  },
  settings: {
    title: 'Authentifizierung',
    navigationDescription:
      'Wie sich Personen anmelden, registrieren, Passwörter wiederherstellen und angemeldet bleiben.',
    description:
      'Wer sich wie anmelden kann, ob sich Personen selbst registrieren können, wie Passwörter wiederhergestellt werden und wie lange eine Anmeldung gilt. Registrierungs-, Passwort- und Sitzungseinstellungen ändern Sie hier: Eine gespeicherte Änderung gilt sofort für neue Anmeldungen und Anfragen. Anmeldemethoden werden im Code hinzugefügt und hier aufgeführt.',
    loadFailed:
      'Die Authentifizierungseinstellungen konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
    yes: 'Ja',
    no: 'Nein',
    source: {
      env: 'Umgebungsvariable',
      file: 'config.yml',
      code: 'Code',
      default: 'Standard',
      store: 'Hier gespeichert',
    },
    columns: {
      source: 'Quelle',
      method: 'Methode',
      config: 'Konfiguration',
      status: 'Status',
    },
    duration: {
      days_one: '{{count}} Tag',
      days_other: '{{count}} Tage',
      hours_one: '{{count}} Stunde',
      hours_other: '{{count}} Stunden',
      minutes_one: '{{count}} Minute',
      minutes_other: '{{count}} Minuten',
      seconds_one: '{{count}} Sekunde',
      seconds_other: '{{count}} Sekunden',
    },
    tabs: {
      methods: 'Anmeldemethoden',
      registration: 'Registrierung',
      password: 'Passwort und Wiederherstellung',
      session: 'Sitzungen und Sicherheit',
    },
    issues: {
      title_one: '{{count}} Punkt braucht Aufmerksamkeit',
      title_other: '{{count}} Punkte brauchen Aufmerksamkeit',
      passwordResetUnavailable:
        'Die Passwortwiederherstellung ist aus: Wer sein Passwort vergisst, muss einen Administrator bitten, es zurückzusetzen.',
      publicOriginMissing:
        'app.publicOrigin ist nicht gesetzt: Links in E-Mails und Callback-URLs für die Anmeldung über Drittanbieter können nicht erstellt werden.',
      registrationFeedback:
        'Wer sich mit einer E-Mail-Adresse registriert, die bereits ein Konto hat, erhält keinen Hinweis. Aktivieren Sie die Anmeldung nach der Registrierung, die E-Mail-Bestätigung oder einen Hinweis für bestehende Benutzer.',
      view: 'Anzeigen',
    },
    status: {
      enabled: 'An',
      incomplete: 'Unvollständig',
      notConfigured: 'Nicht konfiguriert',
    },
    methods: {
      details: 'Details',
      howToEnable: 'So aktivieren Sie es',
      addProvider: 'Anbieter hinzufügen',
      missingSettings: '{{provider}}: {{settings}} fehlt',
      migration: 'Datenbankmigration',
      noteRedeploy:
        'Um eine Anmeldemethode einzuschalten, ändern Sie Code oder Konfiguration und stellen neu bereit; Methoden mit neuen Tabellen (Zwei-Faktor-Authentifizierung, Passkeys) brauchen zusätzlich eine Datenbankmigration.',
      noteUsers:
        'Deaktivieren Sie einen Benutzer, setzen Sie sein Passwort zurück oder widerrufen Sie seine Sitzungen über das Aktionsmenü seiner Zeile unter „Benutzer“.',
      password: {
        title: 'Passwort',
        descriptionEmail: 'E-Mail und Passwort',
        description: 'E-Mail oder Benutzername und Passwort',
      },
      device: {
        title: 'Anmeldung über die Befehlszeile',
        description:
          'Die Anmeldung eines Befehlszeilenwerkzeugs im Browser freigeben (/device)',
      },
      apiKey: {
        title: 'API-Schlüssel',
        description: 'Programme rufen die API ohne die Anmeldeseite auf',
      },
      sso: {
        title: 'Single Sign-on (OIDC)',
        description:
          'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID und mehr',
      },
      social: {
        title: 'Social-Konten',
        description: 'Google, GitHub, Microsoft und mehr',
      },
      twoFactor: {
        title: 'Zwei-Faktor-Authentifizierung',
        description: 'Nach dem Passwort einen Einmalcode eingeben',
      },
      passkey: {
        title: 'Passkeys',
        description:
          'Mit Fingerabdruck, Gesicht oder Sicherheitsschlüssel anmelden',
      },
    },
    signInPage: {
      title: 'Was die Anmeldeseite zeigt',
      password: 'E-Mail oder Benutzername und Passwort',
      signUp: 'Noch kein Konto? Registrieren',
      forgotPassword: 'Passwort vergessen',
      providers: 'Mit {{names}} anmelden',
      noProviders: 'Schaltflächen für die Anmeldung über Drittanbieter',
      noButton: 'konfiguriert, keine Schaltfläche auf der Anmeldeseite',
      notRendered: 'aktiviert, aber deine Anmeldeseite zeigt es nicht an',
      hidden: 'nicht angezeigt',
    },
    registration: {
      title: 'Selbstregistrierung',
      selfSignUp: 'Personen können sich selbst registrieren',
      selfSignUpHint:
        'Die Anmeldeseite zeigt „Kein Konto? Registrieren“. Ausgeschaltet verschwindet der Einstieg und der Server lehnt Registrierungen ab; später lässt es sich wieder einschalten.',
      allowed: 'Erlaubt',
      notAllowed: 'Nicht erlaubt',
      autoSignIn: 'Direkt nach der Registrierung angemeldet',
      requireEmailVerification: 'E-Mail-Bestätigung',
      requireEmailVerificationHint:
        'Neue Konten bestätigen ihre E-Mail-Adresse, bevor sie sich anmelden können.',
      required: 'Erforderlich',
      notRequired: 'Nicht erforderlich',
      invite: 'Einladungen',
      inviteAction: 'Unter „Benutzer“ einladen',
      inviteDescription:
        'Bei ausgeschalteter Selbstregistrierung treten neue Mitglieder über einen Einladungslink bei, der unter „Benutzer“ versendet wird.',
      autoSignInHint:
        'Personen sind direkt nach der Registrierung angemeldet. Ist dies und die E-Mail-Bestätigung aus, erfährt eine Person nichts, wenn sie eine bereits registrierte E-Mail-Adresse verwendet.',
      requireEmailVerificationNoSender:
        'Neue Konten bestätigen ihre E-Mail-Adresse, bevor sie sich anmelden können. Dafür ist ein Versand für Bestätigungs-E-Mails nötig, den die Anwendung noch nicht hat.',
      inviteLabel: 'Einladungslinks',
      inviteValue: 'Versand über Benutzer',
    },
    password: {
      title: 'Passwortregeln',
      username: 'Benutzername',
      usernameValue:
        '{{min}}–{{max}} Buchstaben, Ziffern, Unterstriche oder Punkte, Groß- und Kleinschreibung egal',
      minLength: 'Mindestlänge',
      minLengthHint:
        'Kürzere Passwörter werden bei Registrierung, Änderung oder Zurücksetzung abgelehnt.',
      maxLength: 'Höchstlänge',
      maxLengthHint: 'Längere Passwörter werden abgelehnt.',
      characters: 'Zeichen',
      usernameHint: 'Durch username() im Code festgelegt.',
    },
    reset: {
      title: 'Passwort vergessen (Wiederherstellung per E-Mail)',
      off: 'Aus',
      custom:
        'Die Anwendung sendet Zurücksetzen-E-Mails mit ihrem eigenen sendResetPassword-Callback, der Vorrang vor den folgenden Prüfungen hat.',
      enabled: 'Per E-Mail wiederherstellen',
      senderMailer: 'Verwendet den Mailer {{name}}',
      senderInline: 'Verwendet auth.email ({{provider}})',
      sender_legacyChannel: 'Verwendet einen alten Benachrichtigungskanal',
      sender_custom: 'Der eigene Callback der Anwendung',
      sender_none: 'Es ist kein E-Mail-Versand konfiguriert',
      publicOrigin: 'Öffentliche Adresse der Anwendung',
      publicOriginMissing:
        'nicht gesetzt, daher können keine Zurücksetzen-Links erstellt werden',
      availableNote:
        'Die Anmeldeseite zeigt „Passwort vergessen“, und Personen setzen ihr Passwort über den per E-Mail gesendeten Link zurück.',
      unavailableNote:
        'Die Anmeldeseite zeigt „Passwort vergessen“ nur, wenn dies eingeschaltet, ein Absender gewählt und die öffentliche Adresse gesetzt ist. Bis dahin bitten Personen, die ihr Passwort vergessen haben, einen Administrator, es unter Benutzer zurückzusetzen.',
      customLabel: 'Zurücksetzungs-E-Mails',
      mailer: 'Absender für Zurücksetzungs-E-Mails',
      mailerHint:
        'In Gebrauch: {{sender}}. Zurücksetzungs-E-Mails sind pro E-Mail- und IP-Adresse begrenzt.',
      mailerMissing:
        'Noch kein Absender verfügbar; fügen Sie der Anwendung zuerst einen hinzu.',
      mailerDeployment: 'Wie die Bereitstellung wählt',
      mailerDeploymentNamed: 'Wie die Bereitstellung wählt ({{name}})',
      mailerDefault: '{{name}} (Standard)',
      publicOriginHint:
        'Daraus werden die Links in Zurücksetzungs-E-Mails gebildet. Legen Sie app.publicOrigin in der Bereitstellung fest.',
    },
    session: {
      title: 'Sitzungen',
      expiresIn: 'Angemeldet bleiben für',
      expiresInHint:
        'Wie lange eine Anmeldung gilt; sie wird bei Nutzung automatisch verlängert.',
      updateAge: 'Aktualisierungsintervall',
      updateAgeValue: 'Höchstens einmal alle {{duration}}',
      storage: 'Gespeichert in',
      storageHint:
        'In der Datenbank bleiben Sitzungen über Neustarts erhalten, und ein Administrator kann sie unter Benutzer widerrufen.',
      storage_database: 'Datenbank',
      storage_cache: 'Nur Cache',
      cookieCache: 'Cookie-Cache',
      cookieCacheHint:
        'Wenn eingeschaltet, bleibt ein abgemeldetes Gerät angemeldet, bis seine zwischengespeicherte Sitzung abläuft.',
      cookie: 'Cookie',
      httpsOnly: 'Nur HTTPS',
      httpAndHttps: 'HTTP und HTTPS',
      updateAgeHint:
        'Eine genutzte Sitzung wird höchstens so oft verlängert. Darf nicht länger als die Anmeldedauer sein.',
      cookieHint:
        'Von der Bereitstellung festgelegt: Geänderte Cookie-Attribute melden alle ab.',
    },
    security: {
      title: 'Schlüssel und Cookies',
      signingKeys: 'Signaturschlüssel',
      signingKeysHint:
        'Werden in den Geheimnissen der Anwendung verwaltet und hier nie angezeigt. Das Entfernen einer alten Version meldet alle ab.',
      keys_authSecret: 'Ein einzelnes auth.secret, ohne Versionen',
      keys_authSecrets_one:
        'Gesetzt in auth.secrets · aktuell v{{version}}, {{count}} ältere Version behalten',
      keys_authSecrets_other:
        'Gesetzt in auth.secrets · aktuell v{{version}}, {{count}} ältere Versionen behalten',
      keys_secretsKeys_one:
        'Abgeleitet von secrets.keys · aktuell v{{version}}, {{count}} ältere Version behalten',
      keys_secretsKeys_other:
        'Abgeleitet von secrets.keys · aktuell v{{version}}, {{count}} ältere Versionen behalten',
      oauthTokens: 'Tokens von Drittanbietern',
      encrypted: 'Verschlüsselt gespeichert',
      notEncrypted: 'Unverschlüsselt gespeichert',
      rateLimit: 'Begrenzung der Anmeldeanfragen',
      rateLimitHint:
        'Begrenzt, wie oft Anmelde- und andere Authentifizierungsanfragen von einer Adresse angenommen werden.',
      rateLimitEnabled: 'Anfragen begrenzen',
      rateLimitWindow: 'Zeitfenster',
      rateLimitWindowHint: 'Anfragen werden über diesen Zeitraum gezählt.',
      rateLimitMax: 'Anfragen pro Zeitfenster',
      rateLimitMaxHint:
        'Weitere Anfragen derselben Adresse werden abgelehnt, bis das Zeitfenster vorbei ist.',
      requests: 'Anfragen',
      oauthTokensHint:
        'Von der Bereitstellung festgelegt: Eine Änderung macht bereits gespeicherte Tokens unlesbar.',
    },
    blocked: {
      title: 'Konten, die sich nicht anmelden können',
      disabled: 'Deaktivierte Benutzer',
      disabledDescription:
        'Die Anmeldung meldet, dass das Konto deaktiviert ist; ihre angemeldeten Geräte werden abgemeldet und ihre Echtzeitverbindungen geschlossen.',
      service: 'Dienstkonten',
      serviceDescription:
        'Die Identitäten hinter System-API-Schlüsseln; sie rufen die API nur mit Schlüsseln auf und können sich weder mit Passwort noch per Single Sign-on anmelden.',
      cannotSignIn: 'Keine Anmeldung möglich',
    },
    off: 'Aus',
    form: {
      unsaved: 'Ungespeicherte Änderungen',
      discard: 'Änderungen verwerfen',
      save: 'Speichern',
      saved: 'Einstellungen gespeichert',
      savedNow: 'Neue Anmeldungen und Anfragen verwenden sie ab sofort.',
      shadowed:
        'Noch nicht in Gebrauch: Die Umgebungsvariable {{name}} legt den Wert weiterhin fest.',
      overridden:
        'Noch nicht in Gebrauch: Die Bereitstellung legt den Wert weiterhin fest.',
      discardTitle: 'Ungespeicherte Änderungen verwerfen?',
      discardDescription:
        'Ihre Änderungen sind nicht gespeichert. Wenn Sie fortfahren, gehen sie verloren.',
      keepEditing: 'Weiter bearbeiten',
      readOnlyFrom: 'Hier nicht änderbar · festgelegt durch',
      unit: 'Einheit',
      units: {
        seconds: 'Sekunden',
        minutes: 'Minuten',
        hours: 'Stunden',
        days: 'Tage',
      },
      viewOnly:
        'Sie können diese Einstellungen ansehen, aber nicht ändern: Dazu brauchen Sie die Berechtigung „Konfigurieren“ für Authentifizierung.',
      storeDisabled:
        'Diese Einstellungen können hier nicht gespeichert werden, weil die Anwendung keinen Konfigurationsspeicher hat. Ändern Sie sie in config.yml und starten Sie neu.',
      noStore:
        'Diese Einstellungen können während des Betriebs nicht geändert werden. Ändern Sie sie in config.yml und starten Sie neu.',
      errors: {
        range: 'Geben Sie eine ganze Zahl von {{min}} bis {{max}} ein.',
        durationRange: 'Geben Sie eine Dauer von {{min}} bis {{max}} ein.',
        minAboveMax:
          'Die Mindestlänge darf nicht größer als die Höchstlänge sein.',
        updateAgeAboveExpiry: 'Darf nicht länger sein als die Anmeldedauer.',
        noVerificationSender:
          'Die Anwendung kann noch keine Bestätigungs-E-Mails senden. Richten Sie im Code einen Versand für Bestätigungs-E-Mails ein (emailVerification.sendVerificationEmail), bevor Sie dies einschalten.',
        invalid: 'Dieser Wert wurde nicht angenommen.',
        conflict:
          'Jemand anderes hat diese Einstellungen zuerst geändert. Die aktuellen Werte sind geladen, Ihre Änderungen bleiben erhalten; prüfen Sie sie und speichern Sie erneut.',
        readOnly: 'Diese Einstellungen können hier nicht gespeichert werden.',
        locked:
          'Eine geänderte Einstellung ist durch die Bereitstellung festgelegt und kann hier nicht geändert werden.',
        forbidden:
          'Sie haben keine Berechtigung, diese Einstellungen zu ändern.',
        failed:
          'Die Einstellungen konnten nicht gespeichert werden. Versuchen Sie es erneut.',
      },
    },
  },
  guide: {
    handOver: 'An einen Agenten übergeben',
    promptHint:
      'Aus der Konfiguration dieser Anwendung befüllt; bearbeiten Sie ihn bei Bedarf vor dem Kopieren.',
    publicOriginMissing:
      'app.publicOrigin ist nicht gesetzt, daher verwendet der Prompt die Adresse, die Sie gerade aufrufen ({{origin}}). Prüfen Sie, ob es die öffentliche Adresse ist.',
    notes: 'Hinweise',
    after: 'Nach der Bereitstellung',
    twoFactor: {
      title: 'Zwei-Faktor-Authentifizierung aktivieren',
      description:
        'Ist sie aktiv, richten Personen unter „Konto und Sicherheit“ eine Authenticator-App ein und geben nach ihrem Passwort einen 6-stelligen Code ein. Dafür sind eine Codeänderung, eine Datenbankmigration und eine erneute Bereitstellung nötig: Geben Sie den folgenden Prompt Ihrem Entwicklungsagenten (Claude Code, Codex und Ähnliche, im Repository der Anwendung). Diese Seite speichert nichts.',
      note1:
        'Niemand wird gezwungen, sie zu nutzen: Jede Person richtet sie selbst unter „Konto und Sicherheit“ ein.',
      after:
        'Unter „Anmeldemethoden“ zeigt die Zeile „An“, und „Konto und Sicherheit“ zeigt einen Abschnitt „Zwei-Faktor-Authentifizierung“.',
    },
    passkey: {
      title: 'Passkeys aktivieren',
      description:
        'Sind sie aktiv, fügen Personen unter „Konto und Sicherheit“ einen Passkey hinzu (Fingerabdruck, Gesicht oder Sicherheitsschlüssel), und die Anmeldeseite bietet „Mit einem Passkey anmelden“ an. Dafür sind eine Codeänderung, eine Datenbankmigration und eine erneute Bereitstellung nötig: Geben Sie den folgenden Prompt Ihrem Entwicklungsagenten (Claude Code, Codex und Ähnliche, im Repository der Anwendung). Diese Seite speichert nichts.',
      note1:
        'Passkeys funktionieren nur über HTTPS (außer localhost); sonst lehnt der Browser sie ab.',
      note2:
        'Wird die Domain nach der Bereitstellung geändert, werden alle bereits hinzugefügten Passkeys ungültig.',
      after:
        'Unter „Anmeldemethoden“ zeigt die Zeile „An“, die Anmeldeseite bietet „Mit einem Passkey anmelden“ an, und „Konto und Sicherheit“ zeigt einen Abschnitt „Passkeys“.',
    },
  },
  prompt: {
    title: 'Prompt',
    copy: 'Prompt kopieren',
    label: 'Prompt für Ihren Entwicklungsagenten',
    followSignIn:
      'Folge der Referenz „Adding sign-in methods“ des Skills nocobase-app-plugin-authentication:',
    followPlugin:
      'Folge der Referenz „Enabling an official Better Auth plugin“ des Skills nocobase-app-plugin-authentication:',
    discoveryUnknown:
      '(die OIDC-Discovery-URL, die {{name}} veröffentlicht und die auf /.well-known/openid-configuration endet)',
    sso: {
      intro:
        'Aktiviere Single Sign-on mit {{name}} in dieser NocoBase-Anwendung (Better Auth genericOAuth, OIDC).',
      add: 'Füge in server/config/auth.ts genericOAuth aus better-auth/plugins zu den plugins hinzu und behalte die bereits vorhandenen Plugins bei, mit providerId {{id}} und discoveryUrl {{discovery}}. Lies clientId und clientSecret aus den Umgebungsvariablen {{prefix}}_CLIENT_ID und {{prefix}}_CLIENT_SECRET; schreibe sie niemals in den Code. Der Browser braucht kein Client-Plugin: Anmeldung und Verknüpfung laufen über signIn.social und linkSocial.',
    },
    application:
      'Die Anwendung heißt {{appName}} und ist unter {{origin}} erreichbar.',
    oauth: {
      intro:
        'Aktiviere die Anmeldung mit {{name}} in dieser NocoBase-Anwendung. {{name}} gehört nicht zu den integrierten Social-Anbietern von Better Auth; binde es daher über das generische OAuth-Plugin (genericOAuth, OAuth 2.0 oder OIDC) an, nicht über socialProviders, das nur die integrierten IDs akzeptiert.',
      add: 'Füge in server/config/auth.ts genericOAuth aus better-auth/plugins zu den plugins hinzu und behalte die bereits vorhandenen Plugins bei, mit providerId {{id}}. Veröffentlicht {{name}} OIDC-Discovery, setze deren discoveryUrl und kein accountSubject: Better Auth übernimmt die Konto-ID aus dem sub-Claim. Andernfalls setze authorizationUrl, tokenUrl und userInfoUrl gemäß der Dokumentation von {{name}}: Better Auth liest dann die Konto-ID aus dem Feld id der Benutzerinfo, und nur wenn {{name}} seine stabile Konto-ID anders nennt, etwa user_id, füge accountSubject hinzu, das dieses Feld liest, zum Beispiel ({ profile }) => String(profile.user_id). Verwende mapProfileToUser nur für Profildaten wie E-Mail, Name und Bild. Lies clientId und clientSecret aus den Umgebungsvariablen {{prefix}}_CLIENT_ID und {{prefix}}_CLIENT_SECRET; schreibe sie niemals in den Code. Der Browser braucht kein Client-Plugin: Anmeldung und Verknüpfung laufen über signIn.social und linkSocial.',
    },
    social: {
      intro:
        'Aktiviere die Anmeldung mit {{name}} in dieser NocoBase-Anwendung (Better Auth socialProviders.{{id}}).',
      add: 'Füge in server/config/auth.ts {{id}} zu socialProviders hinzu. Lies clientId und clientSecret aus den Umgebungsvariablen {{prefix}}_CLIENT_ID und {{prefix}}_CLIENT_SECRET; schreibe sie niemals in den Code.',
    },
    firstSignIn: {
      create:
        'Erste Anmeldung: ein Konto automatisch erstellen, mit denselben Rollen wie bei der Selbstregistrierung (disableSignUp: false).',
      existing:
        'Erste Anmeldung: nur bestehende Konten (disableSignUp: true). Personen werden zuerst unter „Benutzer“ eingeladen und verknüpfen {{name}} unter „Konto und Sicherheit“, bevor sie sich damit anmelden.',
    },
    matching:
      'Ordne Konten über die Identität des Anbieters (issuer + subject) zu und führe sie niemals per E-Mail mit einem bestehenden Benutzer zusammen: setze account.accountLinking.disableImplicitLinking: true.',
    callback:
      'Die Callback-URL ist {{callback}}. Stelle sicher, dass app.publicOrigin {{origin}} ist.',
    checkProvider:
      'Prüfe, dass die Anmeldeseite „Mit {{name}} anmelden“ zeigt (nenne den Anbieter auch in authentication({ signInButtons })) und dass „Konto und Sicherheit“ {{name}} verknüpfen und trennen kann.',
    testsProvider:
      'Füge einen Test für den Anmeldeablauf hinzu und führe lint, typecheck, test und build aus. Eine Datenbankmigration ist nicht nötig.',
    configIntro: 'Konfiguration als Ausgangspunkt:',
    config: {
      noImplicitLinking:
        'Nie eine Anmeldung per E-Mail mit einem bestehenden Benutzer verknüpfen',
      chooseOne: 'Verwende eine der beiden Varianten.',
      discovery:
        'A. Der Anbieter veröffentlicht OIDC-Discovery: Better Auth übernimmt die Konto-ID aus dem sub-Claim; accountSubject nicht setzen.',
      plainOauth:
        'B. Reines OAuth 2.0: Better Auth liest die Konto-ID aus dem Feld id der Benutzerinformationen.',
      accountSubject:
        'Nur wenn der Anbieter seine stabile Konto-ID anders benennt, etwa user_id:',
      profileOnly: 'Nur Profildaten: Die Konto-ID stammt nie von hier.',
      noClientPlugin:
        'Der Browser braucht kein Client-Plugin: Anmeldung und Verknüpfung laufen über signIn.social und linkSocial.',
    },
    doneProvider:
      'Sag mir danach, welche Dateien du geändert hast und welche Umgebungsvariablen die Bereitstellung setzen muss.',
    twoFactor: {
      intro:
        'Aktiviere die Zwei-Faktor-Authentifizierung in dieser NocoBase-Anwendung (das offizielle Better-Auth-Plugin twoFactor).',
      add: 'Füge in server/config/auth.ts twoFactor({ issuer: {{appName}} }) aus better-auth/plugins zu den plugins hinzu und in client/config/auth.ts twoFactorClient() aus better-auth/client/plugins, und behalte die bereits vorhandenen Plugins bei.',
      migration:
        'Füge in database/main/migrations/ eine Migration hinzu, die dem twoFactor-Schema der installierten better-auth-Version folgt (der Skill enthält das für 1.7.21): lege die Tabelle twoFactor an und füge twoFactorEnabled zu user hinzu, mit einem down. Führe weder das eigene migrate von better-auth noch die Schemagenerierung aus.',
      account:
        'Füge „Konto und Sicherheit“ einen Abschnitt „Zwei-Faktor-Authentifizierung“ hinzu (erweitere die Seite oder ersetze sie mit authentication({ accountSecurityComponentLoader })): Personen aktivieren sie mit ihrem Passwort, scannen den Code mit einer Authenticator-App, bestätigen ihn, bewahren ihre Backup-Codes auf und können sie wieder ausschalten. Sie bleibt für alle optional.',
      signIn:
        'Wenn die Anmeldung auf der Anmeldeseite twoFactorRedirect zurückgibt, frage den Code ab und schließe mit twoFactor.verifyTotp ab, oder mit twoFactor.verifyBackupCode für einen Backup-Code.',
      tests:
        'Bestätige, dass „Konto und Sicherheit“ den Abschnitt „Zwei-Faktor-Authentifizierung“ zeigt. Füge einen Migrationstest und einen Test für den Anmeldeablauf hinzu und führe lint, typecheck, test und build aus.',
    },
    passkey: {
      intro:
        'Aktiviere Passkeys in dieser NocoBase-Anwendung (das offizielle Better-Auth-Plugin passkey, aus dem Paket @better-auth/passkey).',
      add: "Installiere @better-auth/passkey in derselben Version wie better-auth. Füge in server/config/auth.ts passkey aus @better-auth/passkey mit rpName {{appName}} zu den plugins hinzu und lies rpID (den Hostnamen) und origin aus app.publicOrigin, statt sie fest einzutragen; die öffentliche Adresse ist {{origin}}, setze also app.publicOrigin darauf. Übergib schema: { passkey: { fields: { credentialID: 'credentialId' } } }, weil Spaltennamen in snake_case credentialID nicht zurückbilden können. Füge in client/config/auth.ts passkeyClient aus @better-auth/passkey/client hinzu und behalte die bereits vorhandenen Plugins bei.",
      migration:
        'Füge in database/main/migrations/ eine Migration hinzu, die dem passkey-Schema der installierten Version folgt (der Skill enthält das für 1.7.21) und credentialID als credentialId speichert: lege die Tabelle passkey an, mit einem down. Führe weder das eigene migrate von better-auth noch die Schemagenerierung aus.',
      account:
        'Füge „Konto und Sicherheit“ einen Abschnitt „Passkeys“ hinzu (erweitere die Seite oder ersetze sie mit authentication({ accountSecurityComponentLoader })), in dem Personen ihre Passkeys hinzufügen, umbenennen und löschen.',
      signIn:
        'Füge der Anmeldeseite „Mit einem Passkey anmelden“ hinzu (signIn.passkey).',
      tests:
        'Bestätige, dass „Konto und Sicherheit“ den Abschnitt „Passkeys“ zeigt und die Anmeldeseite die Passkey-Schaltfläche. Füge einen Migrationstest hinzu und führe lint, typecheck, test und build aus.',
    },
    doneMethod:
      'Sag mir danach, welche Dateien du geändert hast und worauf bei der Bereitstellung zu achten ist.',
  },
  sso: {
    breadcrumb: 'Single Sign-on oder Social-Anmeldung aktivieren',
    title: 'Single Sign-on (OIDC) aktivieren',
    socialTitle: 'Social-Anmeldung aktivieren',
    description:
      'Erstellen Sie beim Identitätsanbieter eine Anwendung und geben Sie dann den folgenden Prompt Ihrem Entwicklungsagenten (Claude Code, Codex und Ähnliche, im Repository der Anwendung). Das Client-Secret bleibt in den Umgebungsvariablen der Bereitstellung und wird hier nie eingegeben. Diese Seite speichert nichts.',
    provider: 'Identitätsanbieter',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'Andere',
    id: 'Kennung',
    idLocked:
      'Die eigene ID von Better Auth für {{name}}, die socialProviders verlangt. Wählen Sie für einen anderen Anbieter „Andere“.',
    idHint:
      'Teil der Callback-URL. Ändern Sie sie nach der Bereitstellung nicht, sonst funktionieren verknüpfte Konten nicht mehr.',
    createApp: '1. Anwendung bei {{name}} erstellen',
    copy: 'Kopieren',
    copied: 'Kopiert',
    callbackHint:
      'Tragen Sie diese Callback-URL als Weiterleitungs-URL in der Entwicklerkonsole von {{name}} ein und notieren Sie Client-ID und Client-Secret.',
    publicOriginMissing:
      'app.publicOrigin ist nicht gesetzt, daher verwendet die Callback-URL die Adresse, die Sie gerade aufrufen. Prüfen Sie, ob es die öffentliche Adresse ist.',
    firstSignIn: '2. Erste Anmeldung',
    create: 'Konto automatisch erstellen',
    createHint:
      'Die erste Anmeldung mit {{name}} erstellt einen neuen Benutzer mit denselben Rollen wie bei der Selbstregistrierung.',
    existing: 'Nur bestehende Konten',
    existingHint:
      'Laden Sie Personen zuerst unter „Benutzer“ ein; sie verknüpfen {{name}} unter „Konto und Sicherheit“, bevor sie sich damit anmelden.',
    handOver: '3. An einen Agenten übergeben',
    promptHint:
      'Wird mit den obigen Auswahlen aktualisiert; bearbeiten Sie ihn bei Bedarf vor dem Kopieren.',
    deploy: '4. Bereitstellen',
    deployDescription:
      'Setzen Sie {{prefix}}_CLIENT_ID und {{prefix}}_CLIENT_SECRET in der Bereitstellung und stellen Sie erneut bereit. Unter „Anmeldemethoden“ zeigt die Zeile „An“, und die Anmeldeseite zeigt „Mit {{name}} anmelden“.',
    back: 'Zurück',
  },
  account: {
    title: 'Konto und Sicherheit',
    navigationDescription: 'Ihre Anmeldedaten, Ihr Passwort und Ihre Geräte.',
    description:
      'Ihre Anmeldedaten, Ihr Passwort und die Geräte, auf denen Sie angemeldet sind. Änderungen hier betreffen nur Sie.',
    cancel: 'Abbrechen',
    save: 'Speichern',
    failed: 'Etwas ist schief gelaufen. Bitte versuchen Sie es erneut.',
    loadFailed: 'Ihre Anmeldekonten konnten nicht geladen werden.',
    signIn: {
      title: 'Anmeldedaten',
      username: 'Benutzername',
      email: 'E-Mail',
      contactAdmin:
        'Bitten Sie einen Administrator, Ihren Benutzernamen oder Ihre E-Mail-Adresse zu ändern.',
    },
    password: {
      title: 'Passwort',
      changedAt: 'Zuletzt geändert {{date}}',
      change: 'Passwort ändern',
      none: 'Sie melden sich ohne Passwort über ein verknüpftes Konto an.',
      mismatch: 'Die neuen Passwörter stimmen nicht überein.',
      changed: 'Passwort geändert',
      current: 'Aktuelles Passwort',
      new: 'Neues Passwort',
      confirm: 'Neues Passwort bestätigen',
      revokeOthers: 'Auf anderen Geräten abmelden',
      revokeOthersCount_one: 'Auf anderen Geräten abmelden ({{count}})',
      revokeOthersCount_other: 'Auf anderen Geräten abmelden ({{count}})',
    },
    devices: {
      title: 'Angemeldete Geräte',
      count_one: '{{count}} Gerät',
      count_other: '{{count}} Geräte',
      signOutOthers: 'Auf allen anderen Geräten abmelden',
      signedOutOthers: 'Auf allen anderen Geräten abgemeldet',
      signOutOthersTitle: 'Auf allen anderen Geräten abmelden?',
      signOutOthersDescription_one:
        'Das {{count}} andere Gerät muss sich erneut anmelden. Dieses Gerät bleibt angemeldet.',
      signOutOthersDescription_other:
        'Die {{count}} anderen Geräte müssen sich erneut anmelden. Dieses Gerät bleibt angemeldet.',
      loadFailed: 'Ihre Geräte konnten nicht geladen werden.',
      commandLine: '{{client}} · Befehlszeile',
      unknown: 'Unbekanntes Gerät',
      noAddress: 'Adresse unbekannt',
      current: 'Dieses Gerät',
      lastUsed: 'Zuletzt verwendet {{date}}',
      signOut: 'Abmelden',
      signedOut: 'Gerät abgemeldet',
      note: 'Über /device freigegebene Befehlszeilenwerkzeuge erscheinen hier ebenfalls; sie abzumelden widerruft ihre Anmeldung. API-Schlüssel werden hier nicht aufgeführt.',
    },
    linked: {
      title: 'Verknüpfte Konten',
      description:
        'Single-Sign-on- und Social-Konten, mit denen Sie sich anmelden können',
      linkedAs: 'Verknüpft · {{id}}',
      notLinked: 'Nicht verknüpft',
      link: 'Verknüpfen',
      unlink: 'Trennen',
      unlinked: 'Konto getrennt',
      unlinkTitle: '{{name}} trennen?',
      unlinkDescription:
        'Sie können sich nicht mehr mit {{name}} anmelden, bis Sie es erneut verknüpfen.',
      loadFailed: 'Ihre verknüpften Konten konnten nicht geladen werden.',
      lastMethod: 'Sie können Ihre einzige Anmeldemöglichkeit nicht trennen.',
    },
  },
};

export default deDE;
