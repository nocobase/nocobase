import type { DirectoryResource } from './en-US.js';

const ptBR: DirectoryResource = {
  Departments: 'Departamentos',
  Read: 'Visualizar',
  Manage: 'Gerenciar',
  recordAccess: {
    myDepartment: 'Meus departamentos',
    myDepartmentHint:
      'Registros atribuídos a qualquer um dos seus departamentos.',
    myDepartmentAndBelow: 'Meus departamentos e subdepartamentos',
    myDepartmentAndBelowHint:
      'Registros atribuídos a qualquer um dos seus departamentos ou aos respectivos subdepartamentos.',
  },
  userScopes: {
    members: 'Membros do departamento',
    leaders: 'Responsáveis pelo departamento',
    subjectLeaders: 'Responsáveis pelo departamento principal',
    subjectSuperiors: 'Superiores',
    fixedLeaders: 'Responsáveis por departamentos específicos',
    fixedMembers: 'Membros de departamentos específicos',
    edit: {
      department: 'Departamento de {{subject}}',
      own: 'Próprio departamento',
      up: 'Departamento superior, nível {{up}}',
      onVacant: 'Quando não há responsável',
      ascend: 'Procurar no departamento acima',
      stop: 'Tratar como vago',
      ledBySubject:
        'Se {{subject}} for responsável por este departamento, será usado o departamento acima.',
      superior: 'Superior de {{subject}}',
      directSuperior: 'Superior direto',
      superiorLevel: 'Superior, nível {{level}}',
      otherLevel: 'Outro nível…',
      level: 'Nível',
      levelRange: 'Digite um número inteiro de 1 a {{max}}.',
      levelMinimum: 'Digite um número inteiro maior ou igual a 1.',
      findBy: 'Encontrar superiores por',
      byDepartment: 'Estrutura de departamentos',
      direct: 'Superiores diretos primeiro',
      primaryOnly:
        'Somente o departamento principal de {{subject}} é usado, mesmo sem responsável.',
    },
    describe: {
      leadersOwn: 'Responsáveis pelo departamento de {{subject}}',
      leadersUp:
        'Responsáveis pelo departamento superior (nível {{up}}) de {{subject}}',
      leadersPrimary: 'Responsáveis pelo departamento principal de {{subject}}',
      membersOwn: 'Membros do departamento de {{subject}}',
      membersUp:
        'Membros do departamento superior (nível {{up}}) de {{subject}}',
      below: '{{people}} (com subdepartamentos)',
      stop: '{{people}} (vago quando não há responsável)',
      superior: 'Superior direto de {{subject}}',
      superiorLevel: 'Superior (nível {{level}}) de {{subject}}',
      direct: '{{people}} (superiores diretos primeiro)',
      fixedLeaders: 'Responsáveis por {{departments}}',
      fixedMembers: 'Membros de {{departments}}',
      separator: ', ',
    },
  },
  peopleTrace: {
    up: 'Departamento superior, nível {{up}}: {{department}}',
    level: 'Superior, nível {{level}}',
    directSuperior: 'Superior direto',
    vacant: 'sem responsável',
    self: 'é responsável por ele',
    below: 'com subdepartamentos',
    noPrimary: 'Sem departamento principal',
    beyondRoot: 'Não há departamento superior no nível {{up}}',
    noSuperior: 'nenhum',
    byDepartment: 'sem superior direto definido, encontrado por departamento',
  },
  choose: 'Selecionar departamentos',
  noDepartmentOptions: 'Nenhum departamento encontrado',
  missing: 'Departamento não encontrado ({{id}})',
  loadError: 'Não foi possível carregar os departamentos.',
  below: 'Incluir subdepartamentos',
};

export default ptBR;
