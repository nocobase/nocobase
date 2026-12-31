import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesEsES from '../../shared/locales/pages.es-ES.js';

const esES: LocaleResource<typeof enUS> = {
  access: pagesEsES.access,
  errors: {
    originalNotFound:
      'El mensaje original ya no está disponible en el proveedor de correo.',
    originalTooLarge:
      'El mensaje original supera el límite de descarga de 40 MiB.',
    operationUnsupported: 'Esta operación de correo no está disponible.',
    connectionAuthenticationFailed:
      'Falló la autenticación {{protocol}}. Compruebe el usuario y la contraseña o contraseña de aplicación.',
    connectionHostNotFound:
      'No se pudo resolver el host {{protocol}}. Compruebe el nombre del servidor.',
    connectionConnectionRefused:
      'Se rechazó la conexión {{protocol}}. Compruebe el host, el puerto y la disponibilidad del servidor.',
    connectionConnectionTimeout:
      'La conexión {{protocol}} agotó el tiempo de espera. Compruebe el servidor y la red.',
    connectionCertificateInvalid:
      'Falló la validación del certificado {{protocol}}. Compruebe el certificado y el nombre del host.',
    connectionTlsFailed:
      'Falló la negociación TLS de {{protocol}}. Compruebe SSL/STARTTLS y el puerto.',
    connectionConnectionFailed:
      'Falló la conexión {{protocol}}. Compruebe el servidor y la red.',
    connectionHostNotAllowed:
      'La dirección del servidor {{protocol}} no está permitida. Use la dirección pública del servidor del proveedor de correo.',
    connectionConnectionLost:
      'Se perdió la conexión {{protocol}}. Inténtelo de nuevo.',

    imapMoveLocationChanged:
      'La carpeta o copia seleccionada ha cambiado. Sincronice el buzón y vuelva a abrir la carpeta de origen.',
    imapMoveNotWritable:
      'La carpeta seleccionada no permite esta operación. Revise los permisos del buzón.',
    imapMoveSourceRequired:
      'Abra la carpeta de origen antes de mover o eliminar este mensaje.',
    imapMoveUnsupported:
      'Este servidor no puede mover mensajes de forma segura. Use su cliente de correo.',
    imapTrashNotFound:
      'Esta cuenta no tiene papelera. Use su cliente de correo.',
    imapMoveOutcomeUnknown:
      'El movimiento está incompleto o su resultado es desconocido. Compruebe el buzón antes de volver a intentarlo.',
    invalidRecipient:
      'Corrija las direcciones de correo electrónico y los nombres para mostrar de los destinatarios antes de enviar.',
    accessDenied: 'Se requiere acceso al correo.',
    idempotencyConflict:
      'La clave de idempotencia ya está asociada con otra solicitud.',
    invalidRequest: 'La ​​solicitud de correo no es válida.',
    accountCredentialsInvalid:
      'Error en la autenticación del buzón. Verifique su nombre de inicio de sesión y contraseña o código de autorización, y confirme que IMAP/SMTP esté habilitado. Gmail y otros servicios pueden requerir una contraseña de aplicación.',
    requestFailed: 'No se pudo completar la solicitud de correo.',
    providerRateLimited:
      'El servicio de correo está recibiendo demasiadas solicitudes. Vuelve a intentarlo más tarde.',
    providerUnavailable:
      'No se pudo comunicar con el servicio de correo. Vuelve a intentarlo más tarde.',
    reauthorizationRequired:
      'Esta cuenta de correo debe volver a conectarse antes de poder usarse.',
    syncRunNotFound: 'No se encontró la ejecución de sincronización de correo.',
    forwardAttachmentUnavailable:
      'No se pudo descargar un archivo adjunto. Revise el mensaje original e inténtelo de nuevo.',
    attachmentsTooLarge:
      'Los archivos adjuntos no deben superar los 25 MB en total.',
    messageNotFound: 'No se encontró el mensaje de correo.',
    authorizationStateRequired: 'Se requiere estado de autorización de correo.',
    settingsChanged:
      'Otra persona acaba de cambiar la configuración. Actualiza e inténtalo de nuevo.',
    settingsStoreDisabled:
      'Esta aplicación no tiene almacén de configuración, por lo que sus ajustes solo se pueden cambiar en config.yml.',
    settingsSecretKeys:
      'Define secrets.keys en config.yml antes de guardar un secreto aquí.',
    settingsRejected:
      'La configuración no aceptó estos ajustes. Revisa los valores e inténtalo de nuevo.',
    providerNameTaken: 'Este nombre ya está en uso.',
    providerInUse: 'Todavía hay cuentas conectadas a través de este proveedor.',
    providerNotDeletable:
      'Este proveedor forma parte del despliegue y solo se puede desactivar.',
    providerNotFound: 'Este proveedor ya no existe.',
  },
};

export default esES;
