import type { TaskCenterUiLocale } from './en-US.js';

const ruRU: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: 'Источники задач',
      search: 'Поиск типов задач',
      noMatches: 'Подходящих типов задач нет',
      clearSearch: 'Очистить поиск',
      expand: 'Развернуть: {{name}}',
      collapse: 'Свернуть: {{name}}',
      subjects: '{{name}}: типы задач',
      pending: 'К выполнению: {{count}}',
    },
    tabs: {
      pending: 'К выполнению',
      closed: 'Завершённые',
      all: 'Все',
    },
    groups: {
      today: 'Сегодня',
      yesterday: 'Вчера',
      earlier: 'Ранее',
    },
    time: {
      received: 'Поступило: {{time}}',
      closed: 'Завершено: {{time}}',
    },
    selection: {
      select: 'Выбрать «{{name}}»',
      lockedTask:
        '«{{name}}» нельзя выбрать: уже выбраны задачи типа «{{type}}», а вместе можно выбрать только задачи одного типа',
      otherType:
        'Уже выбраны задачи типа «{{type}}»; вместе можно выбрать только задачи одного типа',
      unsupportedTask: 'Для «{{name}}» нет групповых действий',
      unsupported: 'Задачи этого типа обрабатываются по одной',
    },
    bulk: {
      label: 'Групповые действия',
      selected: 'Выбрано: {{count}}',
      clear: 'Снять выделение',
      cancel: 'Отмена',
      skipped:
        'Выбрано задач, для которых это действие недоступно: {{count}}. Они останутся без изменений.',
    },
    empty: {
      pending: {
        title: 'Всё выполнено',
        description: 'Здесь нет задач, требующих ваших действий.',
      },
      closed: {
        title: 'Завершённых задач пока нет',
        description: 'Здесь появятся выполненные вами и отменённые задачи.',
      },
      all: {
        title: 'Задач нет',
        description:
          'Когда вам поступят задачи этого типа, они появятся здесь.',
      },
      showAll: 'Показать все',
    },
    loading: 'Загрузка задач',
    pagination: {
      label: 'Страницы',
      summary: 'Страница {{page}} из {{pages}}, всего задач: {{total}}',
      previous: 'Назад',
      next: 'Далее',
    },
  },
};

export default ruRU;
