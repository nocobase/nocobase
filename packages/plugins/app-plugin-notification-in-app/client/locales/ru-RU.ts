import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  inbox: {
    title: 'Входящие',
    views: {
      all: 'Все',
      unread: 'Непрочитанные',
      todo: 'Ожидают действий',
    },
    categories: 'Категории',
    notificationCategories: 'Категории уведомлений',
    readAll: 'Отметить все как прочитанные',
    readAllFailed:
      'Не удалось отметить все как прочитанные. Повторите попытку позже.',
    open: 'Открыть',
    actions: {
      read: 'Отметить как прочитанное',
      unread: 'Отметить как непрочитанное',
      delete: 'Удалить',
    },
    tabs: {
      today: 'Сегодня',
      info: 'Ранее',
      decision: 'Ожидают действий',
    },
    actionsFor: 'Действия для «{{title}}»',
    allRead: 'Всё отмечено как прочитанное',
    back: 'Назад к списку',
    cancel: 'Отмена',
    clearFilter: 'Сбросить фильтр',
    count: '×{{count}}',
    deleted: 'Удалено',
    description: 'Уведомления и запросы, адресованные вам.',
    empty: {
      decision: 'Нет решений, требующих ваших действий',
      info: 'Нет уведомлений',
      todo: 'Нет задач, требующих ваших действий',
      unread: 'Непрочитанных нет',
    },
    emptyAll: 'Здесь пусто',
    emptyDescription:
      'Здесь появляются отправленные вам уведомления и запросы.',
    filters: 'Фильтры входящих',
    forbidden: 'У вас нет прав на это действие.',
    keyMove: 'Навигация',
    keyOpen: 'Открыть',
    kinds: {
      all: 'Все типы',
      decision: 'Решения',
      info: 'Ранее',
      label: 'Тип',
      today: 'Сегодня',
    },
    detailsUnavailable: 'Не удалось загрузить некоторые сведения о входящих.',
    loadFailed: 'Не удалось загрузить входящие',
    loadFailedDescription: 'Проверьте подключение и повторите попытку.',
    loadMore: 'Загрузить ещё',
    loading: 'Загрузка',
    noMatchDescription: 'Сбросьте фильтр, чтобы увидеть все типы.',
    nothingSelected: 'Выберите элемент, чтобы посмотреть его',
    notification: 'Уведомление',
    outcomes: {
      approved: 'Согласовано',
      rejected: 'Отклонено',
      withdrawn: 'Отозвано',
    },
    pendingDecisions: 'Ожидают: {{count}}',
    request: {
      approve: 'Согласовать',
      commentFor: '{{action}}: {{title}}',
      commentPlaceholder: 'Введите сообщение…',
      newLine: '— новая строка',
      quickSend: '— отправить',
      reject: 'Отклонить',
    },
    requestFailed: 'Не удалось выполнить запрос. Повторите попытку.',
    resolved: 'Обработано',
    retry: 'Повторить',
    unread: 'Непрочитанное',
    unreadCount: 'Непрочитанных: {{count}}',
  },
  inboxButton: {
    title: 'Входящие',
    viewAll: 'Открыть входящие',
    empty: 'Сообщений пока нет',
    pending: 'Входящие, ожидают: {{count}}',
    recent: 'Последние сообщения',
    unread: 'Входящие, непрочитанных: {{count}}',
  },
  nav: {
    inbox: 'Входящие',
  },
  common: { loading: 'Загрузка' },
};

export default ruRU;
