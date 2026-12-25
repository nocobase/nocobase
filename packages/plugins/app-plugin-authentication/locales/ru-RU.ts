import type { AuditLocaleResource } from './en-US.js';

const ruRU: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: 'Войти',
      signInWithEmail: 'Войти по электронной почте',
      signInWithUsername: 'Войти по имени пользователя',
      signUp: 'Зарегистрироваться',
      signOut: 'Выйти',
      changePassword: 'Изменить пароль',
      resetPassword: 'Задать новый пароль',
      updateProfile: 'Изменить профиль',
      createApiKey: 'Создать API-ключ',
      revokeApiKey: 'Отозвать API-ключ',
      signInWithProvider: 'Войти через внешний сервис',
      requestPasswordReset: 'Запросить смену забытого пароля',
      changeEmail: 'Изменить адрес электронной почты',
      deleteAccount: 'Удалить учётную запись',
      revokeSessions: 'Завершить сеансы',
      linkAccount: 'Привязать учётную запись',
      unlinkAccount: 'Отвязать учётную запись',
      deviceAuthorization: 'Подтвердить вход на устройстве',
      twoFactor: 'Двухфакторная аутентификация',
      passkey: 'Ключ доступа',
      testAuthenticator: 'Проверить способ входа',
    },
  },
  authenticators: {
    types: {
      username: 'Вход по имени пользователя',
      deviceAuthorization: 'Вход из командной строки',
      bearer: 'Bearer-токен',
      social: 'Вход через соцсети',
      oidc: 'Единый вход (OIDC)',
    },
    fields: {
      verificationUri: 'Страница подтверждения',
      verificationUriHint: 'Где подтверждают вход, например /device.',
      expiresIn: 'Срок действия кода',
      expiresInHint: 'Сколько времени код можно подтвердить, например 10m.',
      interval: 'Интервал опроса',
      intervalHint:
        'Как часто командная строка запрашивает результат, например 5s.',
      clientIds: 'Разрешённые клиенты',
      clientIdsHint:
        'Клиенты командной строки, которым разрешено запрашивать вход. Если пусто, nocobase-cli.',
      provider: 'Провайдер',
      clientId: 'ID клиента',
      clientSecret: 'Секрет клиента',
      tenantId: 'ID клиента Entra (tenant)',
      tenantIdHint:
        'Только для Microsoft: организация Entra ID, учётным записям которой разрешён вход.',
      signUp: 'Неизвестные учётные записи',
      signUpHint:
        'Создаётся ли пользователь при входе с ещё не привязанной учётной записью или войти могут только существующие пользователи.',
      label: 'Название на странице входа',
      labelHint:
        'Текст кнопки входа. Если пусто, используется имя способа входа.',
      discoveryUrl: 'URL обнаружения',
      discoveryUrlHint:
        'Адрес конфигурации OpenID Connect провайдера. Остальные адреса определяются автоматически.',
      authorizationUrl: 'URL авторизации',
      authorizationUrlHint:
        'Только для провайдера без URL обнаружения, вместе с URL токена.',
      tokenUrl: 'URL токена',
      userInfoUrl: 'URL сведений о пользователе',
      scopes: 'Области доступа',
      scopesHint:
        'Что приложение запрашивает у провайдера. Если пусто, openid, profile и email.',
      pkce: 'PKCE',
      pkceHint:
        'Не даёт другим использовать код входа. Отключайте, только если провайдер это не поддерживает.',
    },
    signUp: {
      create: 'Создать пользователя',
      existing: 'Входить могут только существующие пользователи',
    },
    hints: {
      callbackUrl: 'URL обратного вызова',
      savedNotInUse: 'Сохранено, но не используется: {{message}}',
      shadowed:
        'Значение задано переменной окружения: {{paths}}. Удалите её, чтобы изменить значение здесь.',
    },
    usedBy: {
      notificationChannel: 'Канал уведомлений: {{name}}',
    },
    test: {
      connected: 'Соединение работает.',
      failed: 'Не удалось подключиться.',
      unreachable: 'Провайдер недоступен. Проверьте адрес и сеть.',
      discoveryInvalid:
        'Адрес не вернул корректную конфигурацию OpenID Connect. Проверьте URL обнаружения.',
      credentialsRejected: 'Провайдер отклонил ID или секрет клиента.',
      tokenEndpointFailed:
        'Адрес токена провайдера ответил не так, как ожидалось. Проверьте URL токена.',
    },
    problems: {
      duration: '{{label}}: укажите длительность, например 30s, 10m или 1h.',
    },
    errors: {
      readOnly: 'Это приложение не может менять конфигурацию во время работы.',
      notFound: 'Нет способа входа с именем {{name}}.',
      nameTaken: 'Имя {{name}} занято. Выберите другое.',
      typeUnknown:
        'Ни один плагин этого приложения не предоставляет тип {{type}}.',
      singletonExists:
        'Разрешён только один способ этого типа, и {{name}} уже существует.',
      notRestorable: '{{name}} добавлен здесь, поэтому восстанавливать нечего.',
      notDeletable:
        '{{name}} нельзя удалить: он задан при развёртывании. Вместо этого отключите его.',
      inUse:
        '{{name}} используется: {{labels}}. Сначала выберите там другой способ входа.',
      identityChange:
        'После этого изменения связанные учётные записи ({{total}}) могут потерять возможность входа. Подтвердите, чтобы продолжить.',
      lastSignInMethod:
        'Это последний доступный способ входа. Сначала включите другой.',
      secretRequired:
        'Адрес относится к другому серверу, поэтому секрет нужно ввести заново. Если секрет задан при развёртывании, измените адрес там же.',
      testLimited: 'Слишком много проверок соединения. Повторите через минуту.',
      testUnsupported:
        'Для способов входа типа {{type}} нет проверки соединения.',
      invalid: '{{name}} нельзя использовать с этими настройками: {{message}}',
    },
  },
};

export default ruRU;
