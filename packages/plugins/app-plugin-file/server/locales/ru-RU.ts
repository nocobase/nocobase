import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: 'Локальный диск',
      description:
        'Каталог на сервере. Если серверов несколько, он должен быть общим для них.',
      hint: 'Файлы хранятся в storage/uploads/{{name}}.',
    },
    s3: {
      label: 'S3-совместимое хранилище',
      description:
        'Amazon S3, MinIO, Cloudflare R2 и другие совместимые сервисы.',
      iamRole: 'Роль IAM сервера (учётные данные по умолчанию)',
      credentialsHelp:
        'Выберите роль IAM, если она назначена серверу, например в AWS EC2 или EKS.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Объектное хранилище Alibaba Cloud.',
      ramRole: 'Роль RAM сервера ECS',
    },
    units: { ms: 'мс' },
    fields: {
      accessKeys: 'Ключи доступа',
      bucket: 'Бакет',
      accessKeyId: 'Идентификатор ключа доступа',
      supportsACL: 'Задавать доступ для каждого файла (ACL)',
      supportsACLHelp: 'Отключите, если бакет или сервис не принимает ACL.',
      url: 'Публичный адрес',
      urlHelp:
        'Адрес, по которому веб-сервер отдаёт этот каталог. Если поле пустое, файлы скачиваются через приложение.',
      region: 'Регион',
      regionHelp:
        'Для совместимого сервиса без регионов обычно подходит us-east-1 или auto.',
      endpoint: 'Конечная точка',
      endpointHelp:
        'Только для совместимого сервиса. Для Amazon S3 оставьте пустым.',
      secretAccessKey: 'Секретный ключ доступа',
      cdnUrl: 'Публичный адрес скачивания',
      cdnUrlHelp:
        'CDN или домен перед бакетом, который используется в ссылках на открытые файлы.',
      forcePathStyle: 'Адреса с бакетом в пути',
      forcePathStyleHelp:
        'Выключено: https://bucket.s3.example.com/file. Включено: https://s3.example.com/bucket/file (обычно требуется для MinIO).',
      encryption: 'Шифрование на стороне сервера',
      encryptionHelp: 'Способ, которым хранилище шифрует новые файлы.',
      credentials: 'Учётные данные',
      accessKeySecret: 'Секрет ключа доступа',
      roleName: 'Имя роли',
      roleNameHelp: 'Если поле пустое, используется роль, назначенная серверу.',
      domain: 'Собственный домен',
      domainHelp: 'Домен HTTPS, привязанный к бакету.',
      internal: 'Использовать внутреннюю сеть',
      internalHelp: 'Только для сервера в том же регионе Alibaba Cloud.',
      timeout: 'Время ожидания запроса',
    },
    errors: {
      ossRegion: 'Используйте формат oss-<region>.',
      httpsOrigin: 'Введите адрес https без пути.',
      publicAddress:
        'Введите адрес http или https без имени пользователя и пароля либо путь, начинающийся с /.',
      webAddress:
        'Введите адрес http или https без имени пользователя и пароля.',
    },
  },
  disk: {
    visibility: 'Видимость',
    private: 'Закрытый: для скачивания нужно разрешение',
    public: 'Открытый: скачать может любой, у кого есть ссылка',
    maxFileSize: 'Макс. размер файла',
    megabytes: 'МБ',
  },
  errors: {
    required: 'Введите значение.',
    type: 'Недопустимое значение.',
    option: 'Выберите один из вариантов.',
    min: 'Введите значение не меньше {{min}}.',
    max: 'Введите значение не больше {{max}}.',
    immutable: 'Это нельзя изменить после создания диска.',
    addressChanged: 'Адрес изменён. Введите значение ещё раз.',
    deployment:
      'Это значение задано при развёртывании, и изменить его можно только там.',
    builtin:
      'Это встроенное хранилище: изменить можно только максимальный размер файла.',
  },
};

export default ruRU;
