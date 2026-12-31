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
    subjectLeaders: 'Руководители основного отдела',
    subjectSuperiors: 'Вышестоящие руководители',
    fixedLeaders: 'Руководители определённых отделов',
    fixedMembers: 'Сотрудники определённых отделов',
    edit: {
      department: 'Отдел {{subject}}',
      own: 'Свой отдел',
      up: 'Вышестоящий отдел, уровень {{up}}',
      onVacant: 'Если руководителя нет',
      ascend: 'Искать в отделе уровнем выше',
      stop: 'Считать должность вакантной',
      ledBySubject:
        'Если этот отдел находится под руководством {{subject}}, используется отдел уровнем выше.',
      superior: 'Руководитель {{subject}}',
      directSuperior: 'Непосредственный руководитель',
      superiorLevel: 'Вышестоящий руководитель, уровень {{level}}',
      otherLevel: 'Другой уровень…',
      level: 'Уровень',
      levelRange: 'Введите целое число от 1 до {{max}}.',
      levelMinimum: 'Введите целое число не меньше 1.',
      findBy: 'Как искать руководителей',
      byDepartment: 'По структуре отделов',
      direct: 'Сначала непосредственный руководитель',
      primaryOnly:
        'Учитывается только основной отдел {{subject}}, даже если руководителя в нём нет.',
    },
    describe: {
      leadersOwn: 'Руководители отдела {{subject}}',
      leadersUp:
        'Руководители вышестоящего отдела (уровень {{up}}) {{subject}}',
      leadersPrimary: 'Руководители основного отдела {{subject}}',
      membersOwn: 'Сотрудники отдела {{subject}}',
      membersUp: 'Сотрудники вышестоящего отдела (уровень {{up}}) {{subject}}',
      below: '{{people}} (включая подотделы)',
      stop: '{{people}} (вакантно, если руководителя нет)',
      superior: 'Непосредственный руководитель {{subject}}',
      superiorLevel: 'Вышестоящий руководитель (уровень {{level}}) {{subject}}',
      direct: '{{people}} (сначала непосредственный руководитель)',
      fixedLeaders: 'Руководители: {{departments}}',
      fixedMembers: 'Сотрудники: {{departments}}',
      separator: ', ',
    },
  },
  peopleTrace: {
    up: 'Вышестоящий отдел, уровень {{up}}: {{department}}',
    level: 'Вышестоящий руководитель, уровень {{level}}',
    directSuperior: 'Непосредственный руководитель',
    vacant: 'руководителя нет',
    self: 'сам(а) руководит отделом',
    below: 'включая подотделы',
    noPrimary: 'Основной отдел не указан',
    beyondRoot: 'Нет вышестоящего отдела уровня {{up}}',
    noSuperior: 'нет',
    byDepartment:
      'непосредственный руководитель не указан, найден по структуре отделов',
  },
  choose: 'Выбрать отделы',
  noDepartmentOptions: 'Отделы не найдены',
  missing: 'Отдел не существует ({{id}})',
  loadError: 'Не удалось загрузить отделы.',
  below: 'Включая подотделы',
};

export default ruRU;
