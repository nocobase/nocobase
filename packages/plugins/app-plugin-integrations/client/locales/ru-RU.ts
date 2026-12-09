import type { IntegrationsResource } from './en-US.js';

const ruRU: IntegrationsResource = {
  navigation: {
    integrations: 'Интеграции',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connections: 'Подключения',
    connectionsDescription:
      'Учётные данные, состояние и запуски каждого подключения к внешней платформе',
    connectionDetail: 'Подключение',
    connectIntegration: 'Подключить платформу',
  },
  page: {
    connectHint: 'Заполните учётные данные, чтобы подключить эту платформу.',
    title: 'Подключения',
    description:
      'Каждое подключение к внешней платформе: работает ли оно, последняя ошибка и что было запущено.',
    loading: 'Загрузка подключений…',
    loadFailed: 'Не удалось загрузить подключения.',
    empty:
      'Пока нет платформ для подключения. Когда в приложении зарегистрируют плагин платформы, например Slack или GitHub, он появится здесь.',
    otherGroup: 'Другие',
    purposeSeparator: ' · ',
    integrationMissing: 'Плагин платформы не зарегистрирован',
  },
  actions: {
    connect: 'Подключить',
    retry: 'Повторить',
    testConnection: 'Проверить подключение',
    runs: 'Запуски',
    delete: 'Отключить',
    cancel: 'Отмена',
    close: 'Закрыть',
    manage: 'Управлять',
    view: 'Открыть',
    saveConnection: 'Сохранить подключение',
  },
  columns: {
    name: 'Название',
    account: 'Аккаунт',
    integration: 'Платформа',
    state: 'Состояние',
    lastError: 'Последняя ошибка',
    checkedAt: 'Последняя проверка',
    actions: 'Действия',
  },
  state: {
    notConnected: 'Не подключено',
    disabled: 'Отключено',
    ok: 'Подключено',
    error: 'Ошибка',
    off: 'Не проверено',
    unchecked: 'Не проверено',
    failures: 'Сбоев подряд: {{count}}',
    pausedUntil: 'Приостановлено до {{time}}',
  },
  test: {
    succeeded: 'Подключение работает.',
    failed: 'Проверка подключения не удалась.',
    skipped: 'Выполняется другой запуск; повторите попытку чуть позже.',
    capabilitiesMissing: 'Подключено, но некоторым функциям не хватает прав.',
  },
  form: {
    setupSteps: 'Шаги настройки',
    integration: 'Платформа',
    enabled: 'Включено',
    noForm:
      'Плагин этой платформы не добавляет сюда форму настроек, поэтому можно изменить только то, включено ли подключение.',
    saved: 'Подключение сохранено.',
    savedConnected: 'Сохранено, подключение работает.',
    savedTestFailed: 'Сохранено, но проверка подключения не прошла.',
    savedCapabilitiesMissing:
      'Сохранено и подключено, но некоторым функциям не хватает прав.',
    saveBeforeTest:
      'Есть несохранённые изменения. Сохраните, чтобы проверить их.',
    saveFailed: 'Не удалось сохранить подключение.',
    forbidden: 'У вас нет прав на изменение подключений.',
    invalidSettings: 'Некоторые настройки недопустимы.',
    secretsNotConfigured:
      'На сервере не настроены секретные ключи (SECRETS_KEYS), поэтому учётные данные нельзя сохранить.',
    secretUnavailable:
      'Сохранённые учётные данные нельзя открыть настроенными ключами. Введите их снова.',
  },
  secret: {
    cleared: 'Будет очищено',
    keepPlaceholder: 'Сохранено. Оставьте пустым, чтобы не менять.',
    clear: 'Очистить',
    undoClear: 'Оставить',
    required: 'Обязательное поле.',
    generate: 'Сгенерировать',
    generated:
      'Скопируйте его на платформу до сохранения: после сохранения он больше не показывается.',
  },
  runs: {
    title: 'Запуски: {{name}}',
    description: 'Последние синхронизации и загрузки, хранятся 30 дней.',
    loadFailed: 'Не удалось загрузить запуски.',
    empty: 'Запусков пока не было.',
    total: 'Всего: {{total}}',
    pageOf: 'Страница {{page}} из {{pageCount}}',
    previousPage: 'Предыдущая страница',
    nextPage: 'Следующая страница',
    kind: 'Тип',
    state: 'Состояние',
    startedAt: 'Начало',
    detail: 'Результат',
    states: {
      running: 'Выполняется',
      succeeded: 'Успешно',
      failed: 'Сбой',
      skipped: 'Пропущено',
    },
    kinds: {
      test: 'Проверка',
      sync: 'Синхронизация',
      pull: 'Загрузка',
      templates: 'Шаблоны',
      gateway: 'Постоянное соединение',
    },
    counts: {
      read: 'Прочитано связей: {{value}}',
      lost: 'Потеряно связей: {{value}}, больше не отслеживаются',
      templates: 'Шаблонов: {{value}}',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: 'Чат',
    issues: 'Задачи',
    pullRequests: 'Pull Request',
    code: 'Код',
    notifications: 'Уведомления',
  },
  capabilities: {
    title: 'Функции',
    ok: 'Права есть',
    missing: 'Не хватает прав: {{permissions}}',
    missingUnnamed: 'Учётным данным не хватает нужного права.',
    unverified: 'Не удалось проверить',
    none: 'Ничего не включено.',
    missingTag: 'Не хватает прав',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}}: {{account}}',
    connection: 'Подключение',
    failures: 'Сбоев подряд',
    tabFailures_one: '{{count}} сбой',
    tabFailures_other: '{{count}} сбоев',
    pausedUntil: 'Приостановлено до',
    runs: 'Запуски',
    notFound: 'Этого подключения больше нет.',
    unknownIntegration: 'Плагин для этой платформы не включён.',
  },
  copyField: {
    copy: 'Копировать',
    copied: 'Скопировано.',
    open: 'Открыть',
  },
  webhook: {
    title: 'Webhook',
    addressLater: 'Адрес появится после сохранения подключения.',
    description:
      'Адрес, на который платформа отправляет события. Каждое подписанное событие сохраняется и обрабатывается через несколько секунд, с повторными попытками.',
    loadFailed: 'Не удалось загрузить сведения о Webhook.',
    address: 'Адрес Webhook',
    lastReceivedAt: 'Последнее получение',
    never: 'Никогда',
    pending: 'Ожидают',
    failed: 'Сбой',
    lastError: 'Последний сбой',
  },
  delete: {
    title: 'Отключить {{name}}?',
    description:
      'Сохранённые учётные данные, запуски и входящие вебхуки будут удалены, а платформа снова станет неподключённой. Это действие нельзя отменить.',
    done: 'Отключено.',
    failed: 'Не удалось отключить.',
  },
};

export default ruRU;
