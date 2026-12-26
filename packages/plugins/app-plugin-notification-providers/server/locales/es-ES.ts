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
  errors: {
    channelsLink: 'Canales de notificación',
    sms: {
      signatureInvalid: {
        summary: 'La firma de SMS no existe o no está aprobada',
        action:
          'Compruebe en la consola del proveedor de SMS que la firma está aprobada e introdúzcala en el canal exactamente igual.',
      },
      templateInvalid: {
        summary: 'La plantilla de SMS no existe o no está aprobada',
        action:
          'Compruebe en la consola del proveedor de SMS que la plantilla está aprobada y pertenece a esta cuenta, y corrija el ID de plantilla en el canal.',
      },
      paramsInvalid: {
        summary: 'Faltan variables de la plantilla de SMS o no se aceptan',
        action:
          'Compare las variables de la plantilla en la consola del proveedor de SMS con los parámetros de plantilla del canal y compruebe la longitud y el contenido que admite cada una.',
      },
      invalidPhone: {
        summary: 'El proveedor de SMS no acepta este número de teléfono',
        action:
          'Compruebe el número y el prefijo del país. Si son correctos, pregunte al proveedor de SMS si el número está bloqueado.',
      },
      authFailed: {
        summary: 'El proveedor de SMS rechazó la clave de acceso',
        action:
          'Compruebe la clave de acceso y su secreto en el canal, y que la clave esté activa y pueda enviar SMS.',
      },
      regionNotAllowed: {
        summary: 'No se permite enviar SMS a este país o región',
        action:
          'Permita el país o la región en la consola del proveedor de SMS y use una firma y una plantilla aprobadas para él.',
      },
      endpointInvalid: {
        summary: 'La dirección del endpoint de SMS es incorrecta',
        action:
          'Corrija el endpoint del canal o elimínelo para usar la dirección predeterminada del proveedor.',
      },
      insufficientBalance: {
        summary: 'La cuenta de SMS no tiene saldo ni paquete de SMS',
        action:
          'Recargue la cuenta o compre un paquete de SMS en la consola del proveedor y reintente el envío.',
      },
      rateLimited: {
        summary: 'El proveedor de SMS limitó la frecuencia de envío',
        action:
          'Espere antes de reintentar. Si ocurre a menudo, aumente el límite de frecuencia en la consola del proveedor de SMS.',
      },
      providerUnavailable: {
        summary: 'No se pudo contactar con el proveedor de SMS o no respondió',
        action:
          'Compruebe que el servidor puede acceder a la API del proveedor de SMS. Consulte su registro de envíos antes de volver a enviar, porque el mensaje puede haberse enviado.',
      },
      aborted: {
        summary:
          'La solicitud de SMS terminó antes de que el proveedor respondiera',
        action:
          'Consulte el registro de envíos del proveedor de SMS antes de volver a enviar, porque el mensaje puede haberse enviado.',
      },
      rejected: {
        summary: 'El proveedor de SMS rechazó el mensaje',
        action:
          'Busque este número en el registro de envíos del proveedor de SMS para ver el motivo.',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: 'Falló la verificación de la firma del bot de grupo',
        action:
          'Copie de nuevo en el canal el secreto de firma del bot y compruebe que el reloj del servidor es correcto.',
      },
      keywordMissing: {
        summary:
          'El mensaje no contiene ninguna palabra clave del bot de grupo',
        action:
          'En la configuración de seguridad del bot, añada una palabra clave que contengan todos los mensajes o use otra opción de seguridad.',
      },
      ipNotAllowed: {
        summary:
          'La dirección IP del servidor no está en la lista de permitidos del bot de grupo',
        action:
          'Añada la dirección IP de salida del servidor a la lista de permitidos en la configuración de seguridad del bot.',
      },
      securityCheck: {
        summary:
          'El mensaje no superó la configuración de seguridad del bot de grupo',
        action:
          'Compruebe el secreto de firma, las palabras clave y la lista de IP permitidas en la configuración de seguridad del bot.',
      },
      webhookInvalid: {
        summary:
          'La dirección del webhook no es válida o el bot de grupo ya no está disponible',
        action:
          'Compruebe que el bot sigue en el grupo y está activado, y copie de nuevo en el canal la dirección de su webhook.',
      },
      refused: {
        summary: 'El bot de grupo rechazó la solicitud',
        action:
          'Compruebe la dirección del webhook y el secreto de firma en el canal.',
      },
      messageInvalid: {
        summary:
          'El bot de grupo no aceptó el formato o el contenido del mensaje',
        action: 'Acorte el mensaje, compruebe su formato y vuelva a enviarlo.',
      },
      rateLimited: {
        summary: 'Se envían mensajes al bot de grupo con demasiada frecuencia',
        action:
          'Espere un minuto antes de reintentar y envíe menos mensajes a este grupo.',
      },
      rejected: {
        summary: 'El servicio del bot de grupo no aceptó el mensaje',
        action:
          'Busque el código de error en la documentación de la plataforma y compruebe la configuración del bot. Si el servicio no funciona, reintente más tarde.',
      },
      unreachable: {
        summary:
          'No se pudo contactar con el servicio del bot de grupo o no respondió a tiempo',
        action:
          'Compruebe la red, el DNS, el proxy y el firewall del servidor, y que puede abrir la dirección del webhook por HTTPS.',
      },
    },
    email: {
      authFailed: {
        summary: 'El servidor de correo rechazó el usuario o la contraseña',
        action:
          'Compruebe el usuario y la contraseña del remitente. Algunos servicios exigen una contraseña de aplicación o activar SMTP en la configuración del buzón.',
      },
      connectionFailed: {
        summary: 'No se pudo conectar con el servidor de correo',
        action:
          'Compruebe el host SMTP, el puerto y la opción TLS (el puerto 465 usa TLS; el 587 normalmente no), y que el firewall permita la conexión.',
      },
      timeout: {
        summary: 'El servidor de correo no respondió a tiempo',
        action:
          'Compruebe el host SMTP, el puerto y la opción TLS. Suele deberse a un puerto bloqueado o a una opción TLS incorrecta.',
      },
      tlsFailed: {
        summary: 'Falló la conexión segura con el servidor de correo',
        action:
          'Compruebe que la opción TLS corresponde al puerto y que el certificado del servidor de correo es válido para el host SMTP.',
      },
      hostNotFound: {
        summary: 'No se encontró el nombre de host del servidor de correo',
        action:
          'Compruebe cómo está escrito el host SMTP y la configuración DNS del servidor.',
      },
      addressRefused: {
        summary:
          'El servidor de correo rechazó la dirección del remitente o del destinatario',
        action:
          'Compruebe que el destinatario existe y que la dirección del remitente pertenece a la cuenta de inicio de sesión o a un dominio verificado.',
      },
      contentRefused: {
        summary: 'El servicio de correo rechazó el contenido del mensaje',
        action:
          'Compruebe el tamaño, los enlaces y los adjuntos del correo, y si el servicio lo marcó como spam.',
      },
      resendKeyInvalid: {
        summary: 'Resend rechazó la clave de API',
        action:
          'Cree en Resend una clave de API con permiso de envío e introdúzcala en la configuración del remitente.',
      },
      resendDomain: {
        summary: 'Resend rechazó la dirección del remitente o el correo',
        action:
          'Verifique el dominio del remitente en Resend y use una dirección de ese dominio. Hasta entonces, Resend solo envía a su propia dirección.',
      },
      quotaExceeded: {
        summary: 'Se agotó la cuota de envío de Resend',
        action:
          'Espere a que se restablezca la cuota o mejore el plan en Resend.',
      },
      rateLimited: {
        summary: 'Se están enviando demasiados correos a la vez',
        action:
          'Espere un poco antes de reintentar. Si ocurre a menudo, aumente el límite del servicio de correo o reparta los envíos grandes.',
      },
      resendUnreachable: {
        summary: 'No se pudo contactar con Resend',
        action:
          'Compruebe que el servidor puede abrir https://api.resend.com a través de su red, proxy y firewall.',
      },
      unavailable: {
        summary: 'El servicio de correo no está disponible o rechazó el correo',
        action:
          'Compruebe el estado del servicio de correo y reintente más tarde.',
      },
    },
  },
};

export default esES;
