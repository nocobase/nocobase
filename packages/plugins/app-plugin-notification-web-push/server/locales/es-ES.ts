import type { WebPushServerResource } from './en-US.js';

const esES: WebPushServerResource = {
  testNotification: 'Notificación de prueba',
  'issues.unconfigured':
    'No hay clave privada VAPID, así que no se envía ningún push. Defina WEB_PUSH_PRIVATE_KEY (push.privateKey) con una clave persistente y reinicie.',
  'issues.keyStore':
    'El almacén de secretos no está listo, así que no se pueden guardar ni leer las suscripciones del navegador. Defina SECRETS_KEYS (secrets.keys) y reinicie.',
  'summary.privateKey': 'Clave privada VAPID',
  'summary.keyStore': 'Cifrado de suscripciones',
  'summary.contact': 'Contacto',
  'summary.proxy': 'Proxy',
  'issues.placeholderContact':
    'El contacto de push sigue siendo example.com. Defina WEB_PUSH_CONTACT (push.contact) con una dirección mailto: o una URL https:// que revise.',
};

export default esES;
