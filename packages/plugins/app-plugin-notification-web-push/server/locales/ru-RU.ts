import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  testNotification: 'Тестовое уведомление',
  'issues.runtimeLink': 'Настройки работы › Push в браузере',
  'issues.unconfigured':
    'Закрытый ключ VAPID не задан, поэтому push не отправляются. Создайте его в {{link}} или задайте WEB_PUSH_PRIVATE_KEY и перезапустите.',
  'summary.privateKey': 'Закрытый ключ VAPID',
  'summary.contact': 'Контакт',
  'summary.proxy': 'Прокси',
  'settings.title': 'Push в браузере',
  'issues.placeholderContact':
    'Контакт для push всё ещё указывает example.com. В {{link}} укажите адрес mailto: или URL https://, который вы читаете.',
};

export default ruRU;
