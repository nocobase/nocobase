import type { NotificationServerResource } from './en-US.js';

const esES: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Plantilla no válida o variable desconocida.',
    templateChanged: 'La plantilla ha cambiado. Vuelve a cargarla.',
    logNotFound: 'No se encontró el registro de notificación.',
    kindNotFound: 'No se encontró la plantilla de notificación.',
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
      'El canal "{{name}}" está desactivado o no pudo iniciarse. Revise su configuración y el registro del servidor.',
    deliveryChannelUnavailable:
      'El canal de esta entrega está desactivado o no pudo iniciarse, así que ahora no se puede reintentar.',
    rateLimited:
      'Demasiadas solicitudes. Inténtalo de nuevo en {{retryAfterSeconds}} segundos.',
    settingsReadOnly:
      'La configuración de esta aplicación no se puede cambiar aquí.',
    settingInvalid: '"{{field}}" no es un valor válido.',
    settingRequired: 'Rellene "{{field}}".',
    channelEntryTaken:
      'Ya existe un servicio de envío llamado "{{name}}". Elija otro nombre.',
    channelEntryInUse:
      '"{{entry}}" lo sigue usando {{users}}, así que no se puede eliminar el canal. Cámbielos primero a otro servicio de envío.',
    channelNameTaken: 'Ya existe un canal llamado "{{name}}".',
    channelNotDeletable:
      'El canal "{{name}}" procede de config.yml o del código de la aplicación, así que solo se puede desactivar.',
    settingsChanged:
      'La configuración cambió desde que la abrió. Se cargaron los valores más recientes; revíselos y guarde de nuevo.',
    settingsStoreDisabled:
      'Guardar la configuración aquí está desactivado para esta aplicación.',
    settingsSecretsUnavailable:
      'Este valor no se puede guardar aquí porque la aplicación aún no puede almacenar secretos. Defínalo en config.yml o en una variable de entorno.',
    settingsLocked:
      'Este valor lo define config.yml o una variable de entorno, así que no se puede cambiar aquí.',
    settingsRejected: 'No se pudo guardar la configuración.',
  },
  audit: {
    updateKindTemplate: 'Actualizar el texto de una plantilla de notificación',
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
    configure: 'Configurar',
  },
  channelIssues: {
    unknownType:
      'Ningún plugin instalado proporciona este tipo de canal. Instale el plugin que lo proporciona o corrija el tipo.',
    startFailed:
      'El canal no pudo iniciarse con su configuración. Revise sus ajustes y el registro del servidor.',
    restartToStart:
      'Guardado. El canal se inicia cuando se reinicie la aplicación.',
    restartToApply:
      'Los cambios guardados se aplican cuando se reinicie la aplicación.',
    restartToRemove:
      'Eliminado. El canal desaparece cuando se reinicie la aplicación.',
  },
  settings: {
    usedByChannel: 'Canal de notificación {{name}}',
    runtime: {
      groups: {
        delivery: 'Entrega',
        rateLimits: 'Límites de frecuencia',
      },
      maxAttempts: 'Intentos por entrega',
      attemptsUnit: 'intentos',
      retryInterval: 'Tiempo entre intentos',
      secondsUnit: 'segundos',
      jobs: 'Cola de trabajos',
      rateLimits: {
        channelTest: 'Pruebas de canal',
        deliveryRetry: 'Reintentos de entrega',
        kindPreview: 'Vistas previas de plantillas',
        preferencesUpdate: 'Cambios de preferencias',
      },
    },
  },
};

export default esES;
