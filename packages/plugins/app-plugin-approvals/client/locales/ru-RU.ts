import accessRuRU from '../../shared/locales/access.ru-RU.js';
import notificationsRuRU from '../../shared/locales/notifications.ru-RU.js';
import taskCenterUiRuRU from '../extensions/nocobase-task-center-ui/locales/ru-RU.js';
import adminRuRU from './admin.ru-RU.js';
import centerRuRU from './center.ru-RU.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const ruRU: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiRuRU, {
    label: 'Источники задач',
    search: 'Поиск видов заявок',
    noMatches: 'Подходящих видов заявок нет',
    subjects: '{{name}}: виды заявок',
    summary: 'Страница {{page}} из {{pages}}, всего заявок: {{total}}',
  }),
  ...accessRuRU,
  ...notificationsRuRU,
  delivery: {
    pending: 'Ещё не включался',
    unpublished: 'V{{no}} не опубликована',
  },
  fileUsage: 'Вложения согласований',
  nav: {
    center: 'Согласование',
    groupApprovals: 'Согласование',
    admin: 'Согласование',
    administration: 'Администрирование',
    adminDescription:
      'Просмотр поданных заявок и управление маршрутами согласования.',
  },
  center: centerRuRU,
  admin: adminRuRU,
  timeControl: {
    hour: 'Часы',
    minute: 'Минуты',
  },
  actions: {
    close: 'Закрыть',
    done: 'Готово',
  },
  status: {
    loading: 'Загрузка',
  },
};

export default ruRU;
