import type { DirectoryResource } from './en-US.js';

const ruRU: DirectoryResource = {
  Departments: 'Отделы',
  Read: 'Просмотр',
  Manage: 'Управление',
  recordAccess: {
    myDepartment: 'Мои отделы',
    myDepartmentHint: 'Записи отделов, в которых вы состоите.',
    myDepartmentAndBelow: 'Мои отделы и их подотделы',
    myDepartmentAndBelowHint:
      'Записи отделов, в которых вы состоите, и всех их подотделов.',
  },
  userScopes: {
    members: 'Сотрудники отдела',
    leaders: 'Руководители отдела',
    subjectLeaders: 'Руководители основного отдела указанного пользователя',
    subjectSuperiors: 'Вышестоящие руководители указанного пользователя',
  },
  choose: 'Выбрать отделы',
  noDepartmentOptions: 'Отделы не найдены',
  missing: 'Отдел не существует ({{id}})',
  loadError: 'Не удалось загрузить отделы.',
  below: 'Включая подотделы',
  level: 'Уровень',
  direct: 'Сначала непосредственный руководитель',
};

export default ruRU;
