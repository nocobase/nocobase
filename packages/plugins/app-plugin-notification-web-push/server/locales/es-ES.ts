import type { WebPushServerResource } from './en-US.js';

const esES: WebPushServerResource = {
  testNotification: 'Notificación de prueba',
  'issues.unconfigured':
    'No hay clave privada VAPID, así que no se envía nada. Genere una en Configuración de ejecución › Push del navegador, o defina WEB_PUSH_PRIVATE_KEY, y reinicie.',
  'summary.privateKey': 'Clave privada VAPID',
  'summary.contact': 'Contacto',
  'summary.proxy': 'Proxy',
  'settings.title': 'Push del navegador',
  'settings.privateKeyEffect':
    'Una clave P-256 persistente. Si cambia, cada navegador debe volver a activar el push.',
  'settings.contactEffect':
    'Una dirección mailto: o URL https:// con la que los servicios de push pueden contactarle.',
  'issues.placeholderContact':
    'El contacto de push aún indica example.com. En Configuración de ejecución › Push del navegador, indique una dirección mailto: o una URL https:// que revise.',
};

export default esES;
