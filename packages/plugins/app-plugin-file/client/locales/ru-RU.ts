import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: 'Сбросить фильтры',
    loading: 'Загрузка',
    refreshFailed: 'Не удалось обновить; показаны прежние данные',
    retry: 'Повторить',
    retrying: 'Повторная попытка…',
    signIn: 'Войти',
    empty: 'Данных пока нет',
    noResults: 'Нет результатов',
    forbidden: 'Доступ запрещён',
    unauthenticated: 'Сеанс истёк',
    failed: 'Не удалось загрузить список',
  },
  pendingFeedback: {
    longWait:
      'Это занимает больше времени, чем обычно. Можно продолжать ждать.',
    working: 'Выполняется…',
  },
  status: {
    loading: 'Загрузка',
    refreshing: 'Обновление',
  },
  storage: {
    title: 'Хранилище файлов',
    navDescription: 'Где хранятся загруженные файлы и какие функции их хранят',
    description: 'Настройки хранилища и функции, использующие каждый диск.',
    checkAction: 'Проверить хранилище',
    refresh: 'Обновить',
    refreshing: 'Обновление…',
    refreshErrors: {
      failed: 'Не удалось обновить. Показаны последние загруженные данные.',
      forbidden:
        'У вас больше нет прав на просмотр хранилища файлов. Показаны последние загруженные данные.',
      unauthenticated:
        'Сеанс истёк. Войдите снова, чтобы обновить. Показаны последние загруженные данные.',
    },
    justNow: 'только что',
    back: 'Назад к хранилищу файлов',
    emptyDisks:
      'Ни один диск не настроен. Добавьте диск в `drive.disks` файла `config.yml` и выполните развёртывание заново.',
    tabs: { disks: 'Хранилище', usages: 'Функции' },
    hints: {
      title_one: 'Уведомлений: {{count}}',
      title_few: 'Уведомлений: {{count}}',
      title_many: 'Уведомлений: {{count}}',
      title_other: 'Уведомлений: {{count}}',
      incomplete:
        'Диск {{disk}} настроен не полностью ({{problems}}): пока он не используется, это ни на что не влияет, а при выборе приведёт к ошибке.',
    },
    columns: {
      name: 'Название',
      type: 'Тип · расположение',
      visibility: 'Видимость',
      maxFileSize: 'Макс. размер файла',
      usages: 'Функции',
      status: 'Состояние',
      feature: 'Функция',
      collection: 'Таблица файлов',
      disk: 'Где хранится',
      download: 'Скачивание',
      files: 'Файлы',
      setting: 'Параметр',
      value: 'Текущее значение',
      source: 'Источник',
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
      endpoint: 'endpoint {{host}}',
      domain: 'домен {{host}}',
      unknown: 'Задано в коде',
    },
    visibility: {
      private: 'Закрытый',
      public: 'Публичный',
      privateLong: 'Закрытый: скачивание только через приложение',
      publicLong: 'Публичный: скачать может любой, у кого есть URL',
      unknown: 'Определяется драйвером',
    },
    urls: {
      application: 'Отдаётся приложением (stream)',
      public: 'Публичный URL',
      signed: 'Подписанный URL с истекающим сроком',
    },
    status: {
      ok: 'Чтение и запись в порядке',
      failed: 'Проверка не пройдена',
      incomplete: 'Настроен не полностью',
      unchecked: 'Не проверен',
      checkedAgo: 'Проверено {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location пуст',
      BUCKET_MISSING: 'bucket пуст',
      REGION_MISSING: 'region пуст',
      CREDENTIALS_MISSING: 'нет учётных данных',
      REGION_INVALID: 'region должен иметь вид oss-<region>',
      CREDENTIALS_INVALID:
        'учётные данные смешивают два источника или недействительны',
      SETTINGS_INVALID: 'timeout или domain недействителен',
      NOT_LOADED: 'не загружен приложением',
    },
    sources: {
      code: 'Код',
      config: 'Конфигурация',
      default: 'Значение по умолчанию',
    },
    settings: {
      driver: 'Тип',
      location: 'Расположение',
      visibility: 'Видимость',
      maxFileSize: 'Макс. размер файла',
      urls: 'Ссылки для скачивания',
    },
    backToList: 'Хранилище файлов',
    defaultSubtitle: 'Новые загрузки по умолчанию сохраняются сюда.',
    notDefaultSubtitle: 'Используется только функциями, которые его указывают.',
    notFound: 'Диск {{disk}} не настроен.',
    howToChange: 'Как изменить',
    howToChangeNote:
      'Также поддерживаются Alibaba Cloud OSS (`oss`) и пользовательские драйверы. После изменения выполните повторное развёртывание и увеличьте лимит тела запроса в обратном прокси как минимум до максимального размера файла.',
    snippet: {
      copy: 'Копировать',
      copied: 'Скопировано',
      copyFailed: 'Не удалось скопировать',
      default:
        'новые загрузки сохраняются здесь; существующие файлы не перемещаются',
      location: 'каталог относительно каталога приложения',
      endpoint: 'только для S3-совместимого сервиса',
      ossRegion: 'всегда в виде oss-<region>',
      ossDomain: 'необязательный собственный HTTPS-домен',
      custom: 'драйвер этого диска задан в коде',
      maxFileSize: 'максимальный размер одного файла, МБ',
      s3Credentials:
        'не указывайте, чтобы использовать стандартную цепочку AWS SDK, например роль IAM',
      ossCredentials:
        'или provider: aliyun-ecs-ram-role вместо ключей, но не одновременно',
    },
    check: {
      title: 'Проверка',
      run: 'Проверить',
      rerun: 'Проверить снова',
      all: 'Проверить все диски',
      allRunning: 'Проверка дисков…',
      runDisk: 'Проверить {{disk}}',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Все диски проверены. Успешно: {{ok}}. С ошибкой или не выполнено: {{failed}}.',
      leftBehind:
        'Временный файл {{key}} остался на диске. Удалите его вручную.',
      stepStatus: {
        passed: 'Успешно',
        failed: 'Ошибка',
        skipped: 'Пропущено',
      },
      running: 'Проверка…',
      failed: 'Не удалось выполнить проверку.',
      never:
        'Этот диск ещё не проверялся на этом экземпляре с момента его запуска.',
      scope:
        'Записывается, читается и удаляется только временный файл в каталоге `nocobase-check/` диска; рабочие файлы не затрагиваются. При нескольких экземплярах проверяется только этот экземпляр.',
      steps: {
        write: 'Записать временный файл',
        read: 'Прочитать и сравнить',
        url: 'Создать ссылку для скачивания',
        delete: 'Удалить временный файл',
      },
      details: {
        bytes: 'Совпадает байт: {{bytes}}',
        APPLICATION: 'Отдаётся через приложение',
        PUBLIC: 'Публичный URL создан',
        SIGNED: 'Подписанный URL создан',
        deleted: 'Удалён',
        skipped: 'Пропущено',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Конфигурация неполная: {{detail}}',
        DISK_UNAVAILABLE: 'Не удалось открыть диск',
        WRITE_FAILED: 'Ошибка записи',
        READ_FAILED: 'Ошибка чтения',
        CONTENT_MISMATCH: 'Прочитанное содержимое отличается',
        URL_FAILED: 'Не удалось создать ссылку',
        DELETE_FAILED: 'Ошибка удаления',
        unknown: 'Ошибка',
      },
    },
    usedBy: 'Функции, использующие этот диск',
    noUsagesOnDisk: 'Ни одна функция не хранит файлы на этом диске.',
    download: {
      authenticated: 'Вход и права доступа',
      public: 'Публичная ссылка',
    },
    diskDefault: 'По умолчанию ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → По умолчанию ({{disk}})',
    plugin: 'Плагин {{plugin}}',
    application: 'Приложение',
    filesValue_one: '{{files}} файл · {{size}}',
    filesValue_few: '{{files}} файла · {{size}}',
    filesValue_many: '{{files}} файлов · {{size}}',
    filesValue_other: '{{files}} файла · {{size}}',
    filesUnavailable: 'Не удалось подсчитать',
    empty: {
      title: 'Пока ни одна функция не хранит файлы',
      description:
        'Таблицы файлов создаются плагинами или кодом приложения. После установки плагина с вложениями (например, проектов, баз знаний или агентов) он появится здесь без дополнительной настройки.',
      defaultDisk:
        'Настройки хранилища по-прежнему действуют: таблицы файлов, добавленные позже, по умолчанию хранят файлы на {{disk}}.',
    },
    notes: {
      changeDefault:
        'Смена диска по умолчанию влияет только на новые загрузки.',
      deleteRecords: 'Удаление записи не удаляет её файл с диска.',
      publicLinks:
        'Публичную ссылку может открыть любой, кто её знает, без входа в систему. Конфиденциальные файлы следует отдавать через собственные маршруты плагина с проверкой подлинности.',
      noBrowser:
        'Глобального обозревателя файлов нет: файлы принадлежат своим функциям и просматриваются с правами каждой функции.',
      readOnly:
        'Функции объявляются кодом плагинов или приложения (таблица файлов, диск, способ скачивания). Этот список доступен только для чтения; создавать таблицы файлов здесь нельзя.',
    },
  },
  'files.ooxmlLoadFailed': 'Не удалось отобразить этот файл Office Open XML.',
  'files.ooxmlLoadTimedOut': 'Предпросмотр не загрузился за {{minutes}} мин.',
  'files.previewRequestFailed': 'Ошибка запроса предпросмотра ({{status}}).',
  uploadFailed: 'Не удалось загрузить файл.',
  fileLimitReached: 'Достигнуто максимальное число файлов.',
  fileTooLarge: 'Файл превышает максимальный размер.',
  fileTypeNotAllowed: 'Этот тип файла не разрешён.',
  removalFailed: 'Не удалось удалить файл.',
  urlNotAllowed: 'URL файла не разрешён.',
  downloadFailed: 'Не удалось скачать файл.',
  invalidUrl: 'URL файла отсутствует или не разрешён.',
  pdfPreviewFailed: 'Не удалось загрузить предпросмотр PDF.',
  pdfPreviewMarkup: 'По URL файла вернулся HTML или XML вместо PDF.',
  previewFailed: 'Не удалось загрузить предпросмотр файла.',
  'files.empty': 'Нет файлов.',
  'files.preview': 'Предпросмотр',
  'files.download': 'Скачать',
  'files.remove': 'Удалить',
  'files.chooseMany': 'Выбрать файлы',
  'files.chooseOne': 'Выбрать файл',
  'files.retry': 'Повторить',
  'files.done': 'Готово',
  'files.uploading': 'Загрузка',
  'files.failed': 'Ошибка',
  'files.pending': 'В очереди',
  'files.previous': 'Предыдущий файл',
  'files.next': 'Следующий файл',
  'files.loadingPreview': 'Загрузка предпросмотра...',
  'files.downloadFile': 'Скачать файл',
  'files.previewUnavailable': 'Для этого типа файлов предпросмотр недоступен.',
  'files.imageFailed':
    'Не удалось показать изображение. Возможно, оно повреждено или имеет неподдерживаемый формат.',
  'files.officeFailed': 'Office Online не смог загрузить этот файл.',
  'files.officeUrl':
    'Для Office Online нужен абсолютный URL файла, доступный из интернета.',
  'files.cancelFile': 'Отменить {{filename}}',
  'files.status.uploading': 'Загрузка',
  'files.status.pending': 'В очереди',
  'files.status.error': 'Ошибка',
  configForms: {
    section: {
      title: 'Хранилище файлов',
      description:
        'Диски, на которых хранятся файлы, и диск по умолчанию для новых загрузок',
      disks: 'Диски хранилища',
    },
    links: {
      configure: 'Настроить диски',
    },
    setDefault: 'Сделать основным',
    check: {
      run: 'Проверить подключение',
      pending:
        'Этот диск ещё не работает. Проверьте его после перезапуска, который его применит.',
      pendingNote:
        'Диски, ожидающие перезапуска, можно проверить после того, как перезапуск их применит.',
    },
    variants: {
      fs: {
        title: 'Локальный диск',
        description: 'Каталог на сервере приложения',
        hint: 'Добавленный здесь диск хранит файлы в storage/uploads/: укажите расположение относительным путём, например storage/uploads/archive. Другие каталоги задаются только в config.yml.',
      },
      s3: {
        title: 'Amazon S3 или совместимый',
        description:
          'Amazon S3, MinIO, Cloudflare R2 и другие S3-совместимые сервисы',
        hint: 'Оставьте ключи доступа пустыми, чтобы использовать стандартную цепочку учётных данных AWS SDK, например IAM-роль сервера. Endpoint нужен только для S3-совместимого сервиса.',
      },
      oss: {
        title: 'Alibaba Cloud OSS',
        description: 'Объектное хранилище Alibaba Cloud',
        hint: 'Используйте пару AccessKey или задайте источник учётных данных aliyun-ecs-ram-role, чтобы использовать RAM-роль экземпляра ECS, но не то и другое сразу. Регион всегда в формате oss-<region>, например oss-cn-hangzhou.',
      },
    },
    fields: {
      default: {
        title: 'Диск по умолчанию',
        description:
          'Куда сохраняются новые загрузки; существующие файлы не перемещаются.',
      },
      visibility: {
        title: 'Видимость',
        description:
          'private: для скачивания нужны вход и права. public: у файлов есть публичные ссылки.',
      },
      maxFileSizeMb: {
        title: 'Максимальный размер файла (МБ)',
        description: 'Самый большой файл, который принимает этот диск.',
      },
      location: {
        title: 'Расположение',
        description:
          'Относительный путь в storage/uploads/, например storage/uploads/archive.',
      },
      url: {
        title: 'Публичный URL',
        description:
          'Откуда раздаются публичные файлы, если каталог обслуживает веб-сервер.',
      },
      bucket: {
        title: 'Бакет',
      },
      region: {
        title: 'Регион',
        description: 'Например, us-east-1.',
      },
      ossRegion: {
        title: 'Регион',
        description: 'Всегда в формате oss-<region>, например oss-cn-hangzhou.',
      },
      accessKeyId: {
        title: 'ID ключа доступа',
      },
      secretAccessKey: {
        title: 'Секретный ключ доступа',
        description:
          'Хранится в зашифрованном виде. Оставьте оба ключа пустыми, чтобы использовать IAM-роль.',
      },
      accessKeySecret: {
        title: 'Секрет AccessKey',
        description:
          'Хранится в зашифрованном виде. При RAM-роли ECS оставьте оба ключа пустыми.',
      },
      endpoint: {
        title: 'Endpoint',
        description:
          'Только для S3-совместимого сервиса, например https://minio.example.com.',
      },
      cdnUrl: {
        title: 'URL CDN',
        description: 'CDN перед бакетом для публичных ссылок.',
      },
      forcePathStyle: {
        title: 'URL в стиле пути',
        description: 'Нужно некоторым S3-совместимым сервисам, например MinIO.',
      },
      domain: {
        title: 'Собственный домен',
        description:
          'Необязательный собственный HTTPS-домен, привязанный к бакету.',
      },
      internal: {
        title: 'Внутренняя сеть',
        description:
          'Обращаться к OSS через внутреннюю сеть Alibaba Cloud с ECS в том же регионе.',
      },
      credentialsProvider: {
        title: 'Источник учётных данных',
        description:
          'aliyun-ecs-ram-role использует RAM-роль экземпляра ECS вместо AccessKey.',
      },
      roleName: {
        title: 'Имя RAM-роли',
        description:
          'RAM-роль ECS; если пусто, используется роль, привязанная к экземпляру.',
      },
    },
  },
};

export default ruRU;
