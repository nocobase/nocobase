import accessEsES from '../../shared/locales/access.es-ES.js';
import notificationsEsES from '../../shared/locales/notifications.es-ES.js';
import type { ApprovalFlowsResource } from './en-US.js';

const esES: ApprovalFlowsResource = {
  ...accessEsES,
  ...notificationsEsES,
  validation: {
    MAX_LENGTH: 'Introduzca como máximo {{limit}} caracteres.',
    MIN_LENGTH: 'Introduzca al menos {{limit}} caracteres.',
    MAXIMUM: 'Introduzca un valor no mayor que {{limit}}.',
    MINIMUM: 'Introduzca un valor no menor que {{limit}}.',
    EXCLUSIVE_MAXIMUM: 'Introduzca un valor menor que {{limit}}.',
    EXCLUSIVE_MINIMUM: 'Introduzca un valor mayor que {{limit}}.',
    MAX_ITEMS: 'Elija como máximo {{limit}} elementos.',
    MIN_ITEMS: 'Elija al menos {{limit}} elementos.',
    PATTERN: 'El valor no tiene el formato esperado.',
    ENUM: 'Elija una de las opciones disponibles.',
    TYPE: 'El valor no es del tipo esperado.',
    REQUIRED: 'Este campo es obligatorio.',
    INVALID: 'Introduzca un valor válido.',
    FIELD_OUT_OF_SCOPE: 'Selecciona una persona activa del ámbito permitido.',
    UNAVAILABLE:
      'El registro relacionado no está disponible o no tiene permiso para verlo.',
    NOT_WRITABLE: 'Este campo no se puede cambiar aquí.',
    COLUMNS_UNREADABLE:
      'No tiene permiso para leer todas las columnas que necesita este campo.',
  },
};

export default esES;
