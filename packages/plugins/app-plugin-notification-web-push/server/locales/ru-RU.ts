import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  testNotification: 'Тестовое уведомление',
  'issues.unconfigured':
    'Закрытый ключ VAPID не задан, поэтому push-уведомления не отправляются. Задайте постоянный ключ в WEB_PUSH_PRIVATE_KEY (push.privateKey) и перезапустите.',
  'issues.keyStore':
    'Хранилище секретов не готово, поэтому подписки браузеров нельзя сохранить или прочитать. Задайте SECRETS_KEYS (secrets.keys) и перезапустите.',
  'summary.privateKey': 'Закрытый ключ VAPID',
  'summary.keyStore': 'Шифрование подписок',
  'summary.contact': 'Контакт',
  'summary.proxy': 'Прокси',
  'issues.placeholderContact':
    'Контакт push всё ещё указывает на example.com. Задайте в WEB_PUSH_CONTACT (push.contact) адрес mailto: или URL https://, который вы читаете.',
};

export default ruRU;
