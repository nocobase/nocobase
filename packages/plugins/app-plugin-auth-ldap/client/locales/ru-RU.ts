import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/ru-RU.js';

const ruRU: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Имя пользователя и пароль из каталога, их проверяет сервер LDAP',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'Имя пользователя каталога',
    usernamePlaceholder: {
      activeDirectory: 'имя, имя@домен или ДОМЕН\\имя',
      openldap: 'идентификатор пользователя (uid)',
    },
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: 'Вход через каталог выключен.',
    LDAP_UNAVAILABLE:
      'Каталог недоступен. Повторите попытку позже или обратитесь к администратору.',
    LDAP_USER_NOT_PROVISIONED:
      'У вашей учётной записи каталога нет доступа к этому приложению. Обратитесь к администратору.',
    LDAP_ACCOUNT_CONFLICT:
      'Учётная запись с таким адресом электронной почты уже есть. Попросите администратора привязать к ней вход через каталог.',
    LDAP_SIGN_IN_REFUSED: 'Во входе отказано. Обратитесь к администратору.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Только для просмотра. Чтобы изменить настройки, отредактируйте раздел ldap в конфигурации или переменные окружения LDAP_*, затем перезагрузите конфигурацию или перезапустите приложение.',
    enabled: 'Включено',
    disabled: 'Выключено',
    issues: 'Исправьте настройки',
    warnings: 'Проверьте настройки',
    endpointMissing:
      'Вход через LDAP включён, но не подключён в приложении. Добавьте ldap(runtime) из @nocobase/app-plugin-auth-ldap/server в auth.plugins в файле server/config/auth.ts.',
    loading: 'Загрузка',
    loadError: 'Не удалось загрузить настройки LDAP.',
    retry: 'Повторить',
    yes: 'Да',
    no: 'Нет',
    none: 'Не задано',
    connection: {
      title: 'Подключение',
      servers: 'Серверы',
      encryption: 'Шифрование',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Нет (пароли передаются открытым текстом)',
      insecureAllowed:
        'Включён параметр allowInsecureTransport: пароли могут передаваться по сети без шифрования. Используйте его только с тестовым каталогом.',
      certificate: 'Сертификат сервера',
      verified: 'Проверяется',
      verifiedWithCa: 'Проверяется по заданному сертификату ЦС',
      notVerified: 'Не проверяется',
      serviceAccount: 'Служебная учётная запись',
      anonymous: 'Анонимное подключение',
      passwordSet: 'пароль задан',
      passwordMissing: 'пароля нет',
      timeouts: 'Тайм-ауты',
      timeoutValue:
        'подключение {{connect}} мс, операция {{operation}} мс, весь вход {{deadline}} мс',
      clientCertificate: 'Клиентский сертификат',
      clientCertificateSet: 'Задан (предъявляется, если сервер его запросит)',
    },
    users: {
      title: 'Пользователи',
      searchBase: 'База поиска',
      filter: 'Фильтр поиска',
      dnTemplate: 'Шаблон DN для привязки',
      idAttribute: 'Идентификатор для привязки',
      attributes: 'Атрибуты',
      autoCreate: 'Создавать пользователей при первом входе',
      linkExisting: 'Поле для привязки к существующим пользователям',
      syncName: 'Обновлять имя при входе',
      syncEmail: 'Обновлять адрес электронной почты при входе',
      defaultPermissionSets: 'Наборы прав для новых пользователей',
    },
    groups: {
      title: 'Группы и наборы прав',
      mode: 'Источник групп',
      modes: {
        memberOf: 'Атрибут группы ({{attribute}})',
        search: 'Поиск групп',
        none: 'Не читаются',
      },
      nested: 'Вложенные группы',
      matchByName: 'Сопоставлять группы по имени',
      mappings: 'Сопоставление групп с наборами прав',
      missingSet: '(не существует)',
    },
    test: {
      title: 'Проверка подключения',
      description:
        'Для подключения используются указанные настройки и данные служебной учётной записи, если она настроена. Если указать имя пользователя, проверка также покажет его группы и соответствующие наборы прав. Пароль этого пользователя не передаётся, вход от его имени не выполняется.',
      username: 'Имя пользователя (необязательно)',
      run: 'Проверить',
      running: 'Проверка…',
      ok: 'Каталог готов к работе.',
      failed: 'При проверке обнаружены ошибки.',
      error: 'Не удалось выполнить проверку.',
      stages: {
        config: 'Настройки',
        dns: 'Имя хоста',
        connect: 'Подключение',
        tls: 'TLS',
        bind: 'Служебная учётная запись',
        search: 'Поиск',
        groups: 'Группы',
      },
      status: {
        ok: 'Успешно',
        failed: 'Ошибка',
        skipped: 'Пропущено',
      },
      noPermission:
        'Для проверки нужно право «Проверить подключение» для каталога LDAP. У вашей роли его нет.',
      groupsTitle: 'Группы пользователя и наборы прав, которые они дают',
      noSets: 'без набора прав',
    },
    enabledWithErrors: 'Включено, есть ошибки',
  },
  permissions: {
    directory: 'Каталог LDAP',
    testConnection: 'Проверить подключение',
  },
  audit: {
    operations: {
      testConnection: 'Проверить подключение к LDAP',
    },
  },
  issues: {
    BOOLEAN: '— укажите true или false.',
    TEXT: '— укажите текст.',
    ONE_OF: '— укажите одно из значений: {{values}}.',
    PROVIDER_ID:
      '— значение должно начинаться со строчной латинской буквы и содержать только строчные латинские буквы, цифры и дефисы (не более 64 символов).',
    NUMBER_RANGE: '— укажите целое число от {{min}} до {{max}}.',
    URL_LIST: '— укажите URL или список URL.',
    URL_INVALID:
      '— неверный URL сервера {{index}}. Укажите ldap:// или ldaps://, хост и при необходимости порт, без имени пользователя, пароля, пути, запроса и фрагмента.',
    URL_TOO_MANY: '— слишком много серверов. Допустимо не более {{max}}.',
    URL_INSECURE:
      '— сервер {{index}} использует ldap:// без шифрования и без startTls, поэтому пароли передавались бы открытым текстом. Используйте ldaps:// или startTls, а для тестового каталога можно задать allowInsecureTransport.',
    STARTTLS_WITH_LDAPS:
      '— параметр действует только для URL вида ldap://; ldaps:// уже использует шифрование.',
    CERTIFICATE_UNCHECKED:
      '— задано false, поэтому пароли можно перехватить между приложением и каталогом. Укажите вместо этого tls.ca, а для тестового каталога можно задать allowInsecureTransport.',
    INSECURE_ALLOWED:
      '— параметр включён: пароли могут передаваться без шифрования или попасть на непроверенный сервер. Используйте его только с тестовым каталогом.',
    PLACEHOLDER_UNKNOWN:
      '— неизвестная подстановка {{name}}. Допустимы только: {{allowed}}.',
    PLACEHOLDER_MISSING:
      '— нужна подстановка {{placeholders}}, иначе при любом входе будут находиться одни и те же записи.',
    FILTER_SHAPE: '— укажите один фильтр LDAP в скобках.',
    ATTRIBUTE_NAME: '— укажите имя атрибута.',
    IDENTIFIER_UNSUPPORTED:
      '— укажите objectGUID или entryUUID. Другие атрибуты, включая DN и двоичные (например, objectSid), как идентификаторы не поддерживаются.',
    LINK_ATTRIBUTES: '— укажите список из username и email.',
    PERMISSION_SETS: '— укажите список ключей наборов прав.',
    MAPPINGS: '— укажите список вида { group, permissionSets }.',
    MAPPING_NOT_DN:
      '— в записи {{index}} группа указана по имени. Укажите полный DN группы или включите groups.matchByName.',
    MAPPING_INVALID_DN: '— в записи {{index}} неверный DN.',
    MATCH_BY_NAME:
      '— параметр включён: сопоставление по имени охватывает все группы с таким именем в любых подразделениях. Лучше указывать полные DN.',
    REQUIRED: '— обязательный параметр, пока LDAP включён.',
    SEARCH_BASE_REQUIRED:
      '— обязательный параметр, пока LDAP включён и не задан userDnTemplate.',
    BIND_PASSWORD_REQUIRED:
      '— обязательный параметр при заданном bindDn. Укажите LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      '— параметр работает только с Active Directory: в других каталогах нет правила для вложенных групп.',
    CA_UNREADABLE: '— это не текст PEM и не файл, который можно прочитать.',
    AUTHORIZATION_MISSING:
      '— чтобы назначать наборы прав, нужен плагин управления доступом. Зарегистрируйте его или удалите этот параметр.',
    ENDPOINT_MISSING:
      '— задано true, но в auth.plugins нет плагина ldap(runtime). Добавьте ldap(runtime) из @nocobase/app-plugin-auth-ldap/server в auth.plugins в файле server/config/auth.ts.',
    ENDPOINT_DUPLICATE:
      '— задано true, но в auth.plugins несколько ldap(runtime).',
    PERMISSION_SET_MISSING:
      '— указаны несуществующие наборы прав: {{keys}}. Пока они не созданы, пользователи, которым они назначаются, не смогут войти.',
    LABEL: '— укажите непустой текст для языков ({{locales}}).',
    ENDPOINT_FOREIGN:
      '— параметр не действует: ldap(runtime) в auth.plugins создан не с runtime этого приложения. Создайте ldap(runtime) в файле server/config/auth.ts этого приложения с тем runtime, который получает defineAuthConfig({ defaults: (runtime) => … }), и не используйте один экземпляр в нескольких приложениях.',
    ENDPOINT_NOT_SERVED:
      '— задано true, но в службе аутентификации должен быть ровно один ldap(runtime), созданный для этого приложения. Добавьте ldap(runtime) из @nocobase/app-plugin-auth-ldap/server в auth.plugins в файле server/config/auth.ts.',
    PROVIDER_ID_RESERVED:
      '— это значение уже используется как provider id другого способа входа ({{method}}), и привязки учётных записей смешаются. Задайте для LDAP отдельный id, например ldap или ldap-corp.',
    CLIENT_CERT_PAIR:
      '— нужны и tls.cert, и tls.key: клиентский сертификат используется вместе с закрытым ключом.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: '— параметр задан, а tls.key нет.',
    CLIENT_CERT_UNREADABLE:
      '— это не текст PEM и не файл с сертификатом, который можно прочитать.',
    CLIENT_KEY_UNREADABLE:
      '— не удалось прочитать закрытый ключ. Нужен текст PEM или файл с ключом; проверьте также, что пароль ключа (tls.passphrase) задан и верен.',
    CLIENT_KEY_MISMATCH:
      '— закрытый ключ не соответствует сертификату из tls.cert.',
  },
  diagnostics: server.diagnostics,
};

export default ruRU;
