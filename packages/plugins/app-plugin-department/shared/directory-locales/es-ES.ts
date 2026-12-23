import type { DirectoryResource } from './en-US.js';

const esES: DirectoryResource = {
  Departments: 'Departamentos',
  Read: 'Ver',
  Manage: 'Gestionar',
  recordAccess: {
    myDepartment: 'Mis departamentos',
    myDepartmentHint: 'Registros asignados a cualquiera de tus departamentos.',
    myDepartmentAndBelow: 'Mis departamentos y subdepartamentos',
    myDepartmentAndBelowHint:
      'Registros asignados a cualquiera de tus departamentos o a sus subdepartamentos.',
  },
  userScopes: {
    members: 'Miembros del departamento',
    leaders: 'Responsables del departamento',
    subjectLeaders:
      'Responsables del departamento principal de la persona de referencia',
    subjectSuperiors: 'Superiores de la persona de referencia',
  },
  choose: 'Seleccionar departamentos',
  noDepartmentOptions: 'No se encontraron departamentos',
  missing: 'Departamento no encontrado ({{id}})',
  loadError: 'No se pudieron cargar los departamentos.',
  below: 'Incluir subdepartamentos',
  level: 'Nivel',
  direct: 'Dar prioridad a los superiores directos',
};

export default esES;
