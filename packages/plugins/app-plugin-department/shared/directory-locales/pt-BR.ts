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
    subjectLeaders:
      'Responsáveis pelo departamento principal da pessoa de referência',
    subjectSuperiors: 'Superiores da pessoa de referência',
  },
  choose: 'Selecionar departamentos',
  noDepartmentOptions: 'Nenhum departamento encontrado',
  missing: 'Departamento não encontrado ({{id}})',
  loadError: 'Não foi possível carregar os departamentos.',
  below: 'Incluir subdepartamentos',
  level: 'Nível',
  direct: 'Dar preferência aos superiores diretos',
};

export default ptBR;
