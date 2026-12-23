import type { AuditLocaleResource } from './en-US.js';

const ruRU: AuditLocaleResource = {
  authenticator: {
    label: 'Ключ API',
  },
  audit: {
    operations: {
      createPersonalKey: 'Создать личный ключ API',
      rotatePersonalKey: 'Выполнить ротацию личного ключа API',
      revokePersonalKey: 'Отозвать личный ключ API',
      revokeMemberKey: 'Отозвать личный ключ API участника',
      updateRules: 'Обновить правила ключей API',
      createSystemKey: 'Создать системный ключ API',
      updateSystemKey: 'Изменить системный ключ API',
      replaceSystemKeyPermissions: 'Заменить разрешения системного ключа API',
      rotateSystemKey: 'Выполнить ротацию системного ключа API',
      disableSystemKey: 'Отключить системный ключ API',
      enableSystemKey: 'Включить системный ключ API',
      deleteSystemKey: 'Удалить системный ключ API',
    },
  },
};

export default ruRU;
