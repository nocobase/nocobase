import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  providers: {
    email: 'E-Mail',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Feishu-Gruppenbot',
    dingtalkWebhook: 'DingTalk-Gruppenbot',
    wecomWebhook: 'WeCom-Gruppenbot',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Versanddienst',
    server: 'Server',
    encryption: 'Verschlüsselung',
    username: 'Benutzername',
    password: 'Passwort',
    sender: 'Absender',
    apiKey: 'API-Schlüssel',
    webhook: 'Webhook',
    signingSecret: 'Signaturschlüssel',
    signatureVerificationSecret: 'Signaturschlüssel',
    service: 'Dienst',
    signName: 'Signatur',
    templates: 'Vorlagen',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'Endpunkt',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Region',
  },
  fields: {
    provider: 'Versandart',
    defaultMailer: 'Als Standard-Versanddienst verwenden',
    replyTo: 'Antwortadresse',
    host: 'SMTP-Host',
    port: 'Port',
    secure: 'TLS verwenden',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'Vorlagen-ID für Benachrichtigungen',
  },
  usedBy: {
    passwordReset: 'Passwort zurücksetzen',
    emailVerification: 'E-Mail-Bestätigung',
    invitations: 'Benutzereinladungen',
  },
  issues: {
    emailOrigin:
      'Legen Sie app.publicOrigin oder APP_PUBLIC_ORIGIN fest, um Links zu dieser App in E-Mails einzufügen.',
    dingtalkSecret:
      'Kein Signaturschlüssel gesetzt. Ein DingTalk-Bot mit aktivierter Signatur lehnt jede Anfrage ohne gültige Signatur ab: Setzen Sie secret auf den Signaturschlüssel des Bots oder schützen Sie den Bot mit Schlüsselwörtern oder einer IP-Zulassungsliste.',
    smsNoPhoneDirectory:
      'Keine Quelle für Telefonnummern: Aktivieren Sie das Verifizierungs-Plugin, das die bestätigten Nummern führt. Bis dahin sendet der Kanal nur an Nummern aus der Nachricht und kann nicht testen.',
    smsNoNotificationTemplate:
      'Keine Vorlage heißt notification. Fügen Sie unter templates eine mit den Variablen title und body hinzu, um Benutzer zu benachrichtigen und den Kanal zu testen.',
  },
  errors: {
    channelsLink: 'Benachrichtigungskanäle',
    sms: {
      signatureInvalid: {
        summary: 'Die SMS-Signatur existiert nicht oder wurde nicht genehmigt',
        action:
          'Prüfen Sie in der Konsole des SMS-Anbieters, ob die Signatur genehmigt ist, und tragen Sie sie genau so im Kanal ein.',
      },
      templateInvalid: {
        summary: 'Die SMS-Vorlage existiert nicht oder wurde nicht genehmigt',
        action:
          'Prüfen Sie in der Konsole des SMS-Anbieters, ob die Vorlage genehmigt ist und zu diesem Konto gehört, und korrigieren Sie die Vorlagen-ID im Kanal.',
      },
      paramsInvalid: {
        summary:
          'Variablen der SMS-Vorlage fehlen oder werden nicht akzeptiert',
        action:
          'Vergleichen Sie die Variablen der Vorlage in der Konsole des SMS-Anbieters mit den Vorlagenparametern des Kanals und prüfen Sie, welche Länge und welcher Inhalt je Variable erlaubt sind.',
      },
      invalidPhone: {
        summary: 'Der SMS-Anbieter akzeptiert diese Telefonnummer nicht',
        action:
          'Prüfen Sie die Nummer und die Ländervorwahl. Sind sie richtig, fragen Sie den SMS-Anbieter, ob die Nummer gesperrt ist.',
      },
      authFailed: {
        summary: 'Der SMS-Anbieter hat den Zugriffsschlüssel abgelehnt',
        action:
          'Prüfen Sie den Zugriffsschlüssel und sein Secret im Kanal und ob der Schlüssel aktiv ist und SMS senden darf.',
      },
      regionNotAllowed: {
        summary: 'SMS in dieses Land oder diese Region sind nicht erlaubt',
        action:
          'Erlauben Sie das Land oder die Region in der Konsole des SMS-Anbieters und verwenden Sie eine dafür genehmigte Signatur und Vorlage.',
      },
      endpointInvalid: {
        summary: 'Die Adresse des SMS-Endpunkts ist falsch',
        action:
          'Korrigieren Sie den Endpunkt des Kanals oder entfernen Sie ihn, um die Standardadresse des Anbieters zu verwenden.',
      },
      insufficientBalance: {
        summary: 'Das SMS-Konto hat kein Guthaben oder SMS-Paket mehr',
        action:
          'Laden Sie das Konto in der Konsole des Anbieters auf oder kaufen Sie ein SMS-Paket und wiederholen Sie dann die Zustellung.',
      },
      rateLimited: {
        summary: 'Der SMS-Anbieter hat die Sendehäufigkeit begrenzt',
        action:
          'Warten Sie, bevor Sie es erneut versuchen. Tritt das oft auf, erhöhen Sie das Limit in der Konsole des SMS-Anbieters.',
      },
      providerUnavailable: {
        summary:
          'Der SMS-Anbieter war nicht erreichbar oder hat nicht geantwortet',
        action:
          'Prüfen Sie, ob der Server die API des SMS-Anbieters erreicht. Sehen Sie vor dem erneuten Senden im Sendeprotokoll des Anbieters nach, da die Nachricht gesendet worden sein kann.',
      },
      aborted: {
        summary: 'Die SMS-Anfrage endete, bevor der Anbieter geantwortet hat',
        action:
          'Sehen Sie vor dem erneuten Senden im Sendeprotokoll des SMS-Anbieters nach, da die Nachricht gesendet worden sein kann.',
      },
      rejected: {
        summary: 'Der SMS-Anbieter hat die Nachricht abgelehnt',
        action:
          'Suchen Sie diese Telefonnummer im Sendeprotokoll des SMS-Anbieters, um den Grund zu sehen.',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: 'Die Signaturprüfung des Gruppenbots ist fehlgeschlagen',
        action:
          'Kopieren Sie das Signaturgeheimnis des Bots erneut in den Kanal und prüfen Sie, ob die Uhr des Servers richtig geht.',
      },
      keywordMissing: {
        summary:
          'Die Nachricht enthält keines der Schlüsselwörter des Gruppenbots',
        action:
          'Fügen Sie in den Sicherheitseinstellungen des Bots ein Schlüsselwort hinzu, das jede Nachricht enthält, oder verwenden Sie statt Schlüsselwörtern eine andere Einstellung.',
      },
      ipNotAllowed: {
        summary:
          'Die IP-Adresse des Servers steht nicht auf der Zulassungsliste des Gruppenbots',
        action:
          'Fügen Sie die ausgehende IP-Adresse des Servers in den Sicherheitseinstellungen des Bots zur Zulassungsliste hinzu.',
      },
      securityCheck: {
        summary:
          'Die Nachricht erfüllt die Sicherheitseinstellungen des Gruppenbots nicht',
        action:
          'Prüfen Sie Signaturgeheimnis, Schlüsselwörter und IP-Zulassungsliste in den Sicherheitseinstellungen des Bots.',
      },
      webhookInvalid: {
        summary:
          'Die Webhook-Adresse ist ungültig oder der Gruppenbot ist nicht mehr verfügbar',
        action:
          'Prüfen Sie, ob der Bot noch in der Gruppe und eingeschaltet ist, und kopieren Sie seine Webhook-Adresse erneut in den Kanal.',
      },
      refused: {
        summary: 'Der Gruppenbot hat die Anfrage abgelehnt',
        action:
          'Prüfen Sie die Webhook-Adresse und das Signaturgeheimnis im Kanal.',
      },
      messageInvalid: {
        summary:
          'Der Gruppenbot hat Format oder Inhalt der Nachricht nicht akzeptiert',
        action:
          'Kürzen Sie die Nachricht, prüfen Sie ihr Format und senden Sie sie erneut.',
      },
      rateLimited: {
        summary: 'An den Gruppenbot werden zu häufig Nachrichten gesendet',
        action:
          'Warten Sie eine Minute, bevor Sie es erneut versuchen, und senden Sie weniger Nachrichten an diese Gruppe.',
      },
      rejected: {
        summary:
          'Der Dienst des Gruppenbots hat die Nachricht nicht angenommen',
        action:
          'Schlagen Sie den Fehlercode in der Dokumentation der Plattform nach und prüfen Sie die Einstellungen des Bots. Ist der Dienst gestört, versuchen Sie es später erneut.',
      },
      unreachable: {
        summary:
          'Der Dienst des Gruppenbots war nicht erreichbar oder hat nicht rechtzeitig geantwortet',
        action:
          'Prüfen Sie Netzwerk, DNS, Proxy und Firewall des Servers und ob er die Webhook-Adresse über HTTPS erreicht.',
      },
    },
    email: {
      authFailed: {
        summary: 'Der Mailserver hat Benutzername oder Passwort abgelehnt',
        action:
          'Prüfen Sie Benutzername und Passwort des Absenders. Manche Maildienste verlangen ein App-Passwort oder dass SMTP in den Postfacheinstellungen eingeschaltet ist.',
      },
      connectionFailed: {
        summary: 'Verbindung zum Mailserver fehlgeschlagen',
        action:
          'Prüfen Sie SMTP-Host, Port und TLS-Einstellung (Port 465 verwendet TLS, Port 587 meist nicht) und ob die Firewall die Verbindung zulässt.',
      },
      timeout: {
        summary: 'Der Mailserver hat nicht rechtzeitig geantwortet',
        action:
          'Prüfen Sie SMTP-Host, Port und TLS-Einstellung. Oft ist ein Port gesperrt oder die TLS-Einstellung falsch.',
      },
      tlsFailed: {
        summary: 'Die sichere Verbindung zum Mailserver ist fehlgeschlagen',
        action:
          'Prüfen Sie, ob die TLS-Einstellung zum Port passt und das Zertifikat des Mailservers für den SMTP-Host gültig ist.',
      },
      hostNotFound: {
        summary: 'Der Hostname des Mailservers wurde nicht gefunden',
        action:
          'Prüfen Sie die Schreibweise des SMTP-Hosts und die DNS-Einstellungen des Servers.',
      },
      addressRefused: {
        summary:
          'Der Mailserver hat die Absender- oder Empfängeradresse abgelehnt',
        action:
          'Prüfen Sie, ob der Empfänger existiert und die Absenderadresse zum Anmeldekonto oder zu einer verifizierten Domain gehört.',
      },
      contentRefused: {
        summary: 'Der Maildienst hat den Inhalt der E-Mail abgelehnt',
        action:
          'Prüfen Sie Größe, Links und Anhänge der E-Mail und ob der Maildienst sie als Spam eingestuft hat.',
      },
      resendKeyInvalid: {
        summary: 'Resend hat den API-Schlüssel abgelehnt',
        action:
          'Erstellen Sie in Resend einen API-Schlüssel mit Sendeberechtigung und tragen Sie ihn in den Einstellungen des Absenders ein.',
      },
      resendDomain: {
        summary: 'Resend hat die Absenderadresse oder die E-Mail abgelehnt',
        action:
          'Verifizieren Sie die Domain des Absenders in Resend und verwenden Sie eine Adresse dieser Domain. Bis dahin sendet Resend nur an Ihre eigene Adresse.',
      },
      quotaExceeded: {
        summary: 'Das Sendekontingent von Resend ist aufgebraucht',
        action:
          'Warten Sie, bis das Kontingent zurückgesetzt wird, oder wechseln Sie in Resend in einen höheren Tarif.',
      },
      rateLimited: {
        summary: 'Es werden zu viele E-Mails gleichzeitig gesendet',
        action:
          'Warten Sie etwas, bevor Sie es erneut versuchen. Tritt das oft auf, erhöhen Sie das Sendelimit des Maildienstes oder verteilen Sie große Sendungen.',
      },
      resendUnreachable: {
        summary: 'Resend war nicht erreichbar',
        action:
          'Prüfen Sie, ob der Server https://api.resend.com über Netzwerk, Proxy und Firewall erreicht.',
      },
      unavailable: {
        summary:
          'Der Maildienst ist nicht verfügbar oder hat die E-Mail abgelehnt',
        action:
          'Prüfen Sie den Status des Maildienstes und versuchen Sie es später erneut.',
      },
    },
  },
};

export default deDE;
