import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  templates: {
    inheritHint: 'Очистите поле, чтобы вернуть встроенный текст.',
    messageTitle: 'Заголовок',
    messageBody: 'Текст',
    save: 'Сохранить',
    invalidTemplate: 'Недопустимый шаблон или неизвестная переменная.',
    templateChanged: 'Шаблон изменён. Обновите страницу.',
    title: 'Шаблоны уведомлений',
    coverage:
      'Уведомления, которые система отправляет сама, и их содержимое. Отправленные напрямую процессами или своим кодом не показаны.',
    filters: 'Фильтр шаблонов',
    search: 'Поиск шаблонов',
    category: 'Категория',
    channel: 'Канал',
    all: 'Все',
    details: 'Сведения о шаблоне',
    close: 'Закрыть',
    providedBy: 'Предоставлено: {{name}}',
    trigger: 'Когда отправляется',
    recipients: 'Кто получает',
    businessRule: 'Условия отправки',
    languagePolicy: 'Язык',
    combined:
      'Одно сообщение содержит все языки ({{languages}}). Все получатели получают одинаковое содержание.',
    singleLocale: 'Отправляется только на языке: {{language}}.',
    status: 'Каналы отправки',
    statusHelp:
      'Политику каналов задаёт плагин, здесь она только для чтения. «Настроено» значит лишь, что в config.yml есть включённый канал, а не что доставка пройдёт.',
    configured: 'Настроен',
    unconfigured: 'Не настроен',
    enabled: 'Вкл.',
    disabled: 'Выкл.',
    variables: 'Переменные',
    variablesHelp:
      'Заполнители, которые при отправке уведомления заменяются реальными значениями.',
    language: 'Язык',
    synthetic: 'Использует вымышленные данные и ничего не отправляет.',
    preview: 'Предпросмотр',
    technical: 'Технические сведения',
    templateId: 'ID шаблона',
    package: 'Пакет',
    channelTypes: {
      inApp: 'Сообщение в приложении',
      email: 'Электронная почта',
    },
    loading: 'Загрузка…',
    failed: 'Не удалось загрузить шаблоны.',
    forbidden: 'У вас нет прав на просмотр шаблонов уведомлений.',
    notFound: 'Этот шаблон больше не существует.',
    retry: 'Повторить',
    empty: 'Шаблонов уведомлений пока нет.',
    noResults: 'Нет шаблонов, подходящих под эти фильтры.',
    allCategories: 'Все категории',
    allChannels: 'Все каналы',
    builtIn: 'Используется встроенный текст',
    customized: 'Используется свой текст',
    discard: 'Отменить изменения',
    discardOnClose: 'При закрытии изменения текста будут потеряны.',
    discardOnChannel:
      'При смене канала несохранённые изменения будут потеряны.',
    discardOnLanguage:
      'При смене языка несохранённые изменения будут потеряны.',
    discardTitle: 'Отменить несохранённые изменения?',
    editForbidden: 'Для изменения текста нужно право управления.',
    insertVariable: 'Вставить переменную:',
    keepEditing: 'Продолжить',
    kind: 'Тип уведомления',
    noChannel: 'Нет канала',
    notEditable: 'Текст этого типа задаётся кодом плагина и здесь не меняется.',
    reload: 'Обновить',
    restore: 'Вернуть встроенный текст',
    restoreDescription:
      'Свой заголовок и текст на языке «{{language}}» будут удалены, снова будет использоваться встроенный текст.',
    restoreTitle: 'Вернуть встроенный текст?',
    restored: 'Встроенный текст восстановлен.',
    saveFailed: 'Не удалось сохранить текст.',
    saved: 'Текст сохранён.',
    text: 'Текст',
    unknownVariables:
      'Неизвестные переменные {{variables}}. Исправьте перед сохранением.',
    unsaved: 'Есть несохранённые изменения',
  },
  logs: {
    deliveryOperations: 'Операции доставки',
    recipeDescription:
      'Отслеживайте каждую передачу в канал и каждую попытку провайдера.',
    redacted: 'Тексты сообщений, получатели и токены аренды скрыты.',
    providerAttempts: 'Попытки провайдера',
    eyebrow: 'Уведомления',
    title: 'Журналы уведомлений',
    description:
      'Отслеживайте доставку уведомлений и каждую попытку провайдера. Тексты сообщений, получатели и токены аренды скрыты.',
    refreshing: 'Обновление…',
    refresh: 'Обновить',
    deliveriesShown: 'Показано доставок',
    needAttention: 'Требуют внимания',
    unavailable: 'Журналы недоступны',
    recent: 'Последние уведомления',
    loading: 'Загрузка истории доставки…',
    emptyTitle: 'Доставок пока нет',
    emptyDescription:
      'Записи о доставке появятся здесь после отправки уведомлений.',
    expand: 'Развернуть уведомление',
    collapse: 'Свернуть уведомление',
    noDeliveries: 'Доставки не записаны.',
    noAttempts: 'Попытки не записаны.',
    columns: {
      source: 'Источник',
      notificationId: 'ID уведомления',
      status: 'Статус',
      deliveries: 'Доставки',
      created: 'Создано',
      channel: 'Канал',
      provider: 'Провайдер',
      attempts: 'Попытки',
      updated: 'Обновлено',
    },
  },
  status: {
    pending: 'ожидает',
    processing: 'обрабатывается',
    completed: 'завершено',
    partial: 'частично',
    failed: 'ошибка',
    unknown: 'неизвестно',
    preparing: 'подготовка',
    submitting: 'отправка',
    retrying: 'повтор',
    accepted: 'принято',
  },
  errors: {
    requestFailed: 'Ошибка запроса уведомления.',
    inAppRecipientNotFound:
      'Получатель уведомления в приложении не существует.',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Уведомления',
    notificationsDescription:
      'Channels, notification kinds and the delivery log.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Сообщения',
    title: 'Уведомления',
    read: 'Просмотр',
    manage: 'Управление',
  },
  settings: {
    title: 'Уведомления',
    description:
      'The channels notifications go out on, the kinds the system sends, and every delivery. Channels are set in config.yml.',
    tabs: {
      channels: 'Channels',
      kinds: 'Notification kinds',
      deliveries: 'Delivery log',
    },
    loading: 'Loading…',
    retryLoad: 'Retry',
    errors: {
      unauthorized: 'Сеанс истёк. Войдите снова, чтобы продолжить.',
      network:
        'Не удаётся связаться с сервером. Проверьте подключение и повторите попытку.',
      forbidden: 'You do not have permission to view notification settings.',
      notFound: 'This item no longer exists.',
      failed: 'Could not load. Check your connection and retry.',
    },
    failedBadge: '{{count}} сбоев',
    refresh: 'Обновить',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'Как добавить или изменить канал',
    promptTitle: 'Запрос для агента разработки',
    copied: 'Prompt copied.',
    manualCopy: 'Не удалось скопировать. Выделите текст и скопируйте вручную.',
    agentPrompt:
      'Настройте канал уведомлений «{{type}}» в этом приложении NocoBase. Сначала убедитесь, что предоставляющий его плагин зарегистрирован, затем задайте {{fields}} через конфигурацию приложения. Явно сопоставьте секреты с переменными окружения развертывания и не храните учётные данные в репозитории. Затем перечислите изменённые файлы и нужные переменные окружения и объясните, как перезапустить, как проверить и кому придёт тестовое сообщение.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary: 'За последние 24 часа не удалось отправить: {{count}}.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: 'Повторы',
    },
    title: 'Channels',
    failing:
      'Failed deliveries on {{channel}} in the last 24 hours: {{count}}.',
    showFailures: 'Показать сбои',
    empty:
      'No channels are configured. Add one under notification.channels in config.yml.',
    columns: {
      name: 'Channel',
      type: 'Type and configuration',
      contributor: 'Provided by',
      last24h: 'Last 24 hours',
    },
    reachesUsers: 'Reaches users',
    groupOnly: 'Group or address only',
    disabled: 'Disabled',
    failedCount: '{{count}} failed',
    acceptedCount: '{{count}} accepted',
    test: 'Test',
    fromConfig: 'From config.yml',
    fromDefault: 'Default',
    delivery: {
      title: 'Delivery',
      retry: 'Retries',
      noRetry: 'Повтор доставки: без повторов после сбоя',
      retryValue:
        'Повтор доставки: до {{count}} попыток после сбоя, каждые {{seconds}} с',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Добавьте канал в notification.channels в config.yml и перезапустите приложение. Показаны только типы каналов установленных плагинов; храните секреты в переменных окружения.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent: 'Тест принят · запись {{id}}. Счётчики за 24 часа обновлены.',
    testFailed: 'The test could not be sent.',
    acceptedLabel: '· принято',
    attention: 'Требует внимания',
    builtinBadge: 'Встроенный',
    config: {
      audience: 'Получатели',
      description:
        'Из notification.channels.{{name}} в config.yml, только чтение. Изменения вступают в силу после перезапуска.',
      disabled: 'Отключён (enabled: false)',
      enabled: 'Включён',
      howToChange: 'Как изменить',
      name: 'Имя канала',
      secretHint:
        'Для секретов показано только, заданы ли они, без содержимого.',
      set: 'Задано',
      settings: 'Настройки',
      status: 'Статус',
      type: 'Тип',
      unset: 'Не задано',
    },
    configured: 'Настроенные каналы',
    configuredHint:
      'Из notification.channels в config.yml; изменения вступают в силу после перезапуска',
    copy: 'Копировать',
    emptyHint:
      'Почта, групповые боты, SMS и браузерные push-уведомления добавляются в notification.channels в config.yml и появляются здесь после перезапуска.',
    emptyTitle: 'Других каналов пока нет',
    howToAdd: 'Как добавить канал',
    noFailures: 'Без сбоев',
    pendingCount: 'Ожидают или повторяются {{count}}',
    showDeliveries: 'Открыть журнал отправки',
    testDisabled: 'Канал отключён в config.yml.',
    testSending: 'Отправка…',
    testToEmail:
      'Отправляет одно тестовое письмо только на адрес вашей учётной записи. Оно появится в журнале отправки.',
    testToInbox:
      'Отправляет одно тестовое сообщение во ваш собственный внутренний ящик. Оно появится в журнале отправки.',
    testToPhone:
      'Отправляет одно тестовое SMS только на ваш подтверждённый номер. Оно появится в журнале отправки.',
    testUnsupported: 'Этот тип канала не поддерживает тест.',
    unknownCount: 'Результат неизвестен {{count}}',
    viewConfig: 'Показать настройки: {{channel}}',
    yamlCopied: 'Пример конфигурации скопирован.',
    yamlTitle: 'Пример config.yml',
  },
  kinds: {
    policies: {
      sender: 'По выбору отправителя',
      required: 'Всегда',
      on: 'On by default',
      off: 'Off by default',
    },
    adjustable: 'People can change: {{channels}}',
    notAdjustable: 'People cannot change it',
    sentDirectly: 'Sent directly to configured channels',
    sentLast7Days: 'Sent {{count}} in 7 days',
    policyTitle: 'Channel policy',
    personCanChange: 'each person can change it',
    adjustableShort: 'Можно изменить',
    notAdjustableShort: 'Нельзя изменить',
    policyHint:
      'Всегда: отключить нельзя. Вкл. или выкл. по умолчанию: можно изменить в Личные настройки › Уведомления. Политику каналов задаёт плагин, регистрирующий тип.',
    senderSelects:
      'Отправитель выбирает каналы и отправляет напрямую в настроенные',
  },
  channelTypes: {
    'in-app': 'In-app messages',
    email: 'Email',
    'web-push': 'Browser push',
    sms: 'SMS',
    im: 'Group chat',
  },
  deliveries: {
    filters: 'Filter deliveries',
    outcome: 'Result',
    all: 'All',
    outcomes: {
      failed: 'Failed',
      retrying: 'Retrying',
      unknown: 'Result unknown',
      pending: 'Pending',
      accepted: 'Accepted',
    },
    channel: 'Channel',
    kind: 'Notification kind',
    time: 'Time',
    ranges: {
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      all: 'All time',
    },
    search: 'Получатель, ID уведомления или источника (точно)',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Попытки',
    },
    directSend: 'Direct send',
    empty: 'No deliveries match these filters.',
    details: 'Delivery details',
    source: 'Source',
    idempotencyKey: 'Idempotency key',
    nextRun: 'Next attempt',
    lastError: 'Last error',
    unknownHint:
      'The provider did not confirm the result. It may have been delivered; retrying could send it twice.',
    attempts: 'Attempts',
    attempt: 'Attempt {{sequence}}',
    noAttempts: 'No attempts yet.',
    audits: 'Retry audit',
    retry: 'Retry',
    retryHint: 'Only failed deliveries can be retried.',
    retryTitle: 'Retry delivery',
    retryDescription:
      'Sends this delivery again on {{channel}}. The reason is kept in the retry audit.',
    reason: 'Reason',
    retryFailed: 'The delivery could not be retried.',
    allChannels: 'Все каналы',
    allKinds: 'Все типы уведомлений',
    clearFilters: 'Сбросить фильтры',
    clearSearch: 'Очистить поиск',
    copied: 'Скопировано.',
    copy: 'Копировать {{value}}',
    deliveryId: 'ID доставки',
    notificationId: 'ID уведомления',
    emptyHint: 'Доставки появятся здесь после отправки уведомлений.',
    emptyTitle: 'Доставок пока нет',
    noResults: 'Нет доставок, подходящих под фильтры.',
    reasonPlaceholder: 'Например: обновлён пароль SMTP',
    recipientLabel: 'кому',
    retried: 'Доставка отправлена повторно.',
    total: 'Всего: {{count}}',
  },
  preferences: {
    title: 'Уведомления',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
    methods: {
      title: 'Как вы получаете уведомления',
      inApp: 'Включено',
      inAppDetail: 'Колокольчик в верхней панели и страница входящих',
      noEmail: 'Нет адреса эл. почты',
      emailDetail: 'Почта учётной записи',
    },
    tableTitle: 'Настройки уведомлений',
    tableDescription:
      'Каждый переключатель сохраняется отдельно и не влияет на остальные.',
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Каналы с замком «Всегда отправляется» задаются политикой уведомления и не могут быть отключены.',
    notSent: 'По этому каналу не отправляется',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Здесь появляются уведомления установленных плагинов, для которых можно выбрать каналы. Уведомления, канал которых выбирает отправитель, например приглашения, здесь не показываются.',
    saveFailed: 'Your choice could not be saved.',
    errors: {
      unauthorized:
        'Сеанс истёк. Войдите снова, чтобы увидеть настройки уведомлений.',
      forbidden: 'У вас нет прав на просмотр настроек уведомлений.',
      notFound: 'В этом приложении нет личных настроек уведомлений.',
      network:
        'Не удаётся связаться с сервером. Проверьте подключение и повторите попытку.',
      failed: 'Не удалось загрузить настройки уведомлений. Повторите попытку.',
    },
  },
  dataTable: {
    firstPage: 'Первая страница',
    lastPage: 'Последняя страница',
    nextPage: 'Следующая страница',
    previousPage: 'Предыдущая страница',
    pageOf: 'Страница {{page}} из {{pageCount}}',
    rowsPerPage: 'Строк на странице',
    selectedCount: 'Выбрано строк: {{selected}} из {{total}}.',
  },
  configForms: {
    section: {
      title: 'Каналы уведомлений',
      description:
        'Каналы, по которым уходят уведомления; входящие в приложении встроены',
      channels: 'Каналы уведомлений',
    },
    builtIn: {
      title: 'Встроенные каналы',
      description: 'Доступны всегда. Здесь их нельзя изменить или удалить.',
      protected: 'Встроенный и защищённый',
      plugin: 'Предоставлен плагином и настраивается в его разделе',
      view: 'Просмотр',
    },
    variants: {
      email: {
        title: 'Почта',
        description: 'Отправка через системного отправителя почты',
        hint: 'Выберите отправителя из раздела «Системные отправители почты» (mailers). Отправители добавляются и меняются там; этот канал лишь ссылается на одного из них.',
      },
      smtp: {
        title: 'SMTP',
        description: 'Собственный SMTP-сервер',
        hint: 'Для канала со своим SMTP-сервером. Если почту отправляют несколько функций, лучше канал «Почта» с общим отправителем.',
      },
      resend: {
        title: 'Resend',
        description: 'API почты Resend',
        hint: 'Создайте API-ключ в панели Resend и подтвердите домен адреса отправителя.',
      },
      sms: {
        title: 'SMS',
        description: 'SMS Alibaba Cloud или Tencent Cloud',
        hint: 'Выберите сервис и заполните его учётные данные в aliyun или tencent. Для каждого вида уведомлений нужен одобренный шаблон: задайте templates.<kind>.templateId и templates.<kind>.params.<name> для параметров шаблона.',
      },
      'feishu-webhook': {
        title: 'Вебхук Feishu',
        description: 'Групповой бот Feishu',
        hint: 'Добавьте пользовательского бота в группу Feishu и вставьте его URL вебхука. Если включена проверка подписи, задайте секрет подписи.',
      },
      'dingtalk-webhook': {
        title: 'Вебхук DingTalk',
        description: 'Групповой робот DingTalk',
        hint: 'Добавьте пользовательского робота в группу DingTalk и вставьте его URL вебхука. Если робот подписывает запросы, задайте секрет подписи.',
      },
      'wecom-webhook': {
        title: 'Вебхук WeCom',
        description: 'Групповой робот WeCom',
        hint: 'Добавьте группового робота в WeCom и вставьте URL вебхука, начинающийся с https://qyapi.weixin.qq.com/.',
      },
    },
    fields: {
      enabled: {
        title: 'Включён',
        description: 'Уведомления отправляются по этому каналу.',
      },
      mailer: {
        title: 'Отправитель почты',
        description:
          'Запись системных отправителей почты, через которую отправляет канал.',
      },
      from: {
        title: 'От кого',
        description: 'Например, NocoBase <noreply@example.com>.',
      },
      replyTo: {
        title: 'Адрес для ответа',
      },
      host: {
        title: 'SMTP-хост',
      },
      port: {
        title: 'SMTP-порт',
      },
      secure: {
        title: 'Сразу TLS',
        description: 'Подключаться по TLS с самого начала, обычно на порт 465.',
      },
      authUser: {
        title: 'Имя пользователя',
      },
      authPass: {
        title: 'Пароль',
        description:
          'Хранится в зашифрованном виде. При изменении оставьте пустым, чтобы сохранить текущий.',
      },
      apiKey: {
        title: 'API-ключ',
        description:
          'Хранится в зашифрованном виде. При изменении оставьте пустым, чтобы сохранить текущий.',
      },
      service: {
        title: 'SMS-сервис',
        description:
          'aliyun или tencent; заполните соответствующие учётные данные.',
      },
      signName: {
        title: 'Подпись',
        description: 'Одобренная подпись SMS.',
      },
      templateId: {
        title: 'ID шаблона',
        description: 'Одобренный шаблон для этого вида уведомлений.',
      },
      templateParam: {
        title: 'Параметр шаблона',
        description: 'Заполняет параметр шаблона значением из уведомления.',
      },
      aliyunAccessKeyId: {
        title: 'AccessKey ID Alibaba Cloud',
      },
      aliyunAccessKeySecret: {
        title: 'Секрет AccessKey Alibaba Cloud',
      },
      aliyunEndpoint: {
        title: 'Endpoint Alibaba Cloud',
      },
      aliyunRegionId: {
        title: 'Регион Alibaba Cloud',
      },
      tencentSecretId: {
        title: 'SecretId Tencent Cloud',
      },
      tencentSecretKey: {
        title: 'SecretKey Tencent Cloud',
      },
      tencentSdkAppId: {
        title: 'SMS SdkAppId',
        description: 'ID SMS-приложения из консоли Tencent Cloud.',
      },
      tencentEndpoint: {
        title: 'Endpoint Tencent Cloud',
      },
      tencentRegion: {
        title: 'Регион Tencent Cloud',
      },
      webhookUrl: {
        title: 'URL вебхука',
        description:
          'Хранится в зашифрованном виде, так как содержит токен бота.',
      },
      secret: {
        title: 'Секрет подписи',
        description: 'Только если бот проверяет подпись.',
      },
    },
  },
};

export default ruRU;
