import databaseExplorer from '../../pages/settings/database-explorer/ru-RU.js';
import settings from './settings-ru-RU.js';
import type { SystemResource } from './en-US.js';
import deviceApprovalRuRU from '#extensions/nocobase-device-approval/locales/ru-RU';

/** The Russian copy of what the template ships; see `./en-US.ts`. */
const systemRuRU: SystemResource = {
  databaseExplorer,
  pendingFeedback: {
    working: 'Выполняется…',
    longWait: 'Это занимает больше времени, чем обычно. Можно подождать ещё.',
  },
  taskProgress: {
    queued: 'Ожидает запуска',
    running: 'Выполняется',
    completed: 'Завершено',
    failed: 'Ошибка',
    canceled: 'Отменено',
    count: '{{processed}} из {{total}}',
    processed: 'Обработано: {{processed}}',
    background: 'Если уйти со страницы, выполнение продолжится.',
  },
  listFeedback: {
    loading: 'Загрузка',
    forbidden: 'Нет доступа',
    unauthenticated: 'Сеанс истёк',
    refreshFailed: 'Не удалось обновить. Показаны прежние данные',
    retry: 'Повторить',
    retrying: 'Повторная попытка…',
    clear: 'Сбросить фильтры',
    signIn: 'Войти',
  },
  flowDiagram: {
    controls: 'Управление схемой',
    fitView: 'Показать целиком',
    fullscreen: 'На весь экран',
    exitFullscreen: 'Выйти из полноэкранного режима',
    escapeHint: 'Для выхода нажмите Escape',
    leavesTo: 'Ведёт в',
    arrivesFrom: 'Приходит из',
    otherRoutes: 'Другие переходы',
    minimap: 'Обзор схемы',

    configure: 'Настроить',
    overview: 'Обзор схемы',
    actualSize: 'Реальный размер',
    states: 'Состояния',
    transitions: 'Переходы',
    configurable: 'Параметры',
    current: 'Текущее',
    visited: 'Пройдено',
    initial: 'Начальное',
    final: 'Конечное',
    state: 'Состояние',
    zoomOut: 'Уменьшить',
    zoomIn: 'Увеличить',
    fit: 'Показать целиком',

    empty: 'Состояний пока нет',
    loading: 'Построение схемы…',
    failed: 'Не удалось построить схему.',
    nodeHelp: 'Чтобы выбрать состояние, нажмите Enter или пробел.',
    edgeHelp: 'Чтобы выбрать переход, нажмите Enter или пробел.',
  },
  settings,
  'network.offline': 'Нет подключения к интернету. Проверьте сеть.',
  'network.unstable':
    'Соединение нестабильно, поэтому страницы пока не обновляются автоматически. Переподключение…',
  'network.retry': 'Повторить сейчас',
  'network.showMore': 'Показать сообщение целиком',
  'network.showLess': 'Свернуть',

  'auth.passwordResetSuccess': 'Пароль сброшен. Войдите с новым паролем.',
  'auth.requestNewResetLink': 'Запросить новую ссылку',

  // The UI Library block of the `/device` page; the keys below may reword it.
  ...deviceApprovalRuRU,
  // Shared form wording overrides the defaults included by composed blocks.
  formFeedback: {
    required: 'Заполните это поле.',
    invalidValue: 'Проверьте это значение.',
    field: 'Это значение не принято. Проверьте его и повторите попытку.',
    invalid: 'Проверьте выделенные поля и повторите попытку.',
    failed:
      'Не удалось сохранить. Введённые данные остались в форме. Повторите попытку.',
    network:
      'Не удалось подключиться. Проверьте соединение и повторите попытку. Введённые данные остались в форме.',
    denied:
      'У вас нет прав на отправку этой формы. Введённые данные остались в форме.',
  },
  'auth.welcome': 'С возвращением',
  'auth.loginDescription':
    'Войдите с именем пользователя или электронной почтой и паролем.',
  'auth.registerTitle': 'Регистрация',
  'auth.registerDescription': 'Создайте учётную запись, чтобы начать работу.',
  'auth.registrationAccepted': 'Заявка на регистрацию отправлена',
  'auth.registrationGuidance':
    'Попробуйте войти с указанными именем пользователя и паролем. Если учётная запись с этим адресом электронной почты уже есть, новые данные не вступят в силу: войдите в прежнюю учётную запись или восстановите пароль. Если приложение требует подтверждения, выполните его инструкции перед входом.',
  'auth.forgotTitle': 'Восстановление пароля',
  'auth.forgotDescription':
    'Введите электронную почту. Если такая учётная запись есть, мы отправим ссылку для сброса пароля.',
  'auth.passwordResetUnavailable':
    'Самостоятельный сброс пароля не включён. Чтобы сбросить пароль, обратитесь к администратору.',
  'auth.capabilityLoadFailed':
    'Не удалось проверить, доступен ли сброс пароля.',
  'auth.retry': 'Повторить',
  'auth.loading': 'Загрузка',
  'auth.resetDescription': 'Задайте новый пароль для учётной записи.',
  'auth.resetTitle': 'Сброс пароля',
  'auth.identifier': 'Имя пользователя или эл. почта',
  'auth.password': 'Пароль',
  'auth.signIn': 'Войти',
  'auth.signingIn': 'Вход…',
  'auth.hidePassword': 'Скрыть пароль',
  'auth.showPassword': 'Показать пароль',
  'auth.forgotLink': 'Забыли пароль?',
  'auth.noAccount': 'Нет учётной записи?',
  'auth.signUp': 'Зарегистрироваться',
  'auth.createAccount': 'Создать учётную запись',
  'auth.creatingAccount': 'Создание учётной записи…',
  'auth.name': 'Имя',
  'auth.username': 'Имя пользователя',
  'auth.email': 'Электронная почта',
  'auth.confirmPassword': 'Подтверждение пароля',
  'auth.existingAccount': 'Уже есть учётная запись?',
  'auth.passwordMismatch': 'Пароли не совпадают.',
  'auth.resetting': 'Сброс пароля…',
  'auth.newPassword': 'Новый пароль',
  'auth.confirmNewPassword': 'Подтверждение нового пароля',
  'auth.invalidResetLink':
    'Ссылка для сброса пароля недействительна, или срок её действия истёк.',
  'auth.backToSignIn': 'Вернуться ко входу',
  'auth.sendResetLink': 'Отправить ссылку',
  'auth.sending': 'Отправка…',
  'auth.resetSent':
    'Если такая учётная запись есть, ссылка для сброса пароля отправлена.',
  'auth.rememberPassword': 'Вспомнили пароль?',
  'auth.methods': 'Способы входа',
  'auth.or': 'Или войдите через',
  'auth.continueWith': 'Войти через {provider}',
  'auth.about': 'О приложении',
  'auth.platform': 'NocoBase 3',
  'auth.marketingTitleFirst': 'Создавайте с ИИ.',
  'auth.marketingTitleSecond': 'Стройте на NocoBase.',
  'auth.marketingDescription':
    'Открытая основа для создания бизнес-приложений с помощью ИИ.',
  'auth.frontend': 'Готово к работе сразу',
  'auth.frontendDescription':
    'Готовые корпоративные модули и визуальные интерфейсы управления с первого дня.',
  'auth.foundation': 'Удобно для агентов',
  'auth.foundationDescription':
    'Единая структура проекта, API-контракты, CLI и навыки, чтобы агенты разработки надёжно использовали встроенные возможности.',
  'auth.extensible': 'Расширяемость',
  'auth.extensibleDescription':
    'Настраивайте через конфигурацию, точки расширения и плагины или выносите отдельные части в свой код.',
  'auth.marketingFooter':
    'ИИ быстро пишет код. Но надёжное бизнес-приложение не стоит каждый раз строить с нуля.',
  'status.loading': 'Загрузка',
  'status.refreshing': 'Обновление',
  'status.loadingPage': 'Загрузка страницы',
  'status.denied': 'Нет доступа',
  'status.pageFailed': 'Не удалось загрузить страницу',
  'navigation.contentFailed': 'Не удалось загрузить этот раздел меню.',
  'status.retry': 'Повторить',
  'status.reloadPage': 'Перезагрузить страницу',
  'status.retryFailedDescription':
    'Загрузить снова не удалось. Может помочь перезагрузка всей страницы, но несохранённые изменения на ней могут пропасть.',
  'navigation.brandHome': '{{title}}: на главную',
  'routeOverlay.close': 'Закрыть',
  'routeOverlay.discardTitle': 'Сбросить изменения?',
  'routeOverlay.discardDescription': 'Изменения не сохранены и будут потеряны.',
  'routeOverlay.keepEditing': 'Продолжить',
  'routeOverlay.discard': 'Сбросить',
  'status.deniedDescription': 'У вас нет доступа к разделу «{{label}}».',
  'status.deniedPage': 'У вас нет доступа к этой странице.',
  'status.routeFailedDescription':
    'Не удалось загрузить маршрут «{{label}}» из пакета {{packageName}}.',
  shell: {
    basedOnTemplate: 'На основе шаблона {{name}} v{{version}}',
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Создавайте с ИИ. Стройте на NocoBase.',
  },
  home: {
    platform: 'Создавайте с ИИ. Стройте на NocoBase.',
    title: 'Опишите задачу — агент всё создаст',
    description:
      'Это приложение разрабатывается в диалоге с вашим агентом разработки. Расскажите простыми словами, что нужно бизнесу, и агент напишет в этом проекте страницы, модели данных, API и бизнес-процессы.',
    steps: {
      describe: {
        title: 'Опишите задачу',
        description:
          'Расскажите, кто будет пользоваться, какие данные хранить и что должно происходить.',
      },
      build: {
        title: 'Поручите агенту',
        description:
          'Он изучит проект и его встроенные возможности, а затем напишет код.',
      },
      review: {
        title: 'Проверьте и доработайте',
        description:
          'Обновите страницу, попробуйте результат и тем же способом попросите изменения.',
      },
    },
    example: {
      title: 'Попробуйте такой запрос',
      text: 'Сделай приложение для заявок на закупку.\n\nУ заявки есть номер, товар, инициатор, сумма и статус согласования. Инициаторы создают заявки и видят только свои; согласующие видят все заявки, ожидающие решения, и согласуют или отклоняют их.\nПосле решения отправь инициатору уведомление во входящие со ссылкой на заявку.',
      hint: 'Вставьте его в Claude Code, Codex, Cursor или любой агент разработки, открытый в этом проекте.',
    },
    capabilitiesTitle: 'Встроенные возможности',
    capabilitiesDescription:
      'Эти функции готовы к работе, и агент использует их, создавая бизнес-приложение.',
    capabilitiesDescriptionWithNotEnabled:
      'Эти функции поставляются с приложением, и агент использует их, создавая бизнес-приложение. Отмеченные «Не включено» уже установлены: откройте любую, чтобы узнать, как её включить.',
    notEnabled: 'Не включено',
    notEnabledLabel: '{{title}}: не включено. Узнать, как включить',
    prompt: {
      copy: 'Скопировать',
      copiedShort: 'Скопировано',
      copied: 'Промпт скопирован',
      copyFailed:
        'Не удалось скопировать. Выделите текст и скопируйте вручную.',
    },
    capabilities: {
      users: {
        title: 'Пользователи',
        description:
          'Приглашайте участников, управляйте учётными записями и отделами.',
      },
      authorization: {
        title: 'Роли и права',
        description:
          'Управляйте тем, кто какие страницы открывает, какие действия выполняет и какие данные видит.',
      },
      auth: {
        title: 'Аутентификация',
        description:
          'Вход, регистрация, сброс пароля, двухфакторная проверка и единый вход компании.',
      },
      apiKeys: {
        title: 'API-ключи',
        description:
          'Выпускайте ключи для интеграций и скриптов, проверяйте и отзывайте их в любое время.',
      },
      agents: {
        title: 'ИИ',
        description:
          'Встроенный бизнес-агент для общения: навыки, выбор модели и учёт использования.',
      },
      notification: {
        title: 'Уведомления',
        description:
          'Отправляйте сообщения во входящие, по электронной почте или через чат-ботов, когда происходят бизнес-события.',
      },
      mail: {
        title: 'Почтовые ящики',
        description:
          'Подключайте ящики Gmail, Microsoft 365 или IMAP, чтобы читать деловую почту, отвечать и отправлять письма.',
      },
      workflow: {
        title: 'Рабочие процессы',
        description:
          'Проводите записи по этапам с ожиданиями, тайм-аутами и повторами.',
      },
      approvals: {
        title: 'Согласования',
        description:
          'Подавайте и обрабатывайте заявки, смотрите историю согласования и управляйте версиями маршрутов.',
      },
      scheduler: {
        title: 'Расписания',
        description:
          'Запускайте задачи по расписанию и смотрите, когда следующий запуск и чем закончился прошлый.',
      },
      file: {
        title: 'Хранилище файлов',
        description: 'Выбирайте, где хранятся вложения и загруженные файлы.',
      },
      databaseExplorer: {
        title: 'База данных',
        description:
          'Просмотр таблиц, полей, индексов и ограничений баз данных приложения — только чтение.',
      },
      appearance: {
        title: 'Внешний вид',
        description:
          'Задайте название, логотип и оформление приложения, а для себя выберите тему, светлый или тёмный режим и язык.',
      },
      knowledge: {
        title: 'База знаний',
        description:
          'Упорядочивайте документы и правила команды, ищите по смыслу и передавайте их ИИ-агенту как контекст.',
      },
    },
  },

  appearance: {
    title: 'Тема',
    mode: 'Цветовая схема',
    preset: 'Тема',
    light: 'Светлая',
    dark: 'Тёмная',
    system: 'Системная',
    themes: { default: 'Просторная', compact: 'Компактная' },
    saveFailed: 'Не удалось сохранить настройку. Повторите попытку.',
  },
  app: {
    title: 'NocoBase',
  },
  actions: {
    close: 'Закрыть',
    done: 'Готово',
    save: 'Сохранить',
    cancel: 'Отмена',
    confirm: 'Подтвердить',
    language: 'Язык',
  },
  notices: {
    serverLocaleFallback:
      'Сервер не поддерживает этот язык, поэтому сообщения сервера будут на английском.',
    languageChangeFailed: 'Не удалось сменить язык. Повторите попытку.',
  },
  account: {
    signOutFailed: 'Не удалось выйти. Повторите попытку.',
    openMenu: 'Открыть меню учётной записи',
    fallback: 'Учётная запись',
    signOut: 'Выйти',
    signingOut: 'Выход…',
  },
  navigation: {
    resources: 'Ресурсы',
    home: 'Главная',
    open: 'Открыть меню',
    close: 'Закрыть меню',
    expand: 'Развернуть меню',
    collapse: 'Свернуть меню',
    toggle: 'Развернуть или свернуть меню',
    label: 'Меню приложения',
    description: 'Переход на страницу приложения.',
    breadcrumb: 'Навигационная цепочка',
    breadcrumbMore: 'Показать промежуточные уровни',
    moreActions: 'Другие действия',
    back: 'Назад',
    backTo: 'Назад: {{label}}',
  },
  dataTable: {
    noResults: 'Ничего не найдено',
    sortAscending: 'По возрастанию',
    sortDescending: 'По убыванию',
    sort: 'Сортировка',
    sortBy: 'Сортировать по',
    filters: 'Фильтры',
    filtersApplied: 'Фильтры ({{count}})',
    selectPage: 'Выбрать всё на странице',
    hideColumn: 'Скрыть',
    view: 'Вид',
    toggleColumns: 'Показ столбцов',
    selectedCount: 'Выбрано строк: {{selected}} из {{total}}',
    rowsPerPage: 'Строк на странице',
    pageOf: 'Страница {{page}} из {{pageCount}}',
    firstPage: 'Первая страница',
    previousPage: 'Предыдущая страница',
    nextPage: 'Следующая страница',
    lastPage: 'Последняя страница',
    filter: 'Фильтр',
    conditionField: 'Поле',
    conditionOp: 'Условие',
    conditionValue: 'Значение',
    addCondition: 'Добавить фильтр',
    removeCondition: 'Убрать условие «{{condition}}»',
    ops: {
      eq: 'равно',
      ne: 'не равно',
      contains: 'содержит',
      gte: 'не меньше',
      lte: 'не больше',
      empty: 'пусто',
      notEmpty: 'не пусто',
    },
    resizeColumn:
      'Перетащите, чтобы изменить ширину; дважды щёлкните, чтобы подогнать по содержимому',
  },
  datePicker: {
    placeholder: 'Выберите дату',
    rangePlaceholder: 'Выберите период',
    clear: 'Очистить',
  },
};

export default systemRuRU;
