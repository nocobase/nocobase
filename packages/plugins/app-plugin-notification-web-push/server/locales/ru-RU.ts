import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  testNotification: 'Тестовое уведомление',
  'issues.unconfigured':
    'Закрытый ключ VAPID не задан, поэтому push не отправляются. Создайте его в Настройки работы › Push в браузере или задайте WEB_PUSH_PRIVATE_KEY и перезапустите.',
  'summary.privateKey': 'Закрытый ключ VAPID',
  'summary.contact': 'Контакт',
  'summary.proxy': 'Прокси',
  'settings.title': 'Push в браузере',
  'settings.privateKeyEffect':
    'Постоянный ключ P-256. После его смены каждому браузеру нужно снова включить push.',
  'settings.contactEffect':
    'Адрес mailto: или URL https://, по которому push-сервисы могут связаться с вами.',
  'issues.placeholderContact':
    'Контакт для push всё ещё указывает example.com. В Настройки работы › Push в браузере укажите адрес mailto: или URL https://, который вы читаете.',
};

export default ruRU;
