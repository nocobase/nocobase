import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: 'Создать набор прав',
      assignPermissionSet: 'Назначить набор прав',
      unassignPermissionSet: 'Отменить назначение набора прав',
      updatePermissionSet: 'Изменить набор прав',
      deletePermissionSet: 'Удалить набор прав',
    },
  },
  sections: {
    pages: 'Доступ к страницам',
    page: 'Страницы',
    business: 'Бизнес-операции',
    administration: 'Система и инструменты',
    other: 'Прочее',
  },
  options: {
    roles: {
      title: 'Роли и права',
      view: 'Просмотр',
      create: 'Создание',
      edit: 'Изменение',
      delete: 'Удаление',
      assign: 'Назначение участников',
      humanOnly:
        'Изменение роли меняет права её участников, поэтому менять роли может только пользователь, выполнивший вход.',
    },
    defaultAndSharing: 'Использовать область данных по умолчанию',
    actions: {
      assign: 'Управление назначениями',
      configure: 'Настройка',
      read: 'Чтение',
      create: 'Создание',
      update: 'Изменение',
      delete: 'Удаление',
      access: 'Доступ',
    },
    settingsModules: {
      authorization: 'Права доступа',
    },
    pages: {
      all: 'Все страницы',
      allDescription:
        'Разрешить доступ ко всем страницам, включая добавленные позже.',
    },
    settings: {
      'permission-sets': 'Наборы прав',
      'authentication-settings': 'Вход и аутентификация',
    },
    subjectTypes: {
      authenticated: 'Все пользователи, выполнившие вход',
      authenticatedDescription:
        'Применяется ко всем пользователям с действующим сеансом входа.',
      user: 'Пользователи',
    },
    recordAccessPolicies: {
      allRecords: 'Все записи',
      recordsIOwn: 'Записи, которыми я владею',
      recordsICreated: 'Записи, созданные мной',
      customFilter: 'Свой фильтр',
      customFilterHint: 'Отбор записей по заданным вами условиям.',
    },
  },
};

export default ruRU;
