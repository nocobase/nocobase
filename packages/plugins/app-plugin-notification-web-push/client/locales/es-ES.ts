import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  'push.deviceCount': 'Registrados: {{total}} · Activos: {{active}}',
  'push.active': 'Activo',
  'push.paused': 'En pausa',
  'push.pause': 'Pausar',
  'push.resume': 'Reanudar',
  'push.title': 'Dispositivos con notificaciones push',
  'push.name': 'Nombre del dispositivo',
  'push.empty': 'No hay dispositivos suscritos',
  'push.unavailable':
    'El push no está configurado. Pide a un administrador que configure VAPID y la clave de cifrado de secretos.',
  'push.current': 'Este dispositivo',
  'push.more': 'Acciones del dispositivo',
  'push.remove': 'Quitar',
  'push.removeTitle': '¿Quitar el dispositivo «{{name}}»?',
  'push.removeHint':
    'Este dispositivo dejará de recibir notificaciones push. Puedes volver a activarlas desde ese mismo dispositivo.',
  'push.cancel': 'Cancelar',
  'push.saved': 'Configuración del dispositivo guardada',
  'push.saving': 'Guardando la configuración del dispositivo',
  'push.testSent': 'El servicio push ha aceptado la notificación de prueba',
  'push.invalid':
    'El navegador ha devuelto datos de suscripción no válidos. Vuelve a suscribirte.',
  'push.endpoint': 'El servidor no admite el servicio push de este navegador.',
  'push.owned':
    'La suscripción de este navegador pertenece a otra cuenta. Quítala de esa cuenta antes de volver a suscribirte.',
  'push.browserFailed':
    'El navegador no ha podido crear la suscripción push. Revisa la configuración de notificaciones y la conexión.',
  'push.expired':
    'La suscripción del dispositivo ha caducado o se ha eliminado. Vuelve a suscribirte desde ese dispositivo.',
  'push.testPaused':
    'Reanuda las notificaciones push de este dispositivo antes de enviar una prueba.',
  'push.testLimited': 'Espera 30 segundos entre notificaciones de prueba.',
  'push.testNetwork':
    'El servidor no ha podido conectar con el servicio push. Pide a un administrador que revise la red y el proxy de Web Push.',
  'push.testGatewayAuth':
    'El servicio push ha rechazado las credenciales del servidor. Pide a un administrador que revise la clave VAPID.',
  'push.testGatewayLimited':
    'El servicio push está limitando las solicitudes. Inténtalo más tarde.',
  'push.testGateway':
    'El servicio push no ha podido aceptar la notificación de prueba. Inténtalo más tarde.',
  'push.deviceLimit':
    'Has alcanzado el número máximo de dispositivos. Quita uno que ya no uses e inténtalo de nuevo.',
  'push.failed':
    'No se pudieron actualizar las notificaciones push. Inténtalo de nuevo.',
  'push.loadingFailed':
    'No se pudieron cargar los dispositivos. Inténtalo de nuevo.',
  'push.retry': 'Reintentar',
  'push.description':
    'Activa el push por separado en cada dispositivo que deba recibirlo. Una vez activado, los avisos llegan aunque la aplicación esté cerrada.',
  'push.subscribe': 'Activar push en este dispositivo',
  'push.test': 'Enviar prueba',
  'push.emptyHint':
    'Activa este dispositivo arriba o abre esta página en otro dispositivo para activarlo allí.',
  'push.nameHint':
    'Si dejas el nombre vacío, se usan los nombres del navegador y del sistema.',
  'push.subscribed': 'El push está activado en este dispositivo',
  'push.removed': 'Dispositivo quitado',
  'push.subscribedAt': 'Suscrito el {{date}}',
  'push.emptyBlocked':
    'Cuando permitas las notificaciones, podrás activar el push en este dispositivo.',
  'push.recheck': 'Volver a comprobar',
  'push.blocked.unconfigured.title': 'El push no está configurado',
  'push.blocked.unconfigured.hint':
    'Pide a un administrador que configure el canal de push del navegador (VAPID y la clave de cifrado de secretos) en config.yml.',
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
  'push.status.otherDevices':
    'No afecta a otros dispositivos con push activado',
  'push.status.active': 'Dispositivos activados: {{n}}',
  'push.status.none': 'Ningún dispositivo activado',
  'push.status.thisDevice': 'Incluido este dispositivo',
  'push.status.notThisDevice': 'No activado en este dispositivo',
  'push.status.notOnThisBrowser': 'No disponible en este navegador',
  'channelType.title': 'Push del navegador',
  'channelType.testHint':
    'Envía una notificación de prueba a los navegadores en los que activaste las notificaciones push. Actívalas primero en Ajustes personales › Notificaciones.',
};

export default esES;
