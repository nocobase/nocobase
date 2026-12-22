import directory from '../../shared/directory-locales/ru-RU.js';
import type { DepartmentServerResource } from './en-US.js';

const ruRU: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: 'Запись не найдена.',
    REFERENCED_RESOURCE_NOT_FOUND: 'Связанная запись не найдена.',
    INVALID_INPUT: 'Проверьте заполненные поля.',
    DEPARTMENT_NAME_TAKEN:
      'В этом вышестоящем отделе уже есть отдел с таким названием.',
    DEPARTMENT_NAME_INVALID: 'В названии отдела нельзя использовать «/».',
    DEPARTMENT_HAS_CHILDREN: 'Сначала переместите или удалите подотделы.',
    DEPARTMENT_PARENT_INVALID:
      'Отдел нельзя подчинить самому себе или своему подотделу.',
    ASSIGNMENT_DUPLICATED: 'Этот сотрудник уже состоит в отделе.',
    PRIMARY_DEPARTMENT_REQUIRED: 'Выберите ровно один основной отдел.',
    JOB_TITLE_NAME_TAKEN: 'Такая должность уже существует.',
    JOB_TITLE_DISABLED: 'Выберите включённую должность.',
    JOB_TITLE_IN_USE:
      'Должность уже использовалась, её можно только отключить.',
    USER_NOT_ELIGIBLE: 'Эту учётную запись нельзя добавить в отдел.',
    MEMBER_DISPOSITION_REQUIRED: 'Выберите, куда перевести каждого сотрудника.',
    MEMBERS_CHANGED:
      'Состав отдела изменился. Обновите страницу, прежде чем продолжить.',
    REPORTING_CYCLE:
      'Из-за этого изменения возникнет замкнутая цепочка подчинения.',
    BODY_TOO_LARGE: 'Размер запроса превышает 4 МБ.',
    LOCK_TIMEOUT:
      'Сейчас отделы изменяет другой пользователь. Повторите попытку чуть позже.',
    TOO_MANY_DEPARTMENT_OPTIONS:
      'Найдено более 2000 отделов. Уточните запрос и повторите поиск.',
  },
};

export default ruRU;
