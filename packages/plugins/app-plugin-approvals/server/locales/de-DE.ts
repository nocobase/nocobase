import accessDeDE from '../../shared/locales/access.de-DE.js';
import notificationsDeDE from '../../shared/locales/notifications.de-DE.js';
import type { ApprovalFlowsResource } from './en-US.js';

const deDE: ApprovalFlowsResource = {
  ...accessDeDE,
  ...notificationsDeDE,
  validation: {
    MAX_LENGTH: 'Geben Sie höchstens {{limit}} Zeichen ein.',
    MIN_LENGTH: 'Geben Sie mindestens {{limit}} Zeichen ein.',
    MAXIMUM: 'Geben Sie einen Wert von höchstens {{limit}} ein.',
    MINIMUM: 'Geben Sie einen Wert von mindestens {{limit}} ein.',
    EXCLUSIVE_MAXIMUM: 'Geben Sie einen Wert kleiner als {{limit}} ein.',
    EXCLUSIVE_MINIMUM: 'Geben Sie einen Wert größer als {{limit}} ein.',
    MAX_ITEMS: 'Wählen Sie höchstens {{limit}} Einträge.',
    MIN_ITEMS: 'Wählen Sie mindestens {{limit}} Einträge.',
    PATTERN: 'Der Wert hat nicht das erwartete Format.',
    ENUM: 'Wählen Sie eine der verfügbaren Optionen.',
    TYPE: 'Der Wert hat nicht den erwarteten Typ.',
    REQUIRED: 'Dieses Feld ist erforderlich.',
    INVALID: 'Geben Sie einen gültigen Wert ein.',
    FIELD_OUT_OF_SCOPE:
      'Wählen Sie eine aktive Person im zulässigen Bereich aus.',
    UNAVAILABLE:
      'Der verknüpfte Datensatz ist nicht verfügbar oder Sie dürfen ihn nicht lesen.',
    NOT_WRITABLE: 'Dieses Feld kann hier nicht geändert werden.',
    COLUMNS_UNREADABLE:
      'Sie dürfen nicht alle Spalten lesen, die dieses Feld benötigt.',
  },
};

export default deDE;
