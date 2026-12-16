import type { NotificationServerResource } from './en-US.js';

const ruRU: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Недопустимый шаблон или неизвестная переменная.',
    templateChanged: 'Шаблон изменён. Обновите страницу.',
    logNotFound: 'Журнал уведомления не найден.',
    kindNotFound: 'Тип уведомления не найден.',
    channelNotFound: 'Нет включённого канала уведомлений с именем «{{name}}».',
    channelTestUnsupported:
      'Канал «{{name}}» не может отправить тестовое сообщение.',
    channelNoRecipient: 'У канала «{{name}}» нет вашего адреса или устройства.',
    deliveryNotFound: 'Доставка не найдена.',
    deliveryNotRetryable:
      'Эту доставку нельзя повторить: повторить можно только неудачную доставку, канал которой не менялся.',
    retryReasonRequired: 'Укажите причину повтора.',
    preferenceUnknown: 'У этого уведомления нет такого канала.',
    preferenceRequired:
      'Это уведомление всегда отправляется по этому каналу; его нельзя отключить.',
    channelUnavailable:
      'Канал «{{name}}» отключён или не смог запуститься. Проверьте его настройки в config.yml и журнал сервера.',
    deliveryChannelUnavailable:
      'Канал этой доставки отключён или не смог запуститься, поэтому сейчас её нельзя повторить.',
    rateLimited:
      'Слишком много запросов. Повторите попытку через {{retryAfterSeconds}} с.',
  },
  audit: {
    updateKindTemplate: 'Изменить текст типа уведомления',
  },
  test: {
    title: 'Тестовое уведомление',
    body: 'Это тест из раздела «Настройки › Уведомления» для канала «{{channel}}».',
  },
  authorization: {
    section: 'Сообщения',
    title: 'Уведомления',
    read: 'Просмотр',
    manage: 'Управление',
  },
  channelIssues: {
    unknownType:
      'Ни один установленный плагин не предоставляет этот тип канала. Установите нужный плагин или исправьте тип в config.yml.',
    startFailed:
      'Канал не удалось запустить с текущей конфигурацией. Проверьте его настройки в config.yml и журнал сервера.',
  },
};

export default ruRU;
