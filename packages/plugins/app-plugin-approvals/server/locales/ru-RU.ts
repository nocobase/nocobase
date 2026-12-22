import accessRuRU from '../../shared/locales/access.ru-RU.js';
import notificationsRuRU from '../../shared/locales/notifications.ru-RU.js';
import type { ApprovalFlowsResource } from './en-US.js';

const ruRU: ApprovalFlowsResource = {
  ...accessRuRU,
  ...notificationsRuRU,
  validation: {
    MAX_LENGTH: 'Максимальное число символов: {{limit}}.',
    MIN_LENGTH: 'Минимальное число символов: {{limit}}.',
    MAXIMUM: 'Введите значение не больше {{limit}}.',
    MINIMUM: 'Введите значение не меньше {{limit}}.',
    EXCLUSIVE_MAXIMUM: 'Введите значение меньше {{limit}}.',
    EXCLUSIVE_MINIMUM: 'Введите значение больше {{limit}}.',
    MAX_ITEMS: 'Максимальное число элементов: {{limit}}.',
    MIN_ITEMS: 'Минимальное число элементов: {{limit}}.',
    PATTERN: 'Неверный формат значения.',
    ENUM: 'Выберите один из предложенных вариантов.',
    TYPE: 'Неверный тип значения.',
    REQUIRED: 'Обязательное поле.',
    INVALID: 'Введите допустимое значение.',
    FIELD_OUT_OF_SCOPE: 'Выберите активного пользователя из доступных.',
    UNAVAILABLE:
      'Связанная запись недоступна, или у вас нет права её просматривать.',
    NOT_WRITABLE: 'Здесь это поле изменить нельзя.',
    COLUMNS_UNREADABLE:
      'У вас нет права на просмотр всех столбцов, нужных для этого поля.',
  },
};

export default ruRU;
