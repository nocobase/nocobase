import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  providers: {
    email: 'E-mail',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot de groupe Feishu',
    dingtalkWebhook: 'Bot de groupe DingTalk',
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
    replyTo: 'Adresse de réponse',
    mailerEffect:
      'Le service de messagerie de Paramètres › E-mail utilisé pour l’envoi. Vide utilise celui par défaut.',
    host: 'Hôte SMTP',
    port: 'Port',
    secure: 'Utiliser TLS',
    secureEffect:
      'Activez-le pour le port 465 ; laissez-le désactivé pour le 587, qui chiffre via STARTTLS.',
    signingSecretEffect:
      'Le secret de signature du robot, lorsque la signature est activée.',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID du modèle de notification',
    notificationTemplateEffect:
      'Un modèle approuvé avec les variables title et body, utilisé pour les notifications et les tests.',
  },
  issues: {
    emailOrigin:
      'Définissez app.publicOrigin ou APP_PUBLIC_ORIGIN pour inclure des liens vers cette application dans les e-mails.',
    dingtalkSecret:
      'Aucun secret de signature n’est défini. Un robot DingTalk avec signature rejette tout message sans lui : définissez secret avec le secret de signature du robot, ou protégez-le par mots-clés ou liste d’IP autorisées.',
    smsNoPhoneDirectory:
      'Aucune source de numéros d’utilisateurs : activez le plugin de vérification, qui conserve les numéros vérifiés. D’ici là, le canal n’envoie qu’aux numéros indiqués dans un message et ne peut pas être testé.',
    smsNoNotificationTemplate:
      'Aucun modèle ne s’appelle notification. Ajoutez-en un avec les variables title et body sous templates pour notifier les utilisateurs et tester ce canal.',
  },
};

export default frFR;
