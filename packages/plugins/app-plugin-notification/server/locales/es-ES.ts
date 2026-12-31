import type { NotificationServerResource } from './en-US.js';

const esES: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Plantilla no válida o variable desconocida.',
    templateChanged: 'La plantilla ha cambiado. Recárgala antes de guardar.',
    logNotFound: 'No se encontró el registro de notificación.',
    kindNotFound: 'No se encontró la plantilla de notificación.',
    channelNotFound:
      'No hay ningún canal de notificación activado llamado «{{name}}».',
    channelTestUnsupported:
      'El canal «{{name}}» no puede enviar un mensaje de prueba.',
    channelNoRecipient:
      'El canal «{{name}}» no tiene una dirección ni un dispositivo tuyo.',
    deliveryNotFound: 'No se encontró el envío.',
    deliveryNotRetryable:
      'Este envío no se puede reintentar: solo se puede reintentar un envío fallido cuyo canal no haya cambiado.',
    retryReasonRequired: 'Indica el motivo del reintento.',
    preferenceUnknown: 'Esta notificación no tiene ese canal.',
    preferenceRequired:
      'Esta notificación siempre se envía por este canal; no se puede desactivar.',
    channelUnavailable:
      'El canal «{{name}}» está desactivado o no pudo iniciarse. Revisa su configuración y el registro del servidor.',
    deliveryChannelUnavailable:
      'El canal de este envío está desactivado o no pudo iniciarse, así que ahora no se puede reintentar.',
    rateLimited:
      'Demasiadas solicitudes. Inténtalo de nuevo en {{retryAfterSeconds}} segundos.',
    settingsReadOnly:
      'La configuración de esta aplicación no se puede cambiar aquí.',
    settingInvalid: '«{{field}}» no es un valor válido.',
    settingRequired: 'Rellena «{{field}}».',
    channelEntryTaken:
      'Ya existe un servicio de envío llamado «{{name}}». Elige otro nombre.',
    channelEntryInUse:
      '«{{entry}}» sigue en uso por: {{users}}. Por eso no se puede eliminar el canal. Cambia primero su configuración a otro servicio de envío.',
    channelNameTaken: 'Ya existe un canal llamado «{{name}}».',
    channelNotDeletable:
      'El canal «{{name}}» procede de config.yml o del código de la aplicación, así que solo se puede desactivar.',
    smtpConfigLoadFailed:
      'No se pudo cargar la configuración actual. Por ahora no se puede cambiar el servidor de correo. Revise los registros del servidor, corrija la configuración y vuelva a intentarlo.',
    settingsChanged:
      'La configuración ha cambiado desde que la abriste. Se cargaron los valores más recientes; revísalos y vuelve a guardar.',
    settingsStoreDisabled:
      'En esta aplicación no se puede guardar la configuración desde aquí.',
    settingsSecretsUnavailable:
      'Este valor no se puede guardar aquí porque la aplicación aún no puede almacenar secretos. Defínelo en config.yml o en una variable de entorno.',
    settingsLocked:
      'Este valor lo define config.yml o una variable de entorno, así que no se puede cambiar aquí.',
    settingsRejected: 'No se pudo guardar la configuración.',
  },
  audit: {
    previewTemplate: 'Previsualizar una plantilla de notificación',
    updateKindTemplate: 'Actualizar el texto de una plantilla de notificación',
    resetTemplate:
      'Restaurar el texto integrado de una plantilla de notificación',
  },
  test: {
    title: 'Notificación de prueba',
    body: 'Esta es una notificación de prueba desde Configuración del sistema › Notificaciones para el canal «{{channel}}».',
  },
  authorization: {
    section: 'Mensajes',
    title: 'Notificaciones',
    read: 'Ver',
    manage: 'Gestionar',
    configure: 'Configurar',
  },
  channelIssues: {
    unknownType:
      'Ningún plugin instalado proporciona este tipo de canal. Instala el plugin que lo proporciona o corrige el tipo.',
    startFailed:
      'El canal no pudo iniciarse con su configuración. Revisa sus ajustes y el registro del servidor.',
    restartToStart:
      'Guardado. El canal se iniciará cuando se reinicie la aplicación.',
    restartToApply:
      'Los cambios guardados se aplicarán cuando se reinicie la aplicación.',
    restartToRemove:
      'Eliminado. El canal desaparecerá cuando se reinicie la aplicación.',
  },
  settings: {
    usedByChannel: 'Canal de notificación {{name}}',
    runtime: {
      groups: {
        delivery: 'Envío',
        logs: 'Registro de envíos',
        rateLimits: 'Límites de frecuencia',
      },
      maxAttempts: 'Intentos por envío',
      attemptsUnit: 'intentos',
      retryInterval: 'Tiempo entre intentos',
      secondsUnit: 'segundos',
      jobs: 'Cola de trabajos',
      retentionDays: 'Conservar los registros durante',
      retentionDaysHint:
        'Las notificaciones finalizadas más antiguas se eliminan automáticamente. Escriba 0 para conservarlas siempre.',
      daysUnit: 'días',
      pruneBatchSize: 'Notificaciones eliminadas por lote',
      pruneBatchSizeHint:
        'Reduzca este valor si la limpieza ralentiza la base de datos.',
      rateLimits: {
        channelTest: 'Pruebas de canal',
        deliveryRetry: 'Reintentos de envío',
        kindPreview: 'Vistas previas de plantillas',
        preferencesUpdate: 'Cambios de preferencias',
      },
    },
  },
};

export default esES;
