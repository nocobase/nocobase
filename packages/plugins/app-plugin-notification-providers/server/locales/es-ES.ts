import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  providers: {
    email: 'Correo electrónico',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot de grupo de Feishu',
    dingtalkWebhook: 'Bot de grupo de DingTalk',
    wecomWebhook: 'Bot de grupo de WeCom',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Servicio de correo',
    server: 'Servidor',
    encryption: 'Cifrado',
    username: 'Usuario',
    password: 'Contraseña',
    sender: 'Remitente',
    apiKey: 'Clave de API',
    webhook: 'Webhook',
    signingSecret: 'Secreto de firma',
    signatureVerificationSecret: 'Secreto de firma',
    service: 'Servicio',
    signName: 'Firma',
    templates: 'Plantillas',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'Endpoint',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Región',
  },
  fields: {
    provider: 'Servicio de envío',
    defaultMailer: 'Usar como servicio de envío predeterminado',
    replyTo: 'Dirección de respuesta',
    host: 'Servidor SMTP',
    port: 'Puerto',
    secure: 'Usar TLS',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID de plantilla de notificación',
  },
  usedBy: {
    passwordReset: 'Restablecimiento de contraseña',
    emailVerification: 'Verificación de correo',
    invitations: 'Invitaciones de usuarios',
  },
  issues: {
    emailOrigin:
      'Configura app.publicOrigin o APP_PUBLIC_ORIGIN para incluir enlaces a esta aplicación en los correos.',
    dingtalkSecret:
      'No hay secreto de firma. Un bot de DingTalk con la verificación de firma activada rechaza las solicitudes sin una firma válida: define secret con el secreto de firma del bot o protégelo con palabras clave o una lista de IP permitidas.',
    smsNoPhoneDirectory:
      'No hay fuente de teléfonos de usuarios: activa el plugin de verificación, que guarda los números verificados. Hasta entonces el canal solo envía a números indicados en el mensaje y no puede probarse.',
    smsNoNotificationTemplate:
      'Ninguna plantilla se llama notification. Añade una con las variables title y body en templates para notificar a usuarios y probar este canal.',
  },
};

export default esES;
