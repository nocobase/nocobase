import type { SchedulerResource } from './en-US.js';

const ruRU: SchedulerResource = {
  nav: {
    automation: 'Автоматизация',
  },
  authorization: {
    title: 'Задачи по расписанию',
    read: 'Просмотр',
    manage: 'Управление',
  },
  jobs: {
    pruneOccurrences: {
      title: 'Очистка истории запусков',
      description:
        'Удаляет запуски старше срока хранения и следит, чтобы их число по каждой задаче не превышало лимит. Запуски с ошибкой хранятся весь срок.',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Включить задачу по расписанию',
      disableSchedule: 'Отключить задачу по расписанию',
      runSchedule: 'Запустить задачу по расписанию вне графика',
      retryOccurrence: 'Повторить запуск задачи по расписанию',
      updateConfig: 'Изменить настройки задач по расписанию',
    },
  },
};

export default ruRU;
