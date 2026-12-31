import type { WebPushServerResource } from './en-US.js';

const esES: WebPushServerResource = {
  testNotification: 'Notificación de prueba',
  'issues.runtimeLink': 'Configuración de ejecución › Push del navegador',
  'issues.unconfigured':
    'No hay clave privada VAPID, así que no se envía nada. Genera una en {{link}}, o define WEB_PUSH_PRIVATE_KEY y reinicia.',
  'summary.privateKey': 'Clave privada VAPID',
  'summary.contact': 'Contacto',
  'summary.proxy': 'Proxy',
  'settings.title': 'Push del navegador',
  'issues.placeholderContact':
    'El contacto de push aún indica example.com. En {{link}}, indica una dirección mailto: o una URL https:// que consultes.',
  'errors.expired.summary': 'La suscripción push de este navegador ha caducado',
  'errors.expired.action':
    'Pida al destinatario que abra esta aplicación en ese navegador y vuelva a activar las notificaciones del navegador.',
  'errors.deviceOff.summary':
    'Las notificaciones del navegador están en pausa o eliminadas en este dispositivo',
  'errors.deviceOff.action':
    'Pida al destinatario que vuelva a activar las notificaciones del navegador en su configuración de notificaciones.',
  'errors.keyChanged.summary':
    'Este navegador se suscribió antes de cambiar la clave push',
  'errors.keyChanged.action':
    'Pida al destinatario que abra esta aplicación una vez en ese navegador; así se renueva la suscripción.',
  'errors.notConfigured.summary':
    'El push del navegador no tiene clave privada VAPID',
  'errors.notConfigured.action':
    'Genere una clave privada VAPID en la configuración de ejecución y pida a los destinatarios que activen las notificaciones del navegador.',
  'errors.authRejected.summary':
    'El servicio push rechazó la clave VAPID o el contacto',
  'errors.authRejected.action':
    'Compruebe la clave privada VAPID e indique como contacto una dirección mailto: o una URL https:// que usted supervise.',
  'errors.rateLimited.summary':
    'El servicio push limitó la frecuencia de envío',
  'errors.rateLimited.action':
    'Espere antes de reintentar y envíe menos notificaciones al mismo dispositivo.',
  'errors.contentInvalid.summary':
    'El servicio push no aceptó el contenido o el enlace',
  'errors.contentInvalid.action':
    'Acorte la notificación y compruebe que su enlace abre una página de esta aplicación.',
  'errors.unreachable.summary': 'No se pudo contactar con el servicio push',
  'errors.unreachable.action':
    'Compruebe que el servidor puede acceder por HTTPS al servicio push del navegador. Si necesita un proxy, configure WEB_PUSH_PROXY_URL.',
  'errors.rejected.summary': 'El servicio push no aceptó la notificación',
  'errors.rejected.action':
    'Reintente más tarde. Si sigue fallando, pida al destinatario que desactive y vuelva a activar las notificaciones del navegador.',
};

export default esES;
