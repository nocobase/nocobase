import type { IntegrationsResource } from './en-US.js';

const ruRU: IntegrationsResource = {
  navigation: {
    integrations: 'Интеграции',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: 'Другие',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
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
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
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
    configured: 'Configured',
    notEnabled: 'Not enabled',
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
    saved: 'Saved.',
    savedConnected: 'Сохранено, подключение работает.',
    savedTestFailed: 'Сохранено, но проверка подключения не прошла.',
    savedCapabilitiesMissing:
      'Сохранено и подключено, но некоторым функциям не хватает прав.',
    saveBeforeTest:
      'Есть несохранённые изменения. Сохраните, чтобы проверить их.',
    saveFailed: 'Не удалось сохранить подключение.',
    enabledSaved: 'Включено.',
    disabledSaved: 'Отключено.',
    enableFailed: 'Не удалось включить.',
    disableFailed: 'Не удалось отключить.',
    forbidden: 'У вас нет прав на изменение подключений.',
    invalidSettings: 'Некоторые настройки недопустимы.',
    secretsNotConfigured:
      'На сервере не настроены секретные ключи (SECRETS_KEYS), поэтому учётные данные нельзя сохранить.',
    secretUnavailable:
      'Сохранённые учётные данные нельзя открыть настроенными ключами. Введите их снова.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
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
    mail: 'Mail',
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
    tabFailures_few: '{{count}} сбоев',
    tabFailures_many: '{{count}} сбоев',
    pausedUntil: 'Приостановлено до',
    runs: 'Запуски',
    notFound: 'Этого подключения больше нет.',
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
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
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: 'Отключить {{name}}?',
    description:
      'Сохранённые учётные данные, запуски и входящие вебхуки будут удалены, а платформа снова станет неподключённой. Это действие нельзя отменить.',
    done: 'Отключено.',
    failed: 'Не удалось отключить.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    entriesCount_few: '{{count}}',
    entriesCount_many: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
    connectionsCount_few: '{{count}} connections',
    connectionsCount_many: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

export default ruRU;
