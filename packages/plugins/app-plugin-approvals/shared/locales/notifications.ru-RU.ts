import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsRuRU: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: 'Согласование',
    category: 'Согласование',
    todo: {
      name: 'Задачи согласования',
      trigger:
        'Заявка ждёт ваших действий, или для задачи нужно назначить исполнителя.',
    },
    cc: {
      name: 'Копии заявок',
      trigger: 'Вам отправлена копия заявки.',
    },
    result: {
      name: 'Результаты согласования',
      trigger:
        'Ваша заявка согласована, отклонена, возвращена или принудительно завершена.',
    },
    recipients:
      'Исполнители, получатели копии или инициатор; если исполнитель не найден — администраторы.',
    businessRule:
      'Отправляется один раз по каждой задаче или результату через каналы, выбранные администратором согласования.',
    languagePolicy: 'Каждый получатель видит уведомление на своём языке.',
    variables: {
      title: 'Краткое описание события',
      body: 'Текст уведомления',
    },
  },
  audit: {
    operations: {
      executeAction: 'Выполнение дополнительного действия с заявкой',
      terminate: 'Принудительное завершение заявки',
      handover: 'Передача дел по согласованию',
      publish: 'Публикация маршрута согласования',
      createVersion: 'Создание версии маршрута',
      editVersion: 'Изменение версии маршрута',
      deleteVersion: 'Удаление версии маршрута',
      activate: 'Выбор используемой версии маршрута',
      rollback: 'Откат маршрута согласования',
      deleteFlow: 'Удаление маршрута согласования',
      settings: 'Изменение настроек маршрута согласования',
      copyVersion: 'Копирование версии маршрута согласования',
      versionEnv: 'Назначение участников для версии маршрута',
      importPackages: 'Импорт пакетов согласования',
      retryExternalSync: 'Повтор внешней синхронизации заявки',
    },
  },
};

export default notificationsRuRU;
