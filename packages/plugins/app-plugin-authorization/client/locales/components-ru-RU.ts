import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: 'Закрыть',
    done: 'Готово',
  },
  dataTable: {
    noResults: 'Ничего не найдено',
    sortAscending: 'По возрастанию',
    sortDescending: 'По убыванию',
    sort: 'Сортировка',
    sortBy: 'Сортировать по',
    filters: 'Фильтры',
    filtersApplied: 'Фильтры ({{count}})',
    selectPage: 'Выбрать все на странице',
    hideColumn: 'Скрыть',
    view: 'Вид',
    toggleColumns: 'Столбцы',
    selectedCount: 'Выбрано строк: {{selected}} из {{total}}',
    rowsPerPage: 'Строк на странице',
    pageOf: 'Страница {{page}} из {{pageCount}}',
    firstPage: 'Первая страница',
    previousPage: 'Предыдущая страница',
    nextPage: 'Следующая страница',
    lastPage: 'Последняя страница',
  },
  formFeedback: {
    required: 'Заполните это поле.',
    invalidValue: 'Проверьте это значение.',
    field: 'Это значение не принято. Проверьте его и повторите попытку.',
    invalid: 'Проверьте выделенные поля и повторите попытку.',
    failed:
      'Не удалось сохранить. Введённые данные остались в форме. Повторите попытку.',
    network:
      'Не удалось подключиться. Проверьте соединение и повторите попытку. Введённые данные остались в форме.',
    denied:
      'У вас нет прав на отправку этой формы. Введённые данные остались в форме.',
  },
  listFeedback: {
    loading: 'Загрузка',
    empty: 'Данных пока нет',
    noResults: 'Ничего не найдено',
    forbidden: 'Нет доступа',
    unauthenticated: 'Сеанс истёк',
    failed: 'Не удалось загрузить список',
    refreshFailed: 'Не удалось обновить, показаны прежние данные',
    retry: 'Повторить',
    retrying: 'Повторная попытка…',
    clear: 'Сбросить фильтры',
    signIn: 'Войти',
  },
  status: {
    loading: 'Загрузка',
    refreshing: 'Обновление',
  },
  pendingFeedback: {
    working: 'Выполняется…',
    longWait: 'Это занимает больше времени, чем обычно. Подождите ещё немного.',
  },
};

export default components;
