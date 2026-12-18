import type { NotificationServerResource } from './en-US.js';

const ruRU: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Недопустимый шаблон или неизвестная переменная.',
    templateChanged: 'Шаблон изменён. Обновите страницу.',
    logNotFound: 'Журнал уведомления не найден.',
    kindNotFound: 'Шаблон уведомления не найден.',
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
      'Канал «{{name}}» отключён или не смог запуститься. Проверьте его настройки и журнал сервера.',
    deliveryChannelUnavailable:
      'Канал этой доставки отключён или не смог запуститься, поэтому сейчас её нельзя повторить.',
    rateLimited:
      'Слишком много запросов. Повторите попытку через {{retryAfterSeconds}} с.',
    settingsReadOnly: 'Конфигурацию этого приложения нельзя изменить здесь.',
    settingInvalid: '«{{field}}» — недопустимое значение.',
    settingRequired: 'Заполните «{{field}}».',
    channelEntryTaken:
      'Служба отправки «{{name}}» уже существует. Выберите другое имя.',
    channelEntryInUse:
      '«{{entry}}» ещё используется: {{users}}, поэтому канал нельзя удалить. Сначала переключите их на другую службу отправки.',
    channelNameTaken: 'Канал «{{name}}» уже существует.',
    channelNotDeletable:
      'Канал «{{name}}» задан в config.yml или коде приложения, поэтому его можно только отключить.',
    settingsChanged:
      'Настройки изменились после открытия. Загружены последние значения; проверьте их и сохраните снова.',
    settingsStoreDisabled:
      'Сохранение настроек здесь отключено для этого приложения.',
    settingsSecretsUnavailable:
      'Это значение нельзя сохранить здесь: приложение пока не может хранить секреты. Задайте его в config.yml или переменной окружения.',
    settingsLocked:
      'Это значение задано в config.yml или переменной окружения, поэтому его нельзя изменить здесь.',
    settingsRejected: 'Не удалось сохранить настройки.',
  },
  audit: {
    updateKindTemplate: 'Изменить текст шаблона уведомления',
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
    configure: 'Настройка',
  },
  channelIssues: {
    unknownType:
      'Ни один установленный плагин не предоставляет этот тип канала. Установите нужный плагин или исправьте тип.',
    startFailed:
      'Канал не смог запуститься с текущей конфигурацией. Проверьте его настройки и журнал сервера.',
    restartToStart: 'Сохранено. Канал заработает после перезапуска приложения.',
    restartToApply:
      'Сохранённые изменения вступят в силу после перезапуска приложения.',
    restartToRemove: 'Удалено. Канал исчезнет после перезапуска приложения.',
  },
  settings: {
    usedByChannel: 'Канал уведомлений {{name}}',
    runtime: {
      groups: {
        delivery: 'Доставка',
        rateLimits: 'Ограничения частоты',
      },
      maxAttempts: 'Попыток на доставку',
      attemptsUnit: 'попыток',
      retryInterval: 'Интервал между попытками',
      secondsUnit: 'секунд',
      jobs: 'Очередь задач',
      rateLimits: {
        channelTest: 'Тесты каналов',
        deliveryRetry: 'Повторы доставки',
        kindPreview: 'Предпросмотр шаблонов',
        preferencesUpdate: 'Изменения настроек',
      },
    },
  },
};

export default ruRU;
