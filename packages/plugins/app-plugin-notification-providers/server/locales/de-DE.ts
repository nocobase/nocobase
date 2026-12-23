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
};

export default deDE;
