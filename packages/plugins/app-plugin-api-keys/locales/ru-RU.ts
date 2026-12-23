import type { AuditLocaleResource } from './en-US.js';

const ruRU: AuditLocaleResource = {
  authenticator: {
    label: 'Ключ API',
  },
  audit: {
    operations: {
      createPersonalKey: 'Создать личный API-ключ',
      rotatePersonalKey: 'Перевыпустить личный API-ключ',
      revokePersonalKey: 'Отозвать личный API-ключ',
      revokeMemberKey: 'Отозвать личный API-ключ участника',
      updateRules: 'Изменить правила API-ключей',
      createSystemKey: 'Создать системный API-ключ',
      updateSystemKey: 'Изменить системный API-ключ',
      replaceSystemKeyPermissions: 'Заменить права системного API-ключа',
      rotateSystemKey: 'Перевыпустить системный API-ключ',
      disableSystemKey: 'Отключить системный API-ключ',
      enableSystemKey: 'Включить системный API-ключ',
      deleteSystemKey: 'Удалить системный API-ключ',
    },
  },
};

export default ruRU;
