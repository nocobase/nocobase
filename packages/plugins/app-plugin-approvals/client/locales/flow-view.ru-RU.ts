import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: 'Схема маршрута',
    zoom: 'Масштаб',
    zoomIn: 'Увеличить',
    zoomOut: 'Уменьшить',
    zoomReset: 'Сбросить масштаб',
    fit: 'По размеру экрана',
    applicant: 'Инициатор',
    initiators: 'Подают:',
    ccTo: 'Кому копия',
    approvers: 'Согласующие',
    handlers: 'Исполнители',
    end: 'Конец',
    emptyBranch: 'В этой ветке нет этапов',
    priority: 'Приоритет {{n}}',
    fallback: 'Ветка по умолчанию',
    fallbackSummary: 'Остальные случаи',
  },
  nodeTypes: {
    start: 'Подача',
    approve: 'Согласование',
    handle: 'Исполнение',
    branch: 'Условие',
    cc: 'Копия',
  },
  people: {
    allUsers: 'Все пользователи',
    missing: 'Никто не назначен',
    roleEmpty: 'В роли нет участников',
    rolesCount_one: '{{count}} роль',
    rolesCount_few: '{{count}} роли',
    rolesCount_many: '{{count}} ролей',
    rolesCount_other: '{{count}} роли',
    usersCount_one: '{{count}} пользователь',
    usersCount_few: '{{count}} пользователя',
    usersCount_many: '{{count}} пользователей',
    usersCount_other: '{{count}} пользователя',
    role: 'Роль «{{role}}»',
    specific: 'Назначены: {{names}}',
    applicant: 'Инициатор',
    subject: 'инициатора',
    andMore_one: '{{names}} и ещё {{count}}',
    andMore_few: '{{names}} и ещё {{count}}',
    andMore_many: '{{names}} и ещё {{count}}',
    andMore_other: '{{names}} и ещё {{count}}',
    separator: ', ',
  },
  modes: {
    any: 'Достаточно одного',
    all: 'Все',
    seq: 'Все по очереди',
  },
  tags: {
    draft: 'Можно сохранить черновик',
    return: 'Можно вернуть',
  },
  details: {
    branches: 'Ветки',
    condition: 'Условие',
    steps_one: '{{count}} этап',
    steps_few: '{{count}} этапа',
    steps_many: '{{count}} этапов',
    steps_other: '{{count}} этапа',
    noSteps: 'Этапов нет',
  },
  fields: {
    empty: 'В этой версии нет полей формы.',
  },
  notifications: {
    title: 'Уведомления',
    description:
      'Кого и о чём уведомляют и по каким каналам, если они настроены в приложении.',
    event: 'Событие',
    recipients: 'Получатели',
    channels: 'Каналы',
    customized:
      'Для этой версии заданы собственные каналы в notifications.json или на этапах. Они начнут действовать после установки «Согласование Pro»; до этого используются каналы, указанные ниже.',
    events: {
      todo: 'Поступила задача',
      cc: 'Отправлена копия',
      approved: 'Согласована',
      rejected: 'Отклонена',
      returned: 'Возвращена',
    },
    eventRecipients: {
      todo: 'Исполнители этапа',
      cc: 'Получатели копии',
      approved: 'Инициатор',
      rejected: 'Инициатор',
      returned: 'Инициатор',
    },
    channelNames: {
      'in-app': 'Уведомление в приложении',
      email: 'Электронная почта',
      'web-push': 'Push в браузере',
    },
  },
};

export default flowView;
