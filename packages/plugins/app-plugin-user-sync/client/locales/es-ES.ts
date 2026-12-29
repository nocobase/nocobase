import type { UserSyncClientLocale } from './en-US.js';

const esES: UserSyncClientLocale = {
  title: 'Sincronización de usuarios',
  description:
    'Sincroniza usuarios y departamentos desde directorios externos.',
  permission: {
    title: 'Sincronización de usuarios',
    manage: 'Administrar la sincronización de usuarios',
    manageDescription:
      'Puede crear y vincular cuentas y cambiar todos los departamentos.',
  },
  sources: {
    add: 'Añadir origen',
    list: 'Orígenes de sincronización',
    total: 'Total: {{count}}',
    columns: {
      name: 'Origen',
      type: 'Tipo de origen',
      mode: 'Modo de conexión',
      scope: 'Contenido',
      result: 'Resultado',
      lastRun: 'Última sincronización',
    },
    never: 'Nunca sincronizado',
    syncing: 'Sincronizando',
    writing: 'Este origen se está sincronizando. Inténtalo cuando termine.',
    moreOf: 'Acciones de {{name}}',
    readOnly:
      'Esta aplicación no puede guardar ajustes, así que aquí no se pueden añadir, editar ni eliminar orígenes.',
    readOnlyShort: 'Esta aplicación no puede guardar ajustes.',
    emptyTitle: 'Aún no hay orígenes',
    emptyDescription:
      'Añade un origen para sincronizar sus usuarios y departamentos.',
  },
  empty: {
    title: 'No hay orígenes disponibles',
    description:
      'Activa primero un plugin compatible con la sincronización de usuarios, como el de LDAP.',
    plugins: 'Ir a plugins',
    docs: 'Ver documentación',
  },
  mode: {
    authenticator: 'Vincular un método de acceso existente',
    authenticatorHint:
      'Usa los ajustes de conexión de Autenticación. Los usuarios sincronizados pueden acceder con este método.',
    standalone: 'Independiente',
    standaloneHint:
      'Usa sus propios ajustes de conexión. Solo sincroniza usuarios y departamentos, sin método de acceso.',
    recommended: 'Recomendado',
    linkedTo: 'Método de acceso - {{name}}',
  },
  scope: {
    both: 'Usuarios y departamentos',
    users: 'Solo usuarios',
    departments: 'Solo departamentos',
  },
  result: {
    success: 'Correcto',
    partial: 'Parcialmente correcto',
    failed: 'Con errores',
  },
  problem: {
    of: 'Problemas de {{name}}',
    pluginDisabled: 'El plugin de este origen no está activado',
    authenticatorMissing: 'El método de acceso se ha eliminado',
    parentMissing:
      'El departamento superior se ha eliminado. Elige otro en los ajustes.',
    departmentPluginOff:
      'El plugin de departamentos no está activado. Puedes desactivar «Sincronizar departamentos» en los ajustes.',
    departmentPluginOffOnly: 'El plugin de departamentos no está activado',
  },
  form: {
    addTitle: 'Añadir origen de sincronización',
    editTitle: 'Editar origen de sincronización',
    connection: 'Origen y conexión',
    scope: 'Alcance',
    name: 'Nombre del origen',
    type: 'Tipo de origen',
    typeFixed: 'El tipo de origen no se puede cambiar después de añadirlo.',
    mode: 'Modo de conexión',
    authenticator: 'Método de acceso',
    choose: 'Elige',
    chooseAuthenticator: 'Elige un método de acceso',
    disabledOption: '{{label}} (desactivado)',
    manageAuthenticator: 'Gestionar la conexión en Autenticación',
    goToAuth: 'Ir a Autenticación',
    noAuthenticator:
      'No hay métodos de acceso disponibles. Añade uno en Autenticación y vuelve aquí.',
    identityLocked:
      'Ya se han escrito datos, así que esto no se puede cambiar.',
    secretKept: 'Ya definido. Déjalo vacío para conservarlo.',
    secretDefault:
      'El método de acceso tiene un valor que no se puede mostrar. Introdúcelo aquí.',
    onePerLine: 'Uno por línea.',
    connectionFormFailed: 'No se pudo cargar el formulario de conexión.',
    users: 'Sincronizar usuarios',
    linkByUsername: 'Vincular por nombre de usuario',
    linkByUsernameHint:
      'Vincula cuentas existentes automáticamente si coinciden el nombre de usuario y el nombre; si no, lo confirmas antes de sincronizar.',
    linkByEmail: 'Vincular por correo electrónico',
    linkByEmailHint:
      'Vincula cuentas existentes automáticamente si coinciden el correo y el nombre; si no, lo confirmas antes de sincronizar.',
    createAccounts: 'Crear cuentas para usuarios nuevos',
    createAccountsHint:
      'Si está desactivado, solo se actualizan las cuentas existentes.',
    createAccountsLocked:
      'Permanece activado mientras las dos formas de vincular estén desactivadas.',
    departments: 'Sincronizar departamentos',
    departmentsUnavailable:
      'No se pueden sincronizar departamentos porque el plugin de departamentos no está activado.',
    parent: 'Departamento superior',
    parentHint:
      'Sin departamento superior, los departamentos sincronizados quedan en el nivel superior.',
    createDepartment: 'Crear un departamento',
    createDepartmentHint:
      'Si está activado, la primera sincronización crea este departamento bajo el superior y coloca debajo los del origen.',
    createDepartmentNeedsParent: 'Elige primero un departamento superior.',
    departmentName: 'Nombre del departamento',
    save: 'Guardar',
    saving: 'Guardando',
    saved: '«{{name}}» guardado',
    added: '«{{name}}» añadido',
    loadFailed: 'No se pudieron cargar los ajustes.',
    pluginDisabled:
      'El plugin de este origen no está activado, así que los ajustes no se pueden ver ni cambiar. Volverán a aplicarse cuando se active.',
  },
  test: {
    action: 'Probar conexión',
    running: 'Probando',
    succeeded: 'Conexión correcta',
  },
  parent: {
    title: 'Elige un departamento superior',
    choose: 'Elige un departamento superior',
    clear: 'Quitar el departamento superior',
    missing: 'Departamento eliminado',
    search: 'Buscar departamentos',
    noMatch: 'No hay departamentos coincidentes',
    empty: 'Aún no hay departamentos',
    failed: 'No se pudieron cargar los departamentos.',
    expand: 'Expandir {{name}}',
    collapse: 'Contraer {{name}}',
    syncedBySource:
      'Lo sincroniza este origen, así que no puede ser el superior.',
  },
  validation: {
    required: 'Completa «{{label}}».',
    nothingToSync:
      'Activa «Sincronizar usuarios» o «Sincronizar departamentos».',
  },
  delete: {
    title: '¿Eliminar «{{name}}»?',
    description:
      'Solo se eliminan los ajustes y los vínculos. Se conservan los usuarios, los departamentos y el historial.',
    done: '«{{name}}» eliminado',
  },
  errors: {
    failed: 'Algo salió mal. Inténtalo de nuevo.',
    denied: 'No tienes permiso para gestionar la sincronización de usuarios.',
    invalid: 'Algunos ajustes no son válidos. Revísalos e inténtalo de nuevo.',
  },
  actions: {
    close: 'Cerrar',
    done: 'Listo',
  },
  common: {
    actions: 'Acciones',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    delete: 'Eliminar',
    discard: 'Descartar',
    discardConfirm: '¿Descartar los cambios no guardados?',
    discardHint: 'Los cambios no guardados se perderán.',
    edit: 'Editar',
    loading: 'Cargando',
    refresh: 'Actualizar',
    view: 'Ver',
  },
  dataTable: {
    filters: 'Filtros',
    filtersApplied: 'Filtros ({{count}})',
    firstPage: 'Ir a la primera página',
    hideColumn: 'Ocultar',
    lastPage: 'Ir a la última página',
    nextPage: 'Ir a la página siguiente',
    pageOf: 'Página {{page}} de {{pageCount}}',
    previousPage: 'Ir a la página anterior',
    rowsPerPage: 'Filas por página',
    selectPage: 'Seleccionar todo en esta página',
    selectedCount: '{{selected}} de {{total}} fila(s) seleccionada(s).',
    sort: 'Ordenar',
    sortAscending: 'Asc',
    sortBy: 'Ordenar por',
    sortDefault: 'Orden predeterminado',
    sortDescending: 'Desc',
  },
  listFeedback: {
    clear: 'Borrar filtros',
    forbidden: 'Acceso denegado',
    unauthenticated: 'La sesión ha caducado',
    listChanged: 'La lista ha cambiado. Inténtalo de nuevo.',
    loading: 'Cargando',
    refreshFailed: 'Error al actualizar; se muestran los datos anteriores',
    retry: 'Reintentar',
    retrying: 'Reintentando…',
    signIn: 'Iniciar sesión',
  },
  pendingFeedback: {
    longWait: 'Está tardando más de lo habitual. Puede seguir esperando.',
    working: 'Procesando…',
  },
  routeOverlay: {
    close: 'Cerrar',
  },
  status: {
    loading: 'Cargando',
    refreshing: 'Actualizando',
  },
};

export default esES;
