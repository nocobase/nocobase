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
  'errors.expired.summary': 'Срок push-подписки этого браузера истёк',
  'errors.expired.action':
    'Попросите получателя открыть это приложение в том браузере и снова включить уведомления браузера.',
  'errors.deviceOff.summary':
    'Уведомления браузера на этом устройстве приостановлены или удалены',
  'errors.deviceOff.action':
    'Попросите получателя снова включить уведомления браузера в своих настройках уведомлений.',
  'errors.keyChanged.summary': 'Этот браузер подписался до смены push-ключа',
  'errors.keyChanged.action':
    'Попросите получателя один раз открыть это приложение в том браузере: подписка обновится.',
  'errors.notConfigured.summary':
    'Для push-уведомлений браузера не задан закрытый ключ VAPID',
  'errors.notConfigured.action':
    'Создайте закрытый ключ VAPID в разделе «Параметры отправки», затем попросите получателей включить уведомления браузера.',
  'errors.authRejected.summary': 'Push-сервис отклонил ключ VAPID или контакт',
  'errors.authRejected.action':
    'Проверьте закрытый ключ VAPID и укажите в качестве контакта адрес mailto: или URL https://, за которым вы следите.',
  'errors.rateLimited.summary': 'Push-сервис ограничил частоту отправки',
  'errors.rateLimited.action':
    'Подождите перед повтором и отправляйте меньше уведомлений на одно устройство.',
  'errors.contentInvalid.summary':
    'Push-сервис не принял содержимое или ссылку',
  'errors.contentInvalid.action':
    'Сократите уведомление и проверьте, что ссылка открывает страницу этого приложения.',
  'errors.unreachable.summary': 'Не удалось подключиться к push-сервису',
  'errors.unreachable.action':
    'Проверьте, что сервер может подключиться к push-сервису браузера по HTTPS. Если нужен прокси, задайте WEB_PUSH_PROXY_URL.',
  'errors.rejected.summary': 'Push-сервис не принял уведомление',
  'errors.rejected.action':
    'Повторите позже. Если ошибка повторяется, попросите получателя выключить и снова включить уведомления браузера.',
};

export default ruRU;
