import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  'push.deviceCount': 'Зарегистрировано: {{total}} · Включено: {{active}}',
  'push.active': 'Enabled',
  'push.paused': 'Paused',
  'push.pause': 'Pause',
  'push.resume': 'Resume',
  'push.title': 'Push-уведомления',
  'push.name': 'Название устройства',
  'push.empty': 'Нет подписанных устройств',
  'push.unavailable':
    'Push не настроен. Попросите администратора настроить VAPID и ключ секретов.',
  'push.current': 'Это устройство',
  'push.more': 'Действия с устройством',
  'push.remove': 'Удалить',
  'push.removeTitle': 'Удалить устройство «{{name}}»?',
  'push.removeHint':
    'Это устройство перестанет получать push-уведомления. Вы сможете снова подписаться с него.',
  'push.cancel': 'Отмена',
  'push.saved': 'Настройки устройства сохранены',
  'push.saving': 'Сохранение настроек устройства',
  'push.testSent': 'Служба push приняла тестовое уведомление.',
  'push.invalid':
    'Браузер вернул неверные данные подписки. Попробуйте подписаться снова.',
  'push.endpoint': 'Сервер не поддерживает службу push этого браузера.',
  'push.owned':
    'Подписка браузера принадлежит другой учётной записи. Удалите её там и подпишитесь снова.',
  'push.browserFailed':
    'Браузер не смог создать подписку. Проверьте настройки уведомлений и подключение к сети.',
  'push.expired':
    'Срок подписки устройства истёк или она удалена. Подпишитесь снова на этом устройстве.',
  'push.testPaused':
    'Возобновите push на этом устройстве перед отправкой теста.',
  'push.testLimited': 'Подождите 30 секунд между тестовыми уведомлениями.',
  'push.testNetwork':
    'Сервер не смог подключиться к службе push. Попросите администратора проверить сеть и прокси Web Push.',
  'push.testGatewayAuth':
    'Служба push отклонила данные сервера. Попросите администратора проверить ключ VAPID.',
  'push.testGatewayLimited':
    'Служба push ограничивает частоту запросов. Попробуйте позже.',
  'push.testGateway':
    'Служба push не смогла принять тестовое уведомление. Попробуйте позже.',
  'push.deviceLimit':
    'Достигнуто максимальное число устройств. Удалите устройство, которым вы больше не пользуетесь, и повторите попытку.',
  'push.failed': 'Не удалось обновить push-уведомления. Повторите попытку.',
  'push.loadingFailed': 'Не удалось загрузить устройства. Повторите попытку.',
  'push.retry': 'Повторить',
  'push.description':
    'Включите push отдельно на каждом устройстве, которое должно его получать. После включения напоминания приходят, даже когда приложение закрыто.',
  'push.subscribe': 'Включить push на этом устройстве',
  'push.test': 'Отправить тест',
  'push.emptyHint':
    'Включите это устройство выше или откройте эту страницу на другом устройстве, чтобы включить его там.',
  'push.nameHint': 'Без имени используется название браузера и системы.',
  'push.subscribed': 'Push на этом устройстве включён.',
  'push.removed': 'Устройство удалено',
  'push.subscribedAt': 'Подписано {{date}}',
  'push.emptyBlocked':
    'Разрешите уведомления, и вы сможете включить push на этом устройстве.',
  'push.recheck': 'Проверить снова',
  'push.blocked.unconfigured.title': 'Push не настроен',
  'push.blocked.unconfigured.hint':
    'Попросите администратора настроить канал push для браузера (VAPID и ключи) в config.yml.',
  'push.blocked.unsupported.title': 'Этот браузер не может получать push',
  'push.blocked.unsupported.hint':
    'Для push нужны HTTPS и браузер с поддержкой Web Push. Откройте эту страницу по HTTPS в современном браузере.',
  'push.blocked.ios.title': 'Сначала добавьте приложение на экран «Домой»',
  'push.blocked.ios.hint':
    'На iPhone или iPad (iOS 16.4 и новее) откройте меню «Поделиться» в Safari, выберите «На экран „Домой“», откройте приложение с его значка и включите push.',
  'push.blocked.denied.title': 'Этот браузер блокирует уведомления',
  'push.blocked.denied.hint':
    'Разрешите уведомления в настройках сайта в браузере и перезагрузите страницу. На iPhone или iPad сначала добавьте приложение на экран «Домой» и откройте его оттуда.',
  'push.status.unavailable': 'Недоступно',
  'push.status.unavailableDetail': 'Администратор не настроил push',
  'push.status.denied': 'Этот браузер блокирует уведомления',
  'push.status.unsupported': 'Этот браузер не поддерживает push',
  'push.status.otherDevices': 'Другие устройства продолжают получать',
  'push.status.active': 'Включено устройств: {{n}}',
  'push.status.none': 'Нет включённых устройств',
  'push.status.thisDevice': 'Включая это устройство',
  'push.status.notThisDevice': 'На этом устройстве выключено',
  'push.status.notOnThisBrowser': 'Не в этом браузере',
  'channelType.title': 'Push в браузере',
  'channelType.testHint':
    'Отправляет тестовое уведомление в браузеры, где вы включили push. Сначала включите его в Личных настройках › Уведомления.',
};

export default ruRU;
