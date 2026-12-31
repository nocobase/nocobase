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
    verificationEmailSent:
      'Bestätigen Sie vor der Anmeldung Ihre E-Mail-Adresse. Eine Bestätigungs-E-Mail wurde gesendet; prüfen Sie Ihren Posteingang.',
    verificationEmailResent:
      'Die Bestätigungs-E-Mail wurde erneut gesendet. Prüfen Sie Ihren Posteingang.',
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
  accountMail: {
    category: 'Konten',
    reset: 'Passwort zurücksetzen',
    verify: 'E-Mail bestätigen',
    request: 'Ein Benutzer fordert ein neues Passwort an.',
    signup:
      'Ein Benutzer registriert sich oder fordert einen Bestätigungslink an.',
    recipient: 'E-Mail-Adresse des Kontos',
    rule: 'Direktversand bei aktiviertem integriertem Versanddienst.',
    language: 'Sprache der Anfrage, ersatzweise Englisch.',
    app: 'Anwendungsname',
    url: 'Einmaliger Link',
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
      verificationLink:
        'Dieser Bestätigungslink ist ungültig oder abgelaufen. Melden Sie sich mit Ihrem Passwort an, um einen neuen zu erhalten.',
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
    identityChange: {
      title: 'Erkennung der Konten ändern?',
      description:
        'Mit {{name}} verknüpfte Konten: {{total}}. Nach dieser Änderung erkennt der Anbieter diese Personen möglicherweise anders, und sie können sich eventuell nicht mehr anmelden.',
      usedBySync:
        'Diese Anmeldemethode wird verwendet von: „{{names}}“. Nach dieser Änderung können Synchronisierungsquellen, die bereits Daten geschrieben haben, nicht mehr synchronisieren, bis Sie den Wert wiederherstellen oder eine Quelle mit einer neuen Anmeldemethode hinzufügen.',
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
        'Fragt nach dem Passwort nach einem Einmalcode. Niemand muss sie nutzen: Jede Person richtet sie selbst unter „{{link}}“ ein.',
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
  placeholders: {
    passkey: {
      title: 'Passkey',
      prompt:
        'Führen Sie pnpm nocobase plugin register auth-passkey aus, um das Passkey-Plugin zu aktivieren.',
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
