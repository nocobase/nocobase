import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  providers: {
    email: 'E-Mail',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Feishu-Gruppenbot',
    dingtalkWebhook: 'DingTalk-Gruppenbot',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Mailer',
    server: 'Server',
    encryption: 'Verschlüsselung',
    username: 'Benutzername',
    password: 'Passwort',
    sender: 'Absender',
    apiKey: 'API-Schlüssel',
    webhook: 'Webhook',
    signingSecret: 'Signaturschlüssel',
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
    replyTo: 'Antwortadresse',
    mailerEffect:
      'Der Mailer unter Einstellungen › E-Mail, über den gesendet wird. Leer verwendet den Standard-Mailer.',
    host: 'SMTP-Host',
    port: 'Port',
    secure: 'TLS verwenden',
    secureEffect:
      'Für Port 465 einschalten; für 587, der per STARTTLS verschlüsselt, ausgeschaltet lassen.',
    signingSecretEffect:
      'Das Signaturgeheimnis des Roboters, wenn Signieren für ihn aktiviert ist.',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'Vorlagen-ID für Benachrichtigungen',
    notificationTemplateEffect:
      'Eine genehmigte Vorlage mit den Variablen title und body, verwendet für Benachrichtigungen und Tests.',
  },
  issues: {
    emailOrigin:
      'Legen Sie app.publicOrigin oder APP_PUBLIC_ORIGIN fest, um Links zu dieser App in E-Mails einzufügen.',
    dingtalkSecret:
      'Kein Signaturschlüssel gesetzt. Ein DingTalk-Roboter mit Signatur lehnt jede Nachricht ohne ihn ab: Setzen Sie secret auf den Signaturschlüssel oder schützen Sie den Roboter mit Schlüsselwörtern oder einer IP-Freigabeliste.',
    smsNoPhoneDirectory:
      'Keine Quelle für Telefonnummern: Aktivieren Sie das Verifizierungs-Plugin, das die bestätigten Nummern führt. Bis dahin sendet der Kanal nur an Nummern aus der Nachricht und kann nicht testen.',
    smsNoNotificationTemplate:
      'Keine Vorlage heißt notification. Fügen Sie unter templates eine mit den Variablen title und body hinzu, um Benutzer zu benachrichtigen und den Kanal zu testen.',
  },
};

export default deDE;
