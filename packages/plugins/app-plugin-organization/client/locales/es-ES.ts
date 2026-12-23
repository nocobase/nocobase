import { accessLabels } from '../../shared/access-labels.js';
import type { OrganizationClientResource } from './en-US.js';

const esES: OrganizationClientResource = {
  recordAccess: accessLabels['es-ES'],
  permissions: {
    organization: 'Organización',
    actions: {
      read: 'Ver departamentos y miembros',
      manage: 'Gestionar departamentos y miembros',
    },
  },
  navigation: {
    organization: 'Organización',
    departments: 'Departamentos',
    members: 'Miembros',
  },
  actions: {
    loading: 'Cargando',
    close: 'Cerrar',
    cancel: 'Cancelar',
    retry: 'Reintentar',
    create: 'Crear',
    save: 'Guardar',
    delete: 'Eliminar',
    rename: 'Cambiar nombre',
    createRoot: 'Crear departamento raíz',
    createChild: 'Añadir subdepartamento',
  },
  tree: {
    check: 'Seleccionar {{name}}',
    title: 'Departamentos',
    expand: 'Desplegar {{name}}',
    collapse: 'Contraer {{name}}',
    dropHint: 'Suelta para mover {{name}} bajo {{target}}.',
    dragHint: 'Arrastra un departamento sobre otro para moverlo allí.',
  },
  departments: {
    title: 'Departamentos',
    description:
      'Crea el árbol de departamentos. Las personas se añaden a los departamentos en la página Miembros.',
    search: 'Buscar departamentos',
    empty: {
      title: 'Empiece a construir su organización',
      description:
        'Cree el departamento raíz. Después podrá añadir subdepartamentos, asignar miembros y designar responsables.',
      readOnly:
        'La organización aún no está configurada. Pida a un administrador que gestione la organización que la cree.',
    },
    createChild: 'Añadir subdepartamento',
    createChildDescription:
      'El nuevo departamento se creará dentro de {{parent}}.',
    rename: 'Cambiar nombre del departamento',
    deleteTitle: '¿Eliminar {{name}}?',
    deleteDescription: 'El departamento se eliminará definitivamente.',
  },
  setup: {
    label: 'Configuración de la organización',
    members:
      'La organización aún no está configurada. Cree departamentos para asignar miembros.',
    action: 'Ir a Departamentos',
  },
  details: {
    title: 'Detalles del departamento',
    memberCount:
      '{{direct}} en este departamento · {{total}} incluidos los subdepartamentos',
    separator: ', ',
    viewMembers: 'Ver miembros',
    viewMembersOf: 'Ver miembros de {{name}}',
  },
  fields: {
    name: 'Nombre',
    parent: 'Departamento superior',
    head: 'Responsable del departamento',
    members: 'Miembros',
    children: 'Subdepartamentos',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'El departamento raíz representa a toda la organización y no se puede eliminar.',
      HAS_CHILDREN:
        'Este departamento tiene subdepartamentos. Muévelos o elimínalos antes de eliminarlo.',
      HAS_MEMBERS:
        'Este departamento tiene miembros. Quítalos en la página Miembros antes de eliminarlo.',
      HAS_DELETED_ACCOUNTS:
        'Este departamento aún tiene asignaciones de cuentas eliminadas, por lo que no se puede eliminar.',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: 'El departamento raíz no se puede mover.',
      INVALID_PARENT:
        'Un departamento no se puede mover dentro de sí mismo ni de uno de sus subdepartamentos.',
      DEPARTMENT_NAME_TAKEN:
        'El destino ya tiene un subdepartamento con este nombre.',
      SAME_PARENT: 'El departamento ya está ahí.',
    },
  },
  toasts: {
    created: 'Se ha creado {{name}}',
    renamed: 'Nombre cambiado a {{name}}',
    moved: 'Se ha movido {{name}} a {{parent}}',
    deleted: 'Se ha eliminado {{name}}',
    added: 'Se ha añadido {{added}} a {{department}}',
    addedSkipped:
      'Se ha añadido {{added}} a {{department}}; {{skipped}} ya pertenecía',
    departmentsSaved: 'Departamentos de {{name}} guardados',
    transferred:
      'Se cambió el departamento principal de {{count}} personas; {{skipped}} omitidas',
    versioned: '{{title}} · versión {{version}} de la organización',
  },
  search: {
    noDepartments: 'No hay departamentos que coincidan.',
    empty: 'No hay departamentos ni personas que coincidan.',
    departments: 'Departamentos',
    people: 'Personas',
    noDepartment: 'Sin departamento',
  },
  members: {
    title: 'Miembros',
    description:
      'Consulta a todas las personas, elige los departamentos de cada una, su departamento principal y los responsables, y añade personas a un departamento.',
    search: 'Buscar departamentos, nombres o usuarios',
    personTitle: '{{name}} en la organización',
    clearPerson: 'Borrar',
    refreshing:
      'Actualizando la lista tras guardar. Podrá seleccionar y cambiar departamentos cuando termine.',
    refreshFailed:
      'No se pudieron volver a cargar los departamentos guardados. Reinténtelo antes de cambiarlos.',
    add: 'Añadir miembros',
    addTitle: 'Añadir miembros a «{{name}}»',
    addDescription:
      'Elige a las personas que quieres añadir a {{name}}. Se omitirán las que ya pertenezcan.',
    searchPeople: 'Buscar por nombre, nombre de usuario o correo electrónico',
    people: 'Personas',
    chosen: 'Personas seleccionadas',
    unchoose: 'Quitar a {{name}} de la selección',
    noPeople: 'No hay personas que coincidan.',
    alreadyMember: 'Ya está en este departamento',
    addSubmit: 'Añadir ({{count}})',
    empty: {
      title: 'No hay miembros',
      description: 'Aún no hay nadie aquí.',
      readOnly: 'Nadie pertenece a este departamento.',
    },
    includeDescendants: 'Incluir subdepartamentos',
    headBadge: 'Responsable',
    total: 'Total: {{count}}',
    allPeople: 'Todas las personas',
    unassigned: 'Sin departamento',
    tabs: {
      all: 'Todas',
      own: 'Solo este departamento',
    },
    scope: 'Mostrar',
    searchTitle: 'Buscar «{{q}}»',
    picked: '{{count}} seleccionadas',
    clearPicked: 'Borrar',
    pick: 'Seleccionar a {{name}}',
    pickPage: 'Seleccionar a todos en esta página',
    moreHint:
      'Se muestran las primeras {{count}} de {{total}} personas. Busca para acotar la lista.',
    joinsMain: '{{name}}: se une como departamento principal',
    joinsOther:
      '{{name}}: se une como otro departamento; el principal no cambia',
  },
  columns: {
    name: 'Nombre',
    username: 'Nombre de usuario',
    actions: 'Acciones',
    mainDepartment: 'Departamento principal',
    otherDepartments: 'Otros departamentos',
  },
  pagination: {
    previous: 'Página anterior',
    next: 'Página siguiente',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: 'Algo ha fallado. Inténtalo de nuevo.',
    AUTHORIZATION_DENIED: 'No tienes permiso para hacer esto.',
    DEPARTMENT_NOT_FOUND:
      'El departamento ya no existe. Actualiza para ver los departamentos actuales.',
    ROOT_DEPARTMENT_EXISTS: 'La organización ya tiene un departamento raíz.',
    ROOT_DEPARTMENT_LOCKED:
      'El departamento raíz no se puede mover ni eliminar.',
    DEPARTMENT_NAME_TAKEN:
      'Otro departamento con el mismo departamento superior ya tiene este nombre.',
    INVALID_PARENT:
      'Un departamento no se puede mover dentro de sí mismo ni de uno de sus subdepartamentos.',
    INVALID_DEPARTMENT_NAME: 'Introduce un nombre de 1 a 100 caracteres.',
    DEPARTMENT_NOT_EMPTY:
      'Quita los miembros y los subdepartamentos antes de eliminar este departamento.',
    HEAD_POSITION_MISSING: 'Este departamento no puede tener responsable.',
    MEMBER_POSITION_MISSING:
      'No se pueden añadir personas a este departamento.',
    NOT_A_MEMBER: 'Esta persona ya no está en el departamento.',
    USER_NOT_FOUND:
      'Una de las cuentas elegidas ya no existe o no puede unirse a departamentos.',
    ORGANIZATION_BUSY:
      'Otra persona está modificando la organización. Inténtalo de nuevo en un momento.',
    PRIMARY_REQUIRED: 'Elige exactamente un departamento principal.',
    VALIDATION_FAILED: 'El cambio incumple una regla de la organización:',
  },
  changes: {
    after: 'Después de guardar:',
    chooseDepartment: 'Elige un departamento…',
    noDepartmentMatches: 'Ningún departamento coincide',
    edit: 'Cambiar departamentos',
    editFor: 'Cambiar los departamentos de {{name}}',
    editTitle: 'Departamentos de {{name}}',
    editAccount: 'Cuenta: {{account}}',
    editDescription:
      'Una persona puede pertenecer a varios departamentos y uno de ellos debe ser el principal. Quitar un departamento no elimina la cuenta de la persona.',
    departmentRow: 'Departamento {{index}}',
    head: 'Responsable',
    main: 'Departamento principal',
    remove: 'Quitar',
    removeRow: 'Quitar el departamento {{index}}',
    addRow: 'Añadir departamento',
    noRows:
      'Sin departamentos. Al guardar, la persona sale de todos los departamentos.',
    missingDepartment: 'Hay una fila sin departamento.',
    missingMain:
      'Aún no hay departamento principal: elige uno en la columna Departamento principal.',
    nothing: 'Todavía no hay cambios.',
    batchTitle: 'Cambiar departamentos en bloque',
    batchDescription:
      'Cambia el departamento principal de las {{count}} personas seleccionadas a un mismo departamento.',
    newMain: 'Nuevo departamento principal',
    previousMain: 'Departamento principal anterior',
    previous: {
      end: 'Quitar',
      keep: 'Mantener como otro departamento',
    },
  },
  business: {
    departments: 'Departamentos',
    allDepartments: 'Todos los departamentos',
    search: 'Buscar departamentos',
    expand: 'Expandir {{name}}',
    collapse: 'Contraer {{name}}',
    expandAll: 'Expandir todo',
    collapseAll: 'Contraer todo',
    includeDescendants: 'Incluir subdepartamentos',
    clear: 'Borrar',
    clearSelection: 'Borrar selección',
    selectedCount: 'Seleccionados: {{n}}',
    loading: 'Cargando departamentos…',
    empty: 'No hay departamentos disponibles',
    noMatches: 'Ningún departamento coincide',
    failed: 'No se pudieron cargar los departamentos.',
    busy: 'La organización está cambiando. Inténtalo de nuevo.',
    forbidden: 'No tienes acceso a estos departamentos.',
    signedOut: 'Vuelve a iniciar sesión para cargar los departamentos.',
    retry: 'Reintentar',
    loadMore: 'Cargar más ({{shown}} de {{total}})',
    placeholder: 'Selecciona un departamento',
    placeholderMultiple: 'Selecciona departamentos',
    primary: 'Principal',
    revoked: 'Revocado',
    unavailable: 'Departamento no disponible',
  },
};

export default esES;
