import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  providers: {
    email: 'E-mail',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot de groupe Feishu',
    dingtalkWebhook: 'Bot de groupe DingTalk',
    wecomWebhook: 'Bot de groupe WeCom',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Service d’envoi',
    server: 'Serveur',
    encryption: 'Chiffrement',
    username: 'Nom d’utilisateur',
    password: 'Mot de passe',
    sender: 'Expéditeur',
    apiKey: 'Clé API',
    webhook: 'Webhook',
    signingSecret: 'Secret de signature',
    signatureVerificationSecret: 'Secret de signature',
    service: 'Service',
    signName: 'Signature',
    templates: 'Modèles',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'Point de terminaison',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Région',
  },
  fields: {
    provider: 'Service d’envoi',
    defaultMailer: 'Utiliser comme service d’envoi par défaut',
    replyTo: 'Adresse de réponse',
    host: 'Hôte SMTP',
    port: 'Port',
    secure: 'Utiliser TLS',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID du modèle de notification',
  },
  usedBy: {
    passwordReset: 'Réinitialisation du mot de passe',
    emailVerification: 'Vérification de l’adresse e-mail',
    invitations: 'Invitations d’utilisateurs',
  },
  issues: {
    emailOrigin:
      'Définissez app.publicOrigin ou APP_PUBLIC_ORIGIN pour inclure des liens vers cette application dans les e-mails.',
    dingtalkSecret:
      'Aucun secret de signature n’est défini. Un bot DingTalk dont la signature est activée rejette toute requête sans signature valide : définissez secret avec le secret de signature du bot, ou protégez-le par mots-clés ou liste d’IP autorisées.',
    smsNoPhoneDirectory:
      'Aucune source de numéros d’utilisateurs : activez le plugin de vérification, qui conserve les numéros vérifiés. D’ici là, le canal n’envoie qu’aux numéros indiqués dans un message et ne peut pas être testé.',
    smsNoNotificationTemplate:
      'Aucun modèle ne s’appelle notification. Ajoutez-en un avec les variables title et body sous templates pour notifier les utilisateurs et tester ce canal.',
  },
};

export default frFR;
