import type { SchedulerResource } from './en-US.js';

const ruRU: SchedulerResource = {
  nav: {
    automation: 'Автоматизация',
  },
  authorization: {
    title: 'Расписания',
    read: 'Просмотр',
    manage: 'Управление',
  },
  jobs: {
    pruneOccurrences: {
      title: 'Очистка истории запусков по расписанию',
      description:
        'Удаляет запуски старше срока хранения и ограничивает число запусков каждого расписания; неудачные запуски хранятся весь срок хранения.',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Включить расписание',
      disableSchedule: 'Отключить расписание',
      runSchedule: 'Запустить расписание сейчас',
      retryOccurrence: 'Повторить запуск',
      updateConfig: 'Изменить настройки планировщика',
    },
  },
};

export default ruRU;
