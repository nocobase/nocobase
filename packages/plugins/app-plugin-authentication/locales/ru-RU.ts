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
    },
  },
};

export default ruRU;
