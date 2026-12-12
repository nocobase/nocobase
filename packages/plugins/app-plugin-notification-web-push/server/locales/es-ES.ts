import type { WebPushServerResource } from './en-US.js';

const esES: WebPushServerResource = {
  testNotification: 'Notificación de prueba',
  'issues.unconfigured':
    'No hay clave privada VAPID, así que no se envía ningún push. Defina WEB_PUSH_PRIVATE_KEY (push.privateKey) con una clave persistente y reinicie.',
  'issues.placeholderContact':
    'El contacto de push sigue siendo example.com. Defina WEB_PUSH_CONTACT (push.contact) con una dirección mailto: o una URL https:// que revise.',
};

export default esES;
