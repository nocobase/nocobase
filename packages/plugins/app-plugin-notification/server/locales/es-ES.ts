import type { NotificationServerResource } from './en-US.js';

const esES: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Plantilla no válida o variable desconocida.',
    templateChanged: 'La plantilla ha cambiado. Vuelve a cargarla.',
    logNotFound: 'No se encontró el registro de notificación.',
    kindNotFound: 'No se encontró el tipo de notificación.',
    channelNotFound:
      'No hay ningún canal de notificación habilitado llamado "{{name}}".',
    channelTestUnsupported:
      'El canal "{{name}}" no puede enviar un mensaje de prueba.',
    channelNoRecipient:
      'El canal "{{name}}" no tiene una dirección ni un dispositivo tuyo.',
    deliveryNotFound: 'No se encontró la entrega.',
    deliveryNotRetryable:
      'Esta entrega no se puede reintentar: solo se puede reintentar una entrega fallida cuyo canal no haya cambiado.',
    retryReasonRequired: 'Indica el motivo del reintento.',
    preferenceUnknown: 'Esta notificación no tiene ese canal.',
    preferenceRequired:
      'Esta notificación siempre se envía por este canal; no se puede desactivar.',
    channelUnavailable:
      'El canal "{{name}}" está desactivado o no pudo iniciarse. Revisa su configuración en config.yml y el registro del servidor.',
    deliveryChannelUnavailable:
      'El canal de esta entrega está desactivado o no pudo iniciarse, así que ahora no se puede reintentar.',
    rateLimited:
      'Demasiadas solicitudes. Inténtalo de nuevo en {{retryAfterSeconds}} segundos.',
  },
  audit: {
    updateKindTemplate: 'Actualizar el texto de un tipo de notificación',
  },
  test: {
    title: 'Notificación de prueba',
    body: 'Esto es una prueba desde Configuración › Notificaciones para el canal "{{channel}}".',
  },
  authorization: {
    section: 'Mensajes',
    title: 'Notificaciones',
    read: 'Ver',
    manage: 'Administrar',
  },
  channelIssues: {
    unknownType:
      'Ningún plugin instalado proporciona este tipo de canal. Instala el plugin que lo proporciona o corrige el tipo en config.yml.',
    startFailed:
      'El canal no pudo iniciarse con su configuración. Revisa sus ajustes en config.yml y el registro del servidor.',
  },
};

export default esES;
