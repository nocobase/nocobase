import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  scheduler: {
    reset: {
      title: 'Сброс демоданных',
      description:
        'Проверяет, наступило ли время ежедневного сброса, и восстанавливает демоданные.',
    },
  },
  authorization: {
    title: 'Демоданные',
    read: 'Просмотр',
    manage: 'Создание и очистка',
    configuration: 'Настройки деморежима',
    configure: 'Изменение настроек',
  },
  errors: {
    readOnly: 'Это демоверсия, изменения не сохраняются.',
  },
};

export default ruRU;
