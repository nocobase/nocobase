import auditLabels from '../../locales/ru-RU.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'ru-RU', {
    rules: {
      restored: 'Правило восстановлено',
      allowed: 'разрешено',
      notAllowed: 'не разрешено',
      sourceLabel: 'Источник:',
      source: {
        default: 'По умолчанию',
        config: 'config.yml',
        environment: 'Переменная окружения',
        store: 'Сохранено здесь',
        code: 'Код приложения',
      },
      reason: {
        environment: 'Чтобы изменить это правило, измените {{name}}.',
        locked: 'Заблокировано развертыванием (config.locked).',
        notWritable: 'Задано развертыванием; измените его в config.yml.',
      },
      restoreConfig: 'Восстановить значение из config.yml ({{value}})',
      restoreDefault: 'Восстановить значение по умолчанию ({{value}})',
      storeDisabled:
        'Это приложение не сохраняет настройки во время работы (config.store.type: none). Измените правила в config.yml или в переменных окружения API_KEYS_* и перезапустите приложение.',
      shadowed:
        'Сохранено, но действующее значение задает переменная окружения: {{names}}.',
      errors: {
        conflict:
          'Кто-то другой изменил настройки раньше. Загружены актуальные правила; проверьте их и сохраните снова.',
        conflictPending:
          'Кто-то другой изменил настройки раньше, а этот сервер еще не загрузил изменение. Ваши правки сохранены в форме; повторите сохранение чуть позже.',
        readOnly: 'Это приложение не может сохранять правила во время работы.',
        locked: 'Развертывание блокирует измененное вами правило.',
        invalid:
          'Значение правила вне допустимого диапазона. Проверьте значения и сохраните снова.',
        forbidden: 'У вас нет прав на изменение правил.',
        failed: 'Не удалось сохранить правила.',
      },
      leave: {
        title: 'Отменить несохраненные изменения?',
        description: 'Ваши изменения правил ключей не сохранены.',
        keep: 'Продолжить редактирование',
        discard: 'Отменить изменения',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
