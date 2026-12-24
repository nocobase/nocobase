import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: 'Сбросить фильтры',
    loading: 'Загрузка',
    refreshFailed: 'Не удалось обновить. Показаны прежние данные',
    retry: 'Повторить',
    retrying: 'Повторная попытка…',
    signIn: 'Войти',
    empty: 'Данных пока нет',
    noResults: 'Ничего не найдено',
    forbidden: 'Нет доступа',
    unauthenticated: 'Сеанс истёк',
    failed: 'Не удалось загрузить список',
  },
  pendingFeedback: {
    longWait: 'Это занимает больше времени, чем обычно. Можно подождать ещё.',
    working: 'Выполняется…',
  },
  status: {
    loading: 'Загрузка',
    refreshing: 'Обновление',
  },
  storage: {
    title: 'Хранилище файлов',
    navDescription:
      'Где хранятся загруженные файлы и какие функции их сохраняют',
    description:
      'Настройки хранилища и список функций, использующих каждый из дисков.',
    checkAction: 'Проверить хранилище',
    refresh: 'Обновить',
    refreshErrors: {
      failed:
        'Не удалось обновить. Показаны данные, загруженные в прошлый раз.',
      forbidden:
        'У вас больше нет прав на просмотр хранилища файлов. Показаны данные, загруженные в прошлый раз.',
      unauthenticated:
        'Сеанс истёк. Чтобы обновить данные, войдите снова. Показаны данные, загруженные в прошлый раз.',
    },
    justNow: 'только что',
    back: 'К хранилищу файлов',
    emptyDisks:
      'Диски не настроены. Добавьте диск в раздел `drive.disks` файла `config.yml` и заново разверните приложение.',
    tabs: { disks: 'Хранилище', usages: 'Функции' },
    hints: {
      title_one: 'Обратите внимание: {{count}}',
      title_few: 'Обратите внимание: {{count}}',
      title_many: 'Обратите внимание: {{count}}',
      title_other: 'Обратите внимание: {{count}}',
      incomplete:
        'Диск «{{disk}}» настроен не полностью ({{problems}}). Пока он не используется, это ни на что не влияет, но сохранить на него файлы не получится.',
    },
    columns: {
      name: 'Название',
      type: 'Тип · расположение',
      visibility: 'Доступ',
      maxFileSize: 'Макс. размер файла',
      usages: 'Функции',
      status: 'Состояние',
      feature: 'Функция',
      collection: 'Таблица файлов',
      disk: 'Где хранится',
      download: 'Скачивание',
      files: 'Файлы',
      actions: 'Действия',
    },
    default: 'По умолчанию',
    usageCount_one: 'Функций: {{count}}',
    usageCount_few: 'Функций: {{count}}',
    usageCount_many: 'Функций: {{count}}',
    usageCount_other: 'Функций: {{count}}',
    drivers: {
      fs: 'Локальный диск',
      s3: 'S3-совместимое хранилище',
      oss: 'Alibaba Cloud OSS',
      custom: 'Пользовательский драйвер',
    },
    location: {
      inApp: '{{path}} (в каталоге приложения)',
      outsideApp: 'Вне каталога приложения',
      bucketMissing: 'bucket не задан',
      endpoint: 'эндпоинт {{host}}',
      domain: 'домен {{host}}',
      unknown: 'Задано в коде',
    },
    visibility: {
      private: 'Закрытый',
      public: 'Открытый',
      privateLong: 'Закрытый: скачать файл можно только через приложение',
      publicLong: 'Открытый: файл может скачать любой, у кого есть ссылка',
      unknown: 'Зависит от драйвера',
    },
    urls: {
      application: 'Через приложение (потоком)',
      public: 'Открытая ссылка',
      signed: 'Подписанная ссылка с ограниченным сроком',
    },
    status: {
      ok: 'Чтение и запись работают',
      failed: 'Проверка не пройдена',
      incomplete: 'Настроен не полностью',
      unchecked: 'Не проверен',
      checkedAgo: 'Проверка: {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'не задан location',
      BUCKET_MISSING: 'не задан bucket',
      REGION_MISSING: 'не задан region',
      CREDENTIALS_MISSING: 'не заданы учётные данные',
      REGION_INVALID: 'region должен быть вида oss-<region>',
      CREDENTIALS_INVALID:
        'учётные данные неверны или заданы двумя способами сразу',
      SETTINGS_INVALID: 'неверное значение timeout или domain',
      NOT_LOADED: 'не загружен в приложение',
    },
    sources: {
      code: 'Код',
      config: 'Файл конфигурации',
      default: 'Значение по умолчанию',
    },
    settings: {
      driver: 'Тип',
      location: 'Расположение',
      visibility: 'Доступ',
      maxFileSize: 'Макс. размер файла',
      urls: 'Ссылки для скачивания',
    },
    backToList: 'Хранилище файлов',
    defaultSubtitle: 'По умолчанию новые файлы сохраняются здесь.',
    notDefaultSubtitle:
      'Используется только функциями, в настройках которых указан этот диск.',
    notFound: 'Диск «{{disk}}» не настроен.',
    configuration: 'Основные настройки',
    rowActions: 'Действия с диском «{{disk}}»',
    viewDetails: 'Посмотреть настройки и диагностику',
    howToChange: 'Как изменить',
    howToChangeIntro:
      'Задайте `drive.disks.{{disk}}` в `config.yml` и заново разверните приложение.',
    howToChangeNote:
      'Поддерживаются также Alibaba Cloud OSS (`oss`) и пользовательские драйверы. После изменения заново разверните приложение и установите в обратном прокси лимит тела запроса не ниже максимального размера файла.',
    snippet: {
      copy: 'Копировать',
      copied: 'Скопировано',
      copyFailed: 'Не удалось скопировать',
      default:
        'сюда сохраняются новые файлы, уже загруженные остаются на месте',
      location: 'путь относительно каталога приложения',
      endpoint: 'только для S3-совместимых сервисов',
      ossRegion: 'всегда вида oss-<region>',
      ossDomain: 'собственный HTTPS-домен, необязательно',
      custom: 'драйвер этого диска задан в коде',
      maxFileSize: 'максимальный размер одного файла, МБ',
      s3Credentials:
        'не указывайте, чтобы AWS SDK сам нашёл учётные данные, например роль IAM',
      ossCredentials:
        'вместо ключей можно указать provider: aliyun-ecs-ram-role, но не то и другое сразу',
    },
    check: {
      title: 'Проверка чтения и записи',
      run: 'Проверить диск',
      all: 'Проверить все диски',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Все диски проверены. Успешно: {{ok}}. С ошибкой или не выполнено: {{failed}}.',
      leftBehind:
        'Временный файл «{{key}}» остался на диске. Удалите его вручную.',
      stepStatus: {
        passed: 'Успешно',
        failed: 'Ошибка',
        skipped: 'Пропущено',
      },
      running: 'Проверка…',
      failed: 'Не удалось выполнить проверку.',
      never:
        'С момента запуска этого экземпляра приложения диск ещё не проверялся.',
      scope:
        'Проверка записывает, читает и удаляет только временный файл в каталоге `nocobase-check/` на диске и не затрагивает рабочие файлы. Если экземпляров приложения несколько, проверяется только текущий.',
      steps: {
        write: 'Записать временный файл',
        read: 'Прочитать файл и сравнить содержимое',
        url: 'Создать ссылку для скачивания',
        delete: 'Удалить временный файл',
      },
      details: {
        bytes: 'Совпало байт: {{bytes}}',
        APPLICATION: 'Скачивание через приложение',
        PUBLIC: 'Открытая ссылка создана',
        SIGNED: 'Подписанная ссылка создана',
        deleted: 'Удалён',
        skipped: 'Пропущено',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Не хватает настроек: {{detail}}',
        DISK_UNAVAILABLE: 'Не удалось открыть диск',
        WRITE_FAILED: 'Не удалось записать файл',
        READ_FAILED: 'Не удалось прочитать файл',
        CONTENT_MISMATCH: 'Прочитанное содержимое не совпадает с записанным',
        URL_FAILED: 'Не удалось создать ссылку',
        DELETE_FAILED: 'Не удалось удалить файл',
        unknown: 'Ошибка',
      },
    },
    usedBy: 'Функции, которые используют этот диск',
    noUsagesOnDisk: 'Ни одна функция не хранит файлы на этом диске',
    download: {
      authenticated: 'Требуется вход и права',
      public: 'Открытая ссылка',
    },
    diskDefault: 'По умолчанию ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → по умолчанию ({{disk}})',
    plugin: 'Плагин «{{plugin}}»',
    application: 'Приложение',
    filesValue_one: '{{files}} файл · {{size}}',
    filesValue_few: '{{files}} файла · {{size}}',
    filesValue_many: '{{files}} файлов · {{size}}',
    filesValue_other: '{{files}} файла · {{size}}',
    filesUnavailable: 'Не удалось подсчитать',
    empty: {
      title: 'Пока ни одна функция не хранит файлы',
      description:
        'Таблицы файлов создаёт код плагинов или приложения. Когда вы установите плагин, работающий с вложениями (например, проекты, базу знаний или агентов), он появится здесь без дополнительной настройки.',
      defaultDisk:
        'Настройки хранилища уже действуют: таблицы файлов, добавленные позже, по умолчанию будут хранить файлы на диске «{{disk}}».',
    },
    notes: {
      changeDefault: 'Смена диска по умолчанию касается только новых файлов.',
      deleteRecords: 'При удалении записи её файл остаётся на диске.',
      publicLinks:
        'Открытую ссылку может использовать без входа любой, кто её знает. Конфиденциальные файлы отдавайте через маршруты плагина, которые требуют входа.',
      noBrowser:
        'Общего списка файлов нет: каждый файл относится к своей функции и доступен по её правам.',
      readOnly:
        'Функции (таблица файлов, диск, способ скачивания) объявляются в коде плагинов или приложения. Список доступен только для просмотра, создать таблицу файлов здесь нельзя.',
    },
  },
  'files.ooxmlLoadFailed':
    'Не удалось показать этот файл Office (Office Open XML).',
  'files.ooxmlLoadTimedOut': 'Предпросмотр не загрузился за {{minutes}} мин.',
  'files.previewRequestFailed':
    'Не удалось получить предпросмотр ({{status}}).',
  uploadFailed: 'Не удалось загрузить файл.',
  fileLimitReached: 'Добавлено максимальное число файлов.',
  fileTooLarge: 'Файл больше допустимого размера.',
  fileTypeNotAllowed: 'Файлы этого типа загружать нельзя.',
  removalFailed: 'Не удалось удалить файл.',
  urlNotAllowed: 'Этот URL файла использовать нельзя.',
  downloadFailed: 'Не удалось скачать файл.',
  invalidUrl: 'URL файла не указан или его нельзя использовать.',
  pdfPreviewFailed: 'Не удалось загрузить предпросмотр PDF.',
  pdfPreviewMarkup: 'Вместо PDF по URL файла получен HTML или XML.',
  previewFailed: 'Не удалось загрузить предпросмотр файла.',
  'files.empty': 'Файлов нет',
  'files.preview': 'Предпросмотр',
  'files.download': 'Скачать',
  'files.remove': 'Удалить',
  'files.chooseMany': 'Выбрать файлы',
  'files.chooseOne': 'Выбрать файл',
  'files.retry': 'Повторить',
  'files.done': 'Готово',
  'files.uploading': 'Загрузка',
  'files.failed': 'Ошибка',
  'files.pending': 'Ожидает',
  'files.previous': 'Предыдущий файл',
  'files.next': 'Следующий файл',
  'files.loadingPreview': 'Загрузка предпросмотра…',
  'files.downloadFile': 'Скачать файл',
  'files.previewUnavailable': 'Файлы этого типа нельзя просмотреть.',
  'files.imageFailed':
    'Не удалось показать изображение. Возможно, файл повреждён или его формат не поддерживается.',
  'files.officeFailed': 'Office Online не смог загрузить этот файл.',
  'files.officeUrl':
    'Для просмотра в Office Online нужен полный URL файла, доступный из интернета.',
  'files.cancelFile': 'Отменить загрузку «{{filename}}»',
  'files.status.uploading': 'Загрузка',
  'files.status.pending': 'Ожидает',
  'files.status.error': 'Ошибка',
};

export default ruRU;
