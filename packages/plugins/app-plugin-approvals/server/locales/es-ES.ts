import accessEsES from '../../shared/locales/access.es-ES.js';
import notificationsEsES from '../../shared/locales/notifications.es-ES.js';
import type { ApprovalFlowsResource } from './en-US.js';

const esES: ApprovalFlowsResource = {
  ...accessEsES,
  ...notificationsEsES,
  validation: {
    MAX_LENGTH: 'Introduce como máximo {{limit}} caracteres.',
    MIN_LENGTH: 'Introduce al menos {{limit}} caracteres.',
    MAXIMUM: 'Introduce un valor menor o igual que {{limit}}.',
    MINIMUM: 'Introduce un valor mayor o igual que {{limit}}.',
    EXCLUSIVE_MAXIMUM: 'Introduce un valor menor que {{limit}}.',
    EXCLUSIVE_MINIMUM: 'Introduce un valor mayor que {{limit}}.',
    MAX_ITEMS: 'Elige como máximo {{limit}} elementos.',
    MIN_ITEMS: 'Elige al menos {{limit}} elementos.',
    PATTERN: 'El valor no tiene el formato esperado.',
    ENUM: 'Elige una de las opciones disponibles.',
    TYPE: 'El valor no es del tipo esperado.',
    REQUIRED: 'Este campo es obligatorio.',
    INVALID: 'Introduce un valor válido.',
    FIELD_OUT_OF_SCOPE: 'Selecciona una persona activa del ámbito permitido.',
    UNAVAILABLE:
      'El registro relacionado no está disponible o no tienes permiso para verlo.',
    NOT_WRITABLE: 'Este campo no se puede cambiar aquí.',
    COLUMNS_UNREADABLE:
      'No tienes permiso para leer todas las columnas que necesita este campo.',
  },
};

export default esES;
