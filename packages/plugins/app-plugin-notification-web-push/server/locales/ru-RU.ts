import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  testNotification: 'Тестовое уведомление',
  'issues.runtimeLink': 'Параметры отправки › Push в браузере',
  'issues.unconfigured':
    'Закрытый ключ VAPID не задан, поэтому push-уведомления не отправляются. Создайте его в разделе «{{link}}» или задайте WEB_PUSH_PRIVATE_KEY и перезапустите приложение.',
  'summary.privateKey': 'Закрытый ключ VAPID',
  'summary.contact': 'Контакт',
  'summary.proxy': 'Прокси',
  'settings.title': 'Push в браузере',
  'issues.placeholderContact':
    'В контакте для push всё ещё указан example.com. В разделе «{{link}}» укажите действующий адрес mailto: или URL https:// для обратной связи.',
};

export default ruRU;
