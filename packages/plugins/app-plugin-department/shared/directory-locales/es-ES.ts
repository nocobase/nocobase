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
    subjectLeaders: 'Responsables del departamento principal',
    subjectSuperiors: 'Superiores',
    fixedLeaders: 'Responsables de departamentos concretos',
    fixedMembers: 'Miembros de departamentos concretos',
    edit: {
      department: 'Departamento de {{subject}}',
      own: 'Su departamento',
      up: 'Departamento superior, nivel {{up}}',
      onVacant: 'Si nadie lo dirige',
      ascend: 'Buscar en el departamento superior',
      stop: 'Tratar como vacante',
      ledBySubject:
        'Si {{subject}} dirige este departamento, se usa el inmediatamente superior.',
      superior: 'Superior de {{subject}}',
      directSuperior: 'Superior directo',
      superiorLevel: 'Superior, nivel {{level}}',
      otherLevel: 'Otro nivel…',
      level: 'Nivel',
      levelRange: 'Introduzca un número entero de 1 a {{max}}.',
      levelMinimum: 'Introduzca un número entero igual o superior a 1.',
      findBy: 'Buscar superiores según',
      byDepartment: 'Estructura de departamentos',
      direct: 'Superiores directos primero',
      primaryOnly:
        'Solo se usa el departamento principal de {{subject}}, aunque nadie lo dirija.',
    },
    describe: {
      leadersOwn: 'Responsables del departamento de {{subject}}',
      leadersUp:
        'Responsables del departamento superior (nivel {{up}}) de {{subject}}',
      leadersPrimary: 'Responsables del departamento principal de {{subject}}',
      membersOwn: 'Miembros del departamento de {{subject}}',
      membersUp:
        'Miembros del departamento superior (nivel {{up}}) de {{subject}}',
      below: '{{people}} (con subdepartamentos)',
      stop: '{{people}} (vacante si nadie lo dirige)',
      superior: 'Superior directo de {{subject}}',
      superiorLevel: 'Superior (nivel {{level}}) de {{subject}}',
      direct: '{{people}} (superiores directos primero)',
      fixedLeaders: 'Responsables de {{departments}}',
      fixedMembers: 'Miembros de {{departments}}',
      separator: ', ',
    },
  },
  peopleTrace: {
    up: 'Departamento superior, nivel {{up}}: {{department}}',
    level: 'Superior, nivel {{level}}',
    directSuperior: 'Superior directo',
    vacant: 'sin responsable',
    self: 'lo dirige en persona',
    below: 'con subdepartamentos',
    noPrimary: 'Sin departamento principal',
    beyondRoot: 'No hay departamento superior de nivel {{up}}',
    noSuperior: 'ninguno',
    byDepartment: 'sin superior directo asignado, hallado por departamento',
  },
  choose: 'Seleccionar departamentos',
  noDepartmentOptions: 'No se encontraron departamentos',
  missing: 'Departamento no encontrado ({{id}})',
  loadError: 'No se pudieron cargar los departamentos.',
  below: 'Incluir subdepartamentos',
};

export default esES;
