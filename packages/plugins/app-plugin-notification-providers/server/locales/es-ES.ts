import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  providers: {
    email: 'Correo electrónico',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot de grupo de Feishu',
    dingtalkWebhook: 'Bot de grupo de DingTalk',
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
    replyTo: 'Dirección de respuesta',
    mailerEffect:
      'El servicio de correo de Configuración › Correo por el que se envía. Vacío usa el predeterminado.',
    host: 'Servidor SMTP',
    port: 'Puerto',
    secure: 'Usar TLS',
    secureEffect:
      'Actívalo para el puerto 465; déjalo desactivado para el 587, que cifra con STARTTLS.',
    signingSecretEffect:
      'El secreto de firma del robot, cuando tiene la firma activada.',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID de plantilla de notificación',
    notificationTemplateEffect:
      'Una plantilla aprobada con las variables title y body, usada para notificaciones y pruebas.',
  },
  issues: {
    emailOrigin:
      'Configura app.publicOrigin o APP_PUBLIC_ORIGIN para incluir enlaces a esta aplicación en los correos.',
    dingtalkSecret:
      'No hay secreto de firma. Un robot de DingTalk con firma activada rechaza cualquier mensaje sin él: define secret con el secreto de firma del robot o protégelo con palabras clave o una lista de IP permitidas.',
    smsNoPhoneDirectory:
      'No hay fuente de teléfonos de usuarios: activa el plugin de verificación, que guarda los números verificados. Hasta entonces el canal solo envía a números indicados en el mensaje y no puede probarse.',
    smsNoNotificationTemplate:
      'Ninguna plantilla se llama notification. Añade una con las variables title y body en templates para notificar a usuarios y probar este canal.',
  },
};

export default esES;
