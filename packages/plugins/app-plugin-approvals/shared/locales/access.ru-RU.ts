import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessRuRU: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      'Действует только при установленном расширении «Согласование Pro». Право сохранено, чтобы роли, получившие его, пока расширение было установлено, продолжали загружаться. Отключите его, если не планируете снова устанавливать «Согласование Pro».',
    businesses: {
      flows: {
        title: 'Маршруты согласования',
        description:
          'Описания маршрутов согласования, их черновики, версии и настройки.',
        actions: {
          view: {
            title: 'Просмотр маршрутов согласования',
          },
          manage: {
            title: 'Управление маршрутами согласования',
            description:
              'Создание и настройка процессов, запуск тестов и импорт версий-кандидатов без кода.',
          },
          code: {
            title: 'Изменение кода согласования',
            description:
              'Создание и импорт пользовательских страниц и хуков с системными правами доступа к базе данных.',
          },
          publish: {
            title: 'Публикация процессов согласования',
            description:
              'Переключение версий, включение и отключение процессов и разрешение прямого изменения активной версии.',
          },
          configure: {
            title: 'Назначение участников согласования',
          },
          delete: {
            title: 'Удаление маршрутов согласования',
          },
        },
      },
      documents: {
        title: 'Заявки',
        description:
          'Все заявки по всем маршрутам и действия администратора с ними.',
        actions: {
          view: {
            title: 'Просмотр всех заявок',
          },
          manage: {
            title: 'Управление заявками',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: 'Передача задач согласования' },
        },
      },
    },
  },
};

export default accessRuRU;
