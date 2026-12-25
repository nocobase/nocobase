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
      'Ein Dienstkonto kann sich nicht anmelden; es funktioniert nur über API-Schlüssel.',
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
    SESSION_EXPIRED:
      'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an und versuchen Sie es noch einmal.',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      'Dieses externe Konto ist bereits mit einem anderen Benutzer verknüpft.',
    LINKED_ACCOUNT_ALREADY_EXISTS: 'Sie haben dieses Konto bereits verknüpft.',
    CREDENTIAL_ACCOUNT_NOT_FOUND: 'Ihr Konto hat kein Passwort.',
    INVALID_CODE:
      'Falscher Code. Prüfen Sie, ob die Uhrzeit auf Ihrem Telefon stimmt, und geben Sie den aktuellen Code ein.',
    INVALID_BACKUP_CODE:
      'Dieser Backup-Code ist falsch oder wurde bereits verwendet.',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      'Zu viele falsche Codes. Melden Sie sich erneut mit Ihrem Passwort an.',
    ACCOUNT_TEMPORARILY_LOCKED:
      'Zu viele falsche Codes. Das Konto ist vorübergehend gesperrt. Versuchen Sie es in 15 Minuten erneut.',
    INVALID_TWO_FACTOR_COOKIE:
      'Es ist zu viel Zeit vergangen. Melden Sie sich erneut mit Ihrem Passwort an.',
    TWO_FACTOR_NOT_ENABLED:
      'Für dieses Konto ist keine Zwei-Faktor-Authentifizierung eingerichtet.',
    TOTP_ALREADY_ENABLED:
      'Die Zwei-Faktor-Authentifizierung ist bereits eingerichtet. Laden Sie die Seite neu.',
  },
  settings: {
    title: 'Authentifizierung',
    navigationDescription:
      'Wie sich Personen anmelden, registrieren, Passwörter wiederherstellen und angemeldet bleiben.',
    description:
      'Wie sich Personen anmelden, registrieren, Passwörter wiederherstellen und angemeldet bleiben.',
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
      authenticators: 'Anmeldemethoden',
      session: 'Sitzungen und Sicherheit',
    },
    status: {
      enabled: 'An',
      incomplete: 'Unvollständig',
      disabled: 'Aus',
      error: 'Nicht in Verwendung',
      notConfigured: 'Nicht konfiguriert',
    },
    methods: {
      missingSettings: '{{provider}}: {{settings}} fehlt',
      migration: 'Datenbankmigration',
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
    registration: {
      title: 'Selbstregistrierung',
      selfSignUp: 'Personen können sich selbst registrieren',
      allowed: 'Erlaubt',
      notAllowed: 'Nicht erlaubt',
      autoSignIn: 'Direkt nach der Registrierung angemeldet',
      requireEmailVerification: 'E-Mail-Bestätigung',
      required: 'Erforderlich',
      notRequired: 'Nicht erforderlich',
      invite: 'Einladungen',
      inviteAction: 'Unter „Benutzer“ einladen',
      inviteLabel: 'Einladungslinks',
      inviteValue: 'Versand über Benutzer',
      inviteEmail: 'Einladungs-E-Mails',
    },
    password: {
      username: 'Benutzername',
      usernameValue:
        '{{min}}–{{max}} Buchstaben, Ziffern, Unterstriche oder Punkte, Groß- und Kleinschreibung egal',
      minLength: 'Mindestlänge',
      maxLength: 'Höchstlänge',
      characters: 'Zeichen',
    },
    reset: {
      enabled: 'Per E-Mail wiederherstellen',
      senderMailer: 'Verwendet den Mailer {{name}}',
      senderInline: 'Verwendet auth.email ({{provider}})',
      sender_legacyChannel: 'Verwendet einen alten Benachrichtigungskanal',
      sender_custom: 'Der eigene Callback der Anwendung',
      sender_none: 'Es ist kein E-Mail-Versand konfiguriert',
      publicOrigin: 'Öffentliche Adresse der Anwendung',
      publicOriginMissing:
        'Nicht gesetzt, daher können keine Zurücksetzen-Links erstellt werden',
      customLabel: 'Zurücksetzungs-E-Mails',
      mailer: 'Versanddienst',
      mailerDefault: 'Standard-Versanddienst ({{name}})',
      mailerDefaultNone: 'Standard-Versanddienst',
      addMailChannel: 'E-Mail-Kanal unter Benachrichtigungen hinzufügen',
    },
    session: {
      title: 'Sitzungen',
      expiresIn: 'Angemeldet bleiben für',
      updateAge: 'Aktualisierungsintervall',
      updateAgeValue: 'Höchstens einmal alle {{duration}}',
      storage: 'Gespeichert in',
      storage_database: 'Datenbank',
      storage_cache: 'Nur Cache',
      cookieCache: 'Cookie-Cache',
      cookie: 'Cookie',
      httpsOnly: 'Nur HTTPS',
      httpAndHttps: 'HTTP und HTTPS',
    },
    security: {
      title: 'Schlüssel und Cookies',
      signingKeys: 'Signaturschlüssel',
      keys_authSecret: 'Ein einzelnes auth.secret, ohne Versionen',
      keys_authSecrets_one:
        'Gesetzt in auth.secrets, aktuell v{{version}}, {{count}} ältere Version behalten',
      keys_authSecrets_other:
        'Gesetzt in auth.secrets, aktuell v{{version}}, {{count}} ältere Versionen behalten',
      keys_secretsKeys_one:
        'Abgeleitet von secrets.keys, aktuell v{{version}}, {{count}} ältere Version behalten',
      keys_secretsKeys_other:
        'Abgeleitet von secrets.keys, aktuell v{{version}}, {{count}} ältere Versionen behalten',
      oauthTokens: 'Tokens von Drittanbietern',
      encrypted: 'Verschlüsselt gespeichert',
      notEncrypted: 'Unverschlüsselt gespeichert',
      rateLimit: 'Begrenzung der Anmeldeanfragen',
      rateLimitEnabled: 'Anfragen begrenzen',
      rateLimitWindow: 'Zeitfenster',
      rateLimitMax: 'Anfragen pro Zeitfenster',
      requests: 'Anfragen',
    },
    blocked: {
      title: 'Konten, die sich nicht anmelden können',
      disabled: 'Deaktivierte Benutzer',
      service: 'Dienstkonten',
      none: 'Keine',
      count_one: '{{count}} Konto',
      count_other: '{{count}} Konten',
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
      readOnlyFrom: 'Hier nicht änderbar, festgelegt durch',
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
          'Noch kein Versanddienst kann Bestätigungs-E-Mails senden. Fügen Sie zuerst einen E-Mail-Kanal hinzu.',
        noResetSender:
          'Noch kein Versanddienst kann Zurücksetzungs-E-Mails senden. Fügen Sie zuerst einen E-Mail-Kanal hinzu.',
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
        partial: 'Nur ein Teil der Änderungen wurde gespeichert.',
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
    passkey: {
      title: 'Passkeys aktivieren',
      description:
        'Sind sie aktiv, fügen Personen unter „Konto und Sicherheit“ einen Passkey hinzu (Fingerabdruck, Gesicht oder Sicherheitsschlüssel), und die Anmeldeseite bietet „Mit einem Passkey anmelden“ an. Dafür sind eine Codeänderung, eine Datenbankmigration und eine erneute Bereitstellung nötig: Geben Sie den folgenden Prompt Ihrem Entwicklungsagenten (Claude Code, Codex und Ähnliche, im Repository der Anwendung). Diese Seite speichert nichts.',
      note1:
        'Passkeys funktionieren nur über HTTPS (außer localhost); sonst lehnt der Browser sie ab.',
      note2:
        'Wird die Domain nach der Bereitstellung geändert, werden alle bereits hinzugefügten Passkeys ungültig.',
      after:
        'Die Anmeldeseite bietet „Mit einem Passkey anmelden“ an, und „Konto und Sicherheit“ zeigt einen Abschnitt „Passkeys“.',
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
        'Aktiviere Single Sign-on mit {{name}} in dieser NocoBase-Anwendung (auth.authenticators, type: oidc).',
      add: 'Füge in server/config/auth.ts unter authenticators {{id}} mit type: oidc und discoveryUrl {{discovery}} hinzu und behalte die vorhandenen Einträge bei.',
    },
    application:
      'Die Anwendung heißt {{appName}} und ist unter {{origin}} erreichbar.',
    oauth: {
      intro:
        'Aktiviere die Anmeldung mit {{name}} in dieser NocoBase-Anwendung. type: social unterstützt {{name}} nicht; binde es daher unter auth.authenticators mit type: oidc an, das auch die Endpunkte eines OAuth-2.0-Anbieters annimmt.',
      add: 'Füge in server/config/auth.ts unter authenticators {{id}} mit type: oidc hinzu und behalte die vorhandenen Einträge bei. Veröffentlicht {{name}} OIDC-Discovery, setze deren discoveryUrl. Andernfalls setze authorizationUrl, tokenUrl und userInfoUrl gemäß der Dokumentation von {{name}}; die Benutzerinfo muss dann die Konto-ID als sub oder id sowie eine E-Mail-Adresse liefern. Arbeitet {{name}} anders, registriere dafür einen eigenen Authentifikatortyp, wie es „Provide a type from the application“ in der authenticators-Referenz des Skills beschreibt.',
    },
    social: {
      intro:
        'Aktiviere die Anmeldung mit {{name}} in dieser NocoBase-Anwendung (auth.authenticators, type: social).',
      add: 'Füge in server/config/auth.ts unter authenticators {{id}} mit type: social und provider: {{id}} hinzu und behalte die vorhandenen Einträge bei.',
    },
    custom: {
      intro:
        'Aktiviere Single Sign-on mit {{name}} in dieser NocoBase-Anwendung. Die Anmeldung von {{name}} folgt nicht dem OIDC-Standard, daher lässt sie sich nicht mit type: oidc anbinden: Registriere dafür einen eigenen Authentifikatortyp und konfiguriere ihn unter auth.authenticators.',
      add: 'Registriere, wie es „Provide a type from the application“ in der authenticators-Referenz des Skills beschreibt, den Typ {{type}} über authenticatorTypesToken in server/providers/{{id}}-sign-in.ts und füge diesen Provider in server/providers/index.ts hinzu. Füge dann in server/config/auth.ts unter authenticators {{id}} mit diesem Typ hinzu und behalte die vorhandenen Einträge bei.',
      feishu:
        'Die Client-ID ist die App ID der Feishu-App, das Client-Secret das App Secret; Konten werden über union_id erkannt. Um E-Mail-Adressen zu erhalten, aktiviere in der Feishu-App die Berechtigung contact:user.email:readonly und fordere sie in scopes an.',
      dingtalk:
        'Client-ID und Client-Secret sind die der DingTalk-App, die die Berechtigung Contact.User.Read braucht; Konten werden über unionId erkannt. Um nur die eigene Organisation zuzulassen, fordere die Scopes openid und corpid an und lehne Tokens mit einer anderen corpId ab.',
      wecom:
        'Die Client-ID ist die CorpID des Unternehmens, das Client-Secret das Secret der App und agentId ihre AgentId; Konten werden über userid erkannt. Trage in der WeCom-Verwaltungskonsole die Domain von {{origin}} als Callback-Domain der App für die Web-Anmeldung ein und füge die ausgehende IP-Adresse des Servers den vertrauenswürdigen IPs hinzu.',
    },
    credentials:
      'Ordne clientId und clientSecret in env den Umgebungsvariablen {{prefix}}_CLIENT_ID und {{prefix}}_CLIENT_SECRET zu; schreibe sie niemals in den Code.',
    firstSignIn: {
      create:
        'Erste Anmeldung: ein Konto automatisch erstellen, mit denselben Rollen wie bei der Selbstregistrierung (signUp: create).',
      existing:
        'Erste Anmeldung: nur bestehende Konten (signUp: existing). Personen werden zuerst unter „Benutzer“ eingeladen und verknüpfen {{name}} unter „Konto und Sicherheit“, bevor sie sich damit anmelden.',
    },
    matching:
      'authenticators ordnen Konten über die Identität des Anbieters zu und führen sie niemals per E-Mail mit einem bestehenden Benutzer zusammen; lass account.accountLinking daher unverändert.',
    callback:
      'Die Callback-URL ist {{callback}}. Stelle sicher, dass app.publicOrigin {{origin}} ist.',
    checkProvider:
      'Prüfe, dass die Anmeldeseite „Mit {{name}} anmelden“ zeigt und dass „Konto und Sicherheit“ {{name}} verknüpfen und trennen kann. Beide Seiten listen authenticators selbst auf, client/plugins.ts bleibt also unverändert; nur eine Anmeldeseite, die useAuthenticatorSignInButtons() noch nicht aufruft, muss es ergänzen.',
    testsProvider:
      'Füge einen Test für den Anmeldeablauf hinzu und führe lint, typecheck, test und build aus. Eine Datenbankmigration ist nicht nötig.',
    configIntro: 'Konfiguration als Ausgangspunkt:',
    config: {
      merge:
        'in das vorhandene defineAuthConfig() einfügen und vorhandene Einträge beibehalten',
      discovery: 'A. Der Anbieter veröffentlicht OIDC-Discovery.',
      endpoints:
        'B. Reines OAuth 2.0: Verwende stattdessen diesen Eintrag. Die Benutzerinfo muss sub oder id sowie email liefern.',
      placeholderEmail:
        'Better Auth verlangt eine E-Mail-Adresse; an Adressen mit der Endung .invalid wird nie etwas gesendet.',
      authCode:
        'DingTalk gibt den Code als authCode zurück; Better Auth liest code.',
      corpToken:
        'Gib niemals das Zugriffstoken des Unternehmens zurück: Better Auth würde es als das dieser Person speichern.',
    },
    doneProvider:
      'Sag mir danach, welche Dateien du geändert hast und welche Umgebungsvariablen die Bereitstellung setzen muss.',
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
      'Die ID von {{name}}, die Teil der Callback-URL ist. Wählen Sie für einen anderen Anbieter „Andere“.',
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
  authenticatorUi: {
    listFailed: 'Die Anmeldemethoden konnten nicht geladen werden.',
    loadFailed: 'Dieser Teil der Seite konnte nicht geladen werden.',
    copy: '{{name}} kopieren',
    copied: 'Kopiert',
    copyFailed:
      'Kopieren nicht möglich. Markieren Sie den Text und kopieren Sie ihn selbst.',
    columns: {
      name: 'Name',
      type: 'Typ',
      config: 'Konfiguriert in {{path}}',
    },
    signIn: {
      failed: 'Anmeldung nicht möglich. Bitte versuchen Sie es erneut.',
      notLinked:
        'Dieses Konto ist noch mit keinem Benutzer verknüpft. Melden Sie sich anders an und verknüpfen Sie es unter „Konto und Sicherheit“.',
      signUpDisabled:
        'Zu diesem Konto gehört kein Benutzer. Bitten Sie einen Administrator um Zugang.',
      cancelled: 'Die Anmeldung wurde abgebrochen.',
    },
    form: {
      addTitle: 'Anmeldemethode hinzufügen',
      addDescription:
        'Sie wird nach dem Speichern sofort verwendet, ohne Neustart.',
      nameHint:
        'Kleinbuchstaben, Ziffern und Bindestriche, beginnend mit einem Buchstaben. Später nicht mehr änderbar.',
      callbackUrl: 'Callback-URL',
      callbackHint: 'Registrieren Sie diese Adresse beim Identitätsanbieter.',
      locked:
        'Wird durch die Bereitstellung festgelegt und kann hier nicht geändert werden.',
      onePerLine: 'Ein Eintrag pro Zeile.',
      choose: 'Auswählen',
      keepSecret: 'Gespeichert. Leer lassen, um den Wert zu behalten.',
      test: 'Verbindung testen',
      testPassed: 'Die Verbindung funktioniert.',
      testFailed:
        'Die Verbindung konnte nicht getestet werden. Bitte versuchen Sie es erneut.',
      saved: '{{name}} wurde gespeichert',
      saveFailed:
        'Die Anmeldemethode konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.',
      errors: {
        required: 'Füllen Sie dieses Feld aus.',
        name: 'Höchstens 32 Kleinbuchstaben, Ziffern und Bindestriche, beginnend mit einem Buchstaben.',
        nameTaken: 'Dieser Name ist bereits vergeben.',
      },
      added: '{{name}} wurde hinzugefügt',
      create: 'Hinzufügen und einschalten',
      advanced: 'Erweiterte Einstellungen',
    },
    restore: {
      title: '{{name}} wiederherstellen?',
      description:
        'Die hier gespeicherten Einstellungen werden entfernt, und die der Bereitstellung gelten wieder.',
      action: 'Bereitgestellte Einstellungen wiederherstellen',
      done: '{{name}} wurde wiederhergestellt',
    },
    identityChange: {
      title: 'Erkennung der Konten ändern?',
      description:
        'Mit {{name}} verknüpfte Konten: {{total}}. Nach dieser Änderung erkennt der Anbieter diese Personen möglicherweise anders, und sie können sich eventuell nicht mehr anmelden.',
      action: 'Trotzdem ändern',
    },
    actionsFor: 'Aktionen für {{name}}',
    use: '{{name}} verwenden',
    turnOn: 'Einschalten',
    turnOff: 'Ausschalten',
    turnedOn: '{{name}} ist eingeschaltet',
    turnedOff: '{{name}} ist ausgeschaltet',
    toggleFailed:
      '{{name}} konnte nicht geändert werden. Versuchen Sie es erneut.',
    linkedAccounts: 'Verknüpfte Konten',
    usedByLabel: 'Verwendet von',
    usedBy: 'Verwendet von {{names}}',
    inCode:
      'Der Code der Anwendung konfiguriert dies in {{path}}. Hier wird es nur angezeigt.',
    notOnPage: 'Eingeschaltet, aber Ihre Anmeldeseite zeigt es nicht an.',
    openSettings: 'Einstellungen öffnen',
    password: {
      title: 'E-Mail und Passwort',
      rules: 'Anmeldung und Passwort',
      registration: 'Registrierung und Einladungen',
      recovery: 'Passwortwiederherstellung',
      off: 'Niemand kann sich mit einem Passwort anmelden, registrieren oder ein Passwort wiederherstellen. Passwörter, Benutzernamen und diese Einstellungen bleiben erhalten.',
      username: 'Anmeldung mit Benutzername',
      usernameHint:
        'Ausgeschaltet ist die Anmeldung nur mit E-Mail-Adresse und Passwort möglich.',
    },
    commandLine: {
      bearer: 'Zugriff mit Bearer-Token',
      bearerHint:
        'Befehlszeilenwerkzeuge rufen die API nach der Anmeldung mit diesem Token auf.',
    },
    apiKeys: {
      description:
        'Schlüssel werden auf der Seite „API-Schlüssel“ erstellt und widerrufen. Beim Ausschalten bleiben vorhandene Schlüssel erhalten, werden aber nicht akzeptiert.',
      manage: 'API-Schlüssel verwalten',
    },
    twoFactor: {
      description:
        'Fragt nach dem Passwort nach einem Einmalcode. Niemand muss sie nutzen: Jede Person richtet sie selbst unter „Konto und Sicherheit“ ein.',
    },
    activation: {
      title: '{{name}} aktivieren',
      hint: 'Geben Sie diese Zeile Ihrem Entwicklungs-Agenten. Nach dem erneuten Bereitstellen lässt sich dieser Typ hier hinzufügen.',
    },
    remove: {
      title: '{{name}} löschen?',
      description:
        'Die Anmeldung damit ist sofort nicht mehr möglich, und die Einstellungen werden gelöscht.',
      linked:
        'Die Anmeldung damit ist sofort nicht mehr möglich, und die Einstellungen werden gelöscht. Verknüpfte Konten: {{total}}.',
      action: 'Löschen',
      done: '{{name}} wurde gelöscht',
      failed: '{{name}} konnte nicht gelöscht werden. Versuchen Sie es erneut.',
    },
  },
  twoFactorSignIn: {
    title: 'Zwei-Faktor-Authentifizierung',
    description:
      'Geben Sie den sechsstelligen Code aus Ihrer Authentifizierungs-App ein.',
    code: 'Bestätigungscode',
    backupDescription:
      'Geben Sie einen Ihrer gespeicherten Backup-Codes ein. Jeder gilt nur einmal.',
    backupCode: 'Gespeicherter Backup-Code',
    trust: 'Diesem Gerät für {{duration}} vertrauen',
    submit: 'Bestätigen',
    useBackup: 'Backup-Code verwenden',
    useApp: 'Authentifizierungs-App verwenden',
    back: 'Zurück zur Anmeldung',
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
    profile: {
      title: 'Profil',
      name: 'Anzeigename',
      change: 'Anzeigenamen ändern',
      changed: 'Anzeigename geändert',
    },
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
    twoFactor: {
      title: 'Zwei-Faktor-Authentifizierung',
      descriptionOn:
        'Bei der Anmeldung geben Sie nach dem Passwort einen Code aus Ihrer Authentifizierungs-App ein.',
      descriptionOff:
        'Bei der Anmeldung geben Sie nach dem Passwort einen Code aus einer Authentifizierungs-App ein. Ihr Passwort allein genügt dann nicht mehr.',
      noPassword:
        'Ihr Konto hat kein Passwort, daher ist kein zweiter Schritt nötig.',
      setUp: 'Einrichten',
      newCodes: 'Neue Backup-Codes',
      turnOff: 'Ausschalten',
      setUpTitle: 'Zwei-Faktor-Authentifizierung einrichten',
      setUpDescription:
        'Sie benötigen eine Authentifizierungs-App auf Ihrem Telefon, zum Beispiel Google Authenticator, Microsoft Authenticator oder 1Password. Geben Sie Ihr Passwort ein, um zu beginnen.',
      continue: 'Weiter',
      scan: 'Scannen Sie den QR-Code mit Ihrer Authentifizierungs-App und geben Sie den angezeigten Code ein.',
      qrCode: 'QR-Code für Ihre Authentifizierungs-App',
      keyHint:
        'Scannen nicht möglich? Geben Sie stattdessen diesen Schlüssel in der App ein:',
      key: 'Einrichtungsschlüssel',
      code: 'Sechsstelliger Code',
      verify: 'Prüfen und einschalten',
      codesTitle: 'Backup-Codes speichern',
      codesDescription:
        'Ohne Ihr Telefon können Sie sich mit jedem Code einmal anmelden. Die Codes werden nur jetzt angezeigt. Bewahren Sie sie sicher auf.',
      copyCodes: 'Codes kopieren',
      done: 'Ich habe sie gespeichert',
      newCodesTitle: 'Neue Backup-Codes erstellen?',
      newCodesDescription:
        'Ihre bisherigen Backup-Codes werden ungültig. Geben Sie Ihr Passwort ein, um fortzufahren.',
      createCodes: 'Neue Codes erstellen',
      turnOffTitle: 'Zwei-Faktor-Authentifizierung ausschalten?',
      turnOffDescription:
        'Für die Anmeldung genügt dann Ihr Passwort, und Ihre Backup-Codes werden ungültig. Geben Sie Ihr Passwort ein, um fortzufahren.',
      turnedOn: 'Zwei-Faktor-Authentifizierung ist eingeschaltet',
      turnedOff: 'Zwei-Faktor-Authentifizierung ist ausgeschaltet',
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
