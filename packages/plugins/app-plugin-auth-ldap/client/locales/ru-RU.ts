import type { AuthLdapResource } from './en-US.js';

const ruRU: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Имя пользователя и пароль каталога, проверяются LDAP-сервером',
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
    LDAP_SIGN_IN_DISABLED: 'Вход через каталог не включён.',
    LDAP_UNAVAILABLE:
      'Каталог недоступен. Повторите попытку позже или обратитесь к администратору.',
    LDAP_USER_NOT_PROVISIONED:
      'У вашей учётной записи каталога нет доступа к этому приложению. Обратитесь к администратору.',
    LDAP_ACCOUNT_CONFLICT:
      'Учётная запись с таким адресом электронной почты уже существует. Попросите администратора связать их.',
    LDAP_SIGN_IN_REFUSED: 'Этот вход отклонён. Обратитесь к администратору.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Только чтение. Измените раздел ldap в конфигурации или переменные окружения LDAP_*, затем перезагрузите конфигурацию или перезапустите приложение.',
    enabled: 'Включено',
    disabled: 'Выключено',
    issues: 'Исправьте конфигурацию',
    warnings: 'Проверьте конфигурацию',
    endpointMissing:
      'Вход через LDAP включён, но приложение его не обслуживает: добавьте ldap(runtime) из @nocobase/app-plugin-auth-ldap/server в auth.plugins в server/config/auth.ts.',
    loading: 'Загрузка',
    loadError: 'Не удалось загрузить настройки LDAP.',
    retry: 'Повторить',
    yes: 'Да',
    no: 'Нет',
    none: 'Нет',
    connection: {
      title: 'Подключение',
      servers: 'Серверы',
      encryption: 'Шифрование',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Нет (пароли передаются открытым текстом)',
      insecureAllowed:
        'allowInsecureTransport включён: пароли могут передаваться по сети без шифрования. Используйте его только с тестовым каталогом.',
      certificate: 'Сертификат сервера',
      verified: 'Проверяется',
      verifiedWithCa: 'Проверяется по настроенному CA',
      notVerified: 'Не проверяется',
      serviceAccount: 'Служебная учётная запись',
      anonymous: 'Анонимно',
      passwordSet: 'пароль задан',
      passwordMissing: 'пароля нет',
      timeouts: 'Тайм-ауты',
      timeoutValue:
        'подключение {{connect}} мс, операция {{operation}} мс, весь вход {{deadline}} мс',
      clientCertificate: 'Клиентский сертификат',
      clientCertificateSet:
        'Задан (предъявляется серверам, которые его запрашивают)',
    },
    users: {
      title: 'Пользователи',
      searchBase: 'База поиска',
      filter: 'Фильтр поиска',
      dnTemplate: 'Шаблон DN для привязки',
      idAttribute: 'Связь по',
      attributes: 'Атрибуты',
      autoCreate: 'Создавать пользователей при первом входе',
      linkExisting: 'Связывать существующих пользователей по',
      syncName: 'Обновлять имя при входе',
      syncEmail: 'Обновлять адрес электронной почты при входе',
      defaultPermissionSets: 'Наборы разрешений для новых пользователей',
    },
    groups: {
      title: 'Группы и наборы разрешений',
      mode: 'Группы из',
      modes: {
        memberOf: 'Атрибут групп ({{attribute}})',
        search: 'Поиск групп',
        none: 'Не читаются',
      },
      nested: 'Вложенные группы',
      matchByName: 'Сопоставлять группы по имени',
      mappings: 'Сопоставление групп',
      missingSet: '(не существует)',
    },
    test: {
      title: 'Проверить подключение',
      description:
        'Подключается с указанными выше настройками и выполняет вход сервисной учетной записью. Введите имя пользователя, чтобы также найти этого пользователя и показать его группы и наборы разрешений, которые они дают. Пароль не передается, и никто не входит в систему.',
      username: 'Имя пользователя (необязательно)',
      run: 'Проверить',
      running: 'Проверка…',
      ok: 'Каталог можно использовать.',
      failed: 'Проверка не пройдена.',
      error: 'Не удалось выполнить проверку.',
      stages: {
        config: 'Конфигурация',
        dns: 'Имя хоста',
        connect: 'Подключение',
        tls: 'TLS',
        bind: 'Служебная учётная запись',
        search: 'Поиск',
        groups: 'Группы',
      },
      status: {
        ok: 'Пройдено',
        failed: 'Не пройдено',
        skipped: 'Пропущено',
      },
      noPermission:
        'Для проверки подключения нужно разрешение «Проверить подключение» каталога LDAP, которого нет у вашей роли.',
      groupsTitle: 'Группы пользователя и наборы разрешений, которые они дают',
      noSets: 'нет набора разрешений',
    },
    enabledWithErrors: 'Включено, есть ошибки',
  },
  permissions: {
    directory: 'Каталог LDAP',
    testConnection: 'Проверить подключение',
    humanOnly:
      'Проверка выполняет привязку служебной учётной записи каталога; запустить её может только человек.',
  },
  audit: {
    operations: {
      testConnection: 'Проверить подключение к LDAP',
    },
  },
  issues: {
    BOOLEAN: 'должно быть true или false.',
    TEXT: 'должно быть текстом.',
    ONE_OF: 'должно быть одним из значений: {{values}}.',
    PROVIDER_ID:
      'должно начинаться со строчной буквы и содержать только строчные буквы, цифры и дефисы (не более 64).',
    NUMBER_RANGE: 'должно быть целым числом от {{min}} до {{max}}.',
    URL_LIST: 'должно быть URL или списком URL.',
    URL_INVALID:
      'сервер {{index}} не является URL ldap:// или ldaps:// из хоста и необязательного порта; в нём не должно быть имени пользователя, пароля, пути, запроса или фрагмента.',
    URL_TOO_MANY: 'содержит более {{max}} серверов.',
    URL_INSECURE:
      'сервер {{index}} использует незашифрованный ldap:// без startTls, поэтому пароли передавались бы по сети открытым текстом. Используйте ldaps:// или startTls либо задайте allowInsecureTransport для тестового каталога.',
    STARTTLS_WITH_LDAPS:
      'применяется только к URL ldap://; URL ldaps:// уже зашифрован.',
    CERTIFICATE_UNCHECKED:
      'имеет значение false, поэтому любой, кто находится между приложением и каталогом, может прочитать пароли. Вместо этого настройте tls.ca либо задайте allowInsecureTransport для тестового каталога.',
    INSECURE_ALLOWED:
      'включён: пароли могут передаваться по сети без шифрования или попасть на непроверенный сервер. Используйте его только с тестовым каталогом.',
    PLACEHOLDER_UNKNOWN:
      'использует заполнитель {{name}}; можно использовать только {{allowed}}.',
    PLACEHOLDER_MISSING:
      'должно использовать {{placeholders}}, иначе каждый вход будет соответствовать одним и тем же записям.',
    FILTER_SHAPE: 'должно быть одним LDAP-фильтром в скобках.',
    ATTRIBUTE_NAME: 'должно быть именем атрибута.',
    IDENTIFIER_UNSUPPORTED:
      'должно быть objectGUID или entryUUID; другие атрибуты, включая DN и двоичные, такие как objectSid, не поддерживаются в качестве идентификаторов.',
    LINK_ATTRIBUTES: 'должно быть списком из username и email.',
    PERMISSION_SETS: 'должно быть списком ключей наборов разрешений.',
    MAPPINGS: 'должно быть списком { group, permissionSets }.',
    MAPPING_NOT_DN:
      'запись {{index}} указывает группу по имени; укажите полный DN группы или включите groups.matchByName.',
    MAPPING_INVALID_DN: 'запись {{index}} не является допустимым DN.',
    MATCH_BY_NAME:
      'включён: сопоставление по имени охватывает все группы с этим именем в любых подразделениях. Предпочтительнее полные DN.',
    REQUIRED: 'обязательно, пока LDAP включён.',
    SEARCH_BASE_REQUIRED:
      'обязательно, пока LDAP включён, если не задан userDnTemplate.',
    BIND_PASSWORD_REQUIRED:
      'обязательно при использовании bindDn; задайте LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      'требует Active Directory; в других каталогах нет правила транзитивного членства.',
    CA_UNREADABLE: 'не является ни текстом PEM, ни читаемым файлом.',
    AUTHORIZATION_MISSING:
      'требует плагин авторизации для назначения наборов разрешений; зарегистрируйте его или удалите настройку.',
    ENDPOINT_MISSING:
      'имеет значение true, но в auth.plugins нет плагина ldap(runtime). Добавьте ldap(runtime) из @nocobase/app-plugin-auth-ldap/server в auth.plugins в server/config/auth.ts.',
    ENDPOINT_DUPLICATE:
      'имеет значение true, но в auth.plugins больше одного ldap(runtime).',
    PERMISSION_SET_MISSING:
      'указывает несуществующие наборы разрешений: {{keys}}. Вход пользователей, которые получили бы их, отклоняется, пока они не созданы.',
    LABEL: 'должно сопоставлять локали ({{locales}}) с непустым текстом.',
    ENDPOINT_FOREIGN:
      'не может применяться: в auth.plugins есть ldap(runtime), созданный не с runtime этого приложения. Создайте его в server/config/auth.ts этого приложения как ldap(runtime) с runtime, который получает defineAuthConfig({ defaults: (runtime) => … }), и не используйте один экземпляр в нескольких приложениях.',
    ENDPOINT_NOT_SERVED:
      'имеет значение true, но служба аутентификации не обслуживает ровно одну конечную точку ldap(runtime), созданную для этого приложения. Добавьте ldap(runtime) из @nocobase/app-plugin-auth-ldap/server в auth.plugins в server/config/auth.ts.',
    PROVIDER_ID_RESERVED:
      'уже является provider id учётных записей другого способа входа ({{method}}), и LDAP делил бы с ним связи учётных записей. Задайте LDAP собственный id, например ldap или ldap-corp.',
    CLIENT_CERT_PAIR:
      'требует и tls.cert, и tls.key: клиентский сертификат предъявляется вместе с закрытым ключом.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: 'задан, а tls.key — нет.',
    CLIENT_CERT_UNREADABLE:
      'не является ни текстом PEM, ни читаемым файлом с сертификатом.',
    CLIENT_KEY_UNREADABLE:
      'не является ни текстом PEM, ни читаемым файлом с закрытым ключом, либо его пароль (tls.passphrase) не задан или неверен.',
    CLIENT_KEY_MISMATCH: 'не является закрытым ключом сертификата из tls.cert.',
  },
  diagnostics: {
    CONNECTION_REFUSED: 'Сервер отклонил подключение.',
    HOST_NOT_FOUND: 'Не удалось разрешить имя хоста.',
    HOST_UNREACHABLE: 'Хост недоступен.',
    CONNECTION_CLOSED: 'Сервер закрыл подключение.',
    TIMEOUT: 'Сервер не ответил вовремя.',
    TLS_FAILED:
      'Не удалось выполнить TLS-рукопожатие: сертификат сервера не является доверенным или не соответствует имени хоста.',
    STARTTLS_FAILED:
      'Не удалось выполнить StartTLS: сервер отклонил его, либо его сертификат не является доверенным или не соответствует имени хоста.',
    SERVICE_BIND_REFUSED:
      'Каталог отклонил служебную учётную запись (bindDn / bindPassword).',
    BIND_FAILED: 'Привязка не удалась, результат LDAP {{result}}.',
    SEARCH_BASE_MISSING: 'База поиска пользователей не существует.',
    SEARCH_FAILED: 'Поиск не удался, результат LDAP {{result}}.',
    GROUPS_FAILED:
      'Не удалось прочитать группы пользователя, результат LDAP {{result}}.',
    CA_UNREADABLE: 'Не удаётся прочитать файл сертификата CA.',
    INSECURE_TRANSPORT:
      'Сервер {{index}} не зашифрован, а allowInsecureTransport выключен.',
    NO_SERVER: 'Не настроен ни один пригодный URL сервера.',
    DEADLINE_EXCEEDED: 'Каталог не завершил работу в отведённое время.',
    LDAP_RESULT: 'Сервер ответил результатом LDAP {{result}}.',
    UNKNOWN: 'Не удалось использовать каталог.',
    USER_NOT_FOUND: 'Ни один пользователь не соответствует фильтру.',
    USER_AMBIGUOUS:
      'Фильтру соответствует более одного пользователя; сделайте так, чтобы он находил одну запись.',
    USER_DISABLED: 'Пользователь отключён в каталоге.',
    USER_NO_IDENTIFIER:
      'У пользователя нет пригодного идентификатора {{attribute}}.',
    USER_REFUSED: 'Пользователь не может войти.',
    NOT_REACHED: 'Не достигнуто.',
    RESOLVED: 'Разрешено.',
    PARTLY_RESOLVED: 'Разрешено; не разрешены: {{hosts}}.',
    CONNECTED: 'Подключено к {{url}}.',
    CONNECTED_STARTTLS: 'Подключено к {{url}}, TLS запущен.',
    SERVICE_BOUND: 'Служебная учётная запись выполнила вход.',
    ANONYMOUS_BOUND: 'Выполнена анонимная привязка.',
    NO_SEARCH_BASE:
      'Нет базы поиска пользователей: пользователи привязываются напрямую по шаблону DN.',
    SEARCH_BASE_READABLE: 'База поиска пользователей доступна для чтения.',
    USER_FOUND: 'Найден {{dn}}.',
    GROUPS_NOT_READ: 'Группы не читаются.',
    GROUPS_COUNTED: 'Групп: {{count}}.',
    GROUPS_INCOMPLETE:
      'Не удалось полностью прочитать группы пользователя: каталог вернул неполный список или сослался на другой сервер.',
    GROUPS_USERNAME_MISSING:
      'Фильтру поиска групп нужен атрибут {{attribute}} пользователя, который каталог не вернул.',
    DN_TEMPLATE_NOT_TESTED:
      'Пользователи выполняют привязку напрямую по шаблону DN; введите имя пользователя, чтобы прочитать соответствующую запись.',
    DN_TEMPLATE_UNREADABLE:
      'Записи {{dn}} нет или её нельзя прочитать без пароля пользователя, поэтому поиск и группы не проверялись.',
    GROUPS_MAPPING_AMBIGUOUS:
      'Сопоставление по имени {{group}} подходит к нескольким группам пользователя, поэтому его вход будет отклонён. Сопоставьте эти группы по полному DN.',
    STRONGER_AUTH_REQUIRED:
      'Каталог отклоняет простую привязку на этом соединении (strongerAuthRequired): используйте ldaps:// или startTls; контроллер домена, требующий подписи LDAP, отклоняет её по незашифрованному LDAP.',
    CLIENT_CERT_UNREADABLE:
      'Не удаётся прочитать клиентский сертификат или его ключ (tls.cert, tls.key).',
    CLIENT_CERT_REQUIRED:
      'Сервер закрыл соединение во время согласования TLS: возможно, он требует клиентский сертификат, а он не настроен (tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      'Сервер закрыл соединение после предъявления клиентского сертификата: он не принимает этот сертификат (выдан не доверенным ЦС, просрочен или отозван).',
  },
};

export default ruRU;
