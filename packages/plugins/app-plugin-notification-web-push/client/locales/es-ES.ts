import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  'push.deviceCount': 'Registrados: {{total}} · Activos: {{active}}',
  'push.active': 'Enabled',
  'push.paused': 'Paused',
  'push.pause': 'Pause',
  'push.resume': 'Resume',
  'push.title': 'Notificaciones push',
  'push.name': 'Nombre del dispositivo',
  'push.empty': 'No hay dispositivos suscritos',
  'push.unavailable':
    'La inserción no está configurada. Pídale a un administrador que configure VAPID y la clave secreta.',
  'push.current': 'Este dispositivo',
  'push.more': 'Acciones del dispositivo',
  'push.remove': 'Quitar',
  'push.removeTitle': '¿Quitar el dispositivo “{{name}}”?',
  'push.removeHint':
    'Este dispositivo dejará de recibir notificaciones automáticas. Puedes suscribirte nuevamente desde ese dispositivo.',
  'push.cancel': 'Cancelar',
  'push.saved': 'Configuración del dispositivo guardada',
  'push.saving': 'Guardar configuración del dispositivo',
  'push.testSent': 'El servicio push ha aceptado la notificación de prueba.',
  'push.invalid':
    'El navegador ha devuelto datos de suscripción no válidos. Vuelva a suscribirse.',
  'push.endpoint': 'El servidor no admite el servicio push de este navegador.',
  'push.owned':
    'La suscripción del navegador pertenece a otra cuenta. Elimínela de esa cuenta antes de volver a suscribirse.',
  'push.browserFailed':
    'El navegador no ha podido crear la suscripción push. Revise la configuración de notificaciones y la conexión.',
  'push.expired':
    'La suscripción del dispositivo ha caducado o se ha eliminado. Vuelva a suscribirse desde ese dispositivo.',
  'push.testPaused':
    'Reanude las notificaciones push de este dispositivo antes de enviar una prueba.',
  'push.testLimited': 'Espere 30 segundos entre notificaciones de prueba.',
  'push.testNetwork':
    'El servidor no ha podido conectar con el servicio push. Pida a un administrador que revise la red y el proxy de Web Push.',
  'push.testGatewayAuth':
    'El servicio push ha rechazado las credenciales del servidor. Pida a un administrador que revise la clave VAPID.',
  'push.testGatewayLimited':
    'El servicio push está limitando las solicitudes. Inténtelo más tarde.',
  'push.testGateway':
    'El servicio push no ha podido aceptar la notificación de prueba. Inténtelo más tarde.',
  'push.deviceLimit':
    'Ha alcanzado el número máximo de dispositivos. Quite un dispositivo que ya no use e inténtelo de nuevo.',
  'push.failed':
    'No se pueden actualizar las notificaciones automáticas. Por favor inténtalo de nuevo.',
  'push.loadingFailed':
    'No se pueden cargar dispositivos. Por favor inténtalo de nuevo.',
  'push.retry': 'Reintentar',
  'push.description':
    'Activa el push por separado en cada dispositivo que deba recibirlo. Una vez activado, los avisos llegan aunque la aplicación esté cerrada.',
  'push.subscribe': 'Activar push en este dispositivo',
  'push.test': 'Enviar prueba',
  'push.emptyHint':
    'Activa este dispositivo arriba o abre esta página en otro dispositivo para activarlo allí.',
  'push.nameHint':
    'Si dejas el nombre vacío, se usa el navegador y el sistema.',
  'push.subscribed': 'El push está activado en este dispositivo.',
  'push.removed': 'Dispositivo eliminado',
  'push.subscribedAt': 'Suscrito el {{date}}',
  'push.emptyBlocked':
    'Cuando permitas las notificaciones, podrás activar el push en este dispositivo.',
  'push.recheck': 'Volver a comprobar',
  'push.blocked.unconfigured.title': 'El push no está configurado',
  'push.blocked.unconfigured.hint':
    'Pide a un administrador que configure el canal de push del navegador (VAPID y claves) en config.yml.',
  'push.blocked.unsupported.title': 'Este navegador no puede recibir push',
  'push.blocked.unsupported.hint':
    'El push necesita HTTPS y un navegador compatible con Web Push. Abre esta página por HTTPS en un navegador actual.',
  'push.blocked.ios.title':
    'Primero añade la aplicación a la pantalla de inicio',
  'push.blocked.ios.hint':
    'En iPhone o iPad (iOS 16.4 o posterior), abre el menú Compartir de Safari, elige Añadir a pantalla de inicio y abre la aplicación desde su icono para activar el push.',
  'push.blocked.denied.title': 'Este navegador bloquea las notificaciones',
  'push.blocked.denied.hint':
    'Permite las notificaciones en los ajustes del sitio de tu navegador y recarga la página. En iPhone o iPad, primero añade la aplicación a la pantalla de inicio y ábrela desde allí.',
  'push.status.unavailable': 'No disponible',
  'push.status.unavailableDetail': 'Un administrador no ha configurado el push',
  'push.status.denied': 'Este navegador bloquea las notificaciones',
  'push.status.unsupported': 'Este navegador no admite push',
  'push.status.otherDevices': 'Los demás dispositivos lo siguen recibiendo',
  'push.status.active': 'Dispositivos activados: {{n}}',
  'push.status.none': 'Ningún dispositivo activado',
  'push.status.thisDevice': 'Incluido este dispositivo',
  'push.status.notThisDevice': 'No activado en este dispositivo',
  'push.status.notOnThisBrowser': 'No en este navegador',
  'channelType.title': 'Push del navegador',
  'channelType.testHint':
    'Envía una notificación de prueba a los navegadores en los que activó las notificaciones push. Actívelas primero en Ajustes personales › Notificaciones.',
};

export default esES;
