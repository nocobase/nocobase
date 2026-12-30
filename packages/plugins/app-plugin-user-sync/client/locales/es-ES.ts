import type { UserSyncClientLocale } from './en-US.js';

const esES: UserSyncClientLocale = {
  title: 'Sincronización de usuarios',
  description:
    'Sincroniza usuarios y departamentos desde directorios externos.',
  tabs: {
    sources: 'Orígenes',
    records: 'Historial',
  },
  permission: {
    title: 'Sincronización de usuarios',
    manage: 'Administrar la sincronización de usuarios',
    manageDescription:
      'Puede crear y vincular cuentas y cambiar todos los departamentos.',
  },
  sources: {
    add: 'Añadir origen',
    start: 'Iniciar sincronización',
    writingElsewhere:
      'Se está escribiendo «{{name}}». Podrás iniciar cuando termine.',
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
    identityChanged:
      'El atributo del ID externo ha cambiado. Restáuralo o añade un origen con un método de acceso nuevo.',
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
    noAuthenticator: 'No hay métodos de acceso disponibles',
    addAuthenticatorOrStandalone:
      'Añade uno primero en Autenticación o elige «Independiente».',
    addAuthenticator: 'Añade uno primero en Autenticación.',
    usedBy: 'En uso por el origen «{{name}}»',
    usedByAnother: 'En uso por otro origen',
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
    saveOnly: 'Solo guardar',
    saveAndStart: 'Guardar y sincronizar',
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
  ignored: {
    title: 'Ignorados siempre',
    hint: 'Se omiten sin preguntar en cada sincronización de este origen. Al restaurarlos, se revisan de nuevo en la siguiente.',
    setBy: 'Definido por',
    by: '{{name}}, {{time}}',
    restore: 'Restaurar',
    restoreOne: 'Restaurar «{{name}}»',
    restored: '«{{name}}» restaurado',
  },
  step: {
    label: 'Pasos de la sincronización',
    of: 'Paso {{step}} de {{total}}',
    completed: 'Completado',
    read: 'Leer datos',
    users: 'Revisar usuarios',
    usersNone: 'Revisar usuarios (ninguno)',
    preview: 'Vista previa de cambios',
    done: 'Listo',
    departments: 'Revisar departamentos',
    departmentsNone: 'Revisar departamentos (ninguno)',
  },
  sync: {
    title: 'Sincronización actual',
    description:
      'Origen: {{name}} ({{type}}, {{scope}}). Nada cambia hasta que confirmes.',
    descriptionConfirmed: 'Origen: {{name}} ({{type}}, {{scope}}).',
    blocked: 'No se puede iniciar la sincronización',
    reading: 'Leyendo «{{name}}»',
    readHint:
      'El siguiente paso se abre solo. Si sales de esta página, se cancela la sincronización.',
    longRead: 'Hay muchos datos. Mantén esta página abierta.',
    disconnected: 'No se pudo cargar el progreso. Reintentando.',
    readFailed: 'No se pudo leer «{{name}}»',
    readFailedHint: 'No se ha cambiado nada.',
    readStopped: 'La lectura se detuvo. Inicia la sincronización de nuevo.',
    openSettings: 'Abrir ajustes del origen',
    backToList: 'Volver a Sincronización de usuarios',
    partialRead:
      'Algunos elementos no se pudieron leer, así que esta vez no se comprueban los que faltan',
    partialItems: 'No leídos: {{items}}',
    partialItemsMore: 'No leídos: {{items}} y otros',
    next: 'Siguiente',
    back: 'Atrás',
    confirm: 'Confirmar y escribir',
    confirmNoWrite: 'Confirmar',
    submitting: 'Enviando',
    configBusy:
      'Se están guardando otros ajustes. Haz clic de nuevo en «Confirmar y escribir».',
    write: 'Escribir cambios',
    writeHint: 'Puedes salir de esta página. La escritura continúa.',
    writing: 'Escribiendo los cambios de «{{name}}»',
    cancel: 'Cancelar sincronización',
    continue: 'Continuar sincronización',
    cancelTitle: '¿Cancelar esta sincronización?',
    cancelDescription:
      'No se ha cambiado nada. Tus elecciones no se guardarán.',
    cancelled: 'Sincronización cancelada. No se ha cambiado nada.',
    superseded:
      '{{name}} ha iniciado una sincronización nueva, así que esta ya no es válida',
    supersededUnknown: 'Esta sincronización ya no es válida',
    sourceChanged:
      'El origen ha cambiado, así que esta sincronización ya no es válida',
    sourceDeleted:
      'El origen se ha eliminado, así que esta sincronización ya no es válida',
    nothingChanged:
      'No se ha cambiado nada. Inicia la sincronización de nuevo.',
    interruptedTitle: 'Se interrumpió la escritura de «{{name}}»',
    interruptedDescription:
      'Elementos escritos: {{value}}. Se conservan y no se crean dos veces. Si hace falta, inicia otra sincronización desde la lista de orígenes.',
    toastFinished: 'Sincronización de «{{name}}» finalizada',
    toastErrors: 'Sincronización de «{{name}}» finalizada con errores',
    toastPartial: 'Sincronización de «{{name}}» parcialmente correcta',
    viewDetails: 'Ver detalles',
  },
  review: {
    description:
      'Usuarios duplicados: {{value}}. Elige qué hacer con cada uno; por defecto se ignoran esta vez.',
    bulkHint:
      '«Vincular en lote» solo se aplica a cuentas con el mismo correo.',
    namesHint:
      'Comprueba los usuarios con nombres distintos antes de vincularlos en lote.',
    source: 'Datos del origen',
    existing: 'Datos existentes',
    reason: 'Motivo',
    action: 'Acción',
    noName: 'Sin nombre en el origen',
    noNameReason:
      'El origen no tiene un nombre que confirme que es la misma persona',
    nameDiffers:
      'Los nombres son distintos. Comprueba que sea la misma persona.',
    shared: 'Varios usuarios del origen coinciden con esta cuenta',
    disabled: 'Desactivada',
    match: {
      username: 'Mismo nombre de usuario',
      email: 'Mismo correo',
      both: 'Mismo nombre de usuario y correo',
      split:
        'El nombre de usuario y el correo coinciden con dos cuentas distintas',
    },
    blocked: {
      deleted: 'No se puede vincular una cuenta eliminada',
      service: 'No se puede vincular una cuenta de servicio',
      unrestricted:
        'No se puede vincular una cuenta de administrador del sistema',
      linkedOther: 'Ya vinculada a otro usuario de este origen',
    },
    filter: {
      label: 'Filtrar duplicados',
      all: 'Todos los duplicados',
      manual: 'Requiere elección manual',
      chosen: 'Acción elegida',
    },
    linkInBulk: 'Vincular en lote',
    linkedInBulk: 'Usuarios que se vincularán: {{value}}',
    ignoreAll: 'Ignorar siempre todos',
    ignoredAll: 'Usuarios que se ignorarán siempre: {{value}}',
  },
  departments: {
    description:
      'Departamentos con un nombre ya en uso: {{value}}. Elige qué hacer con cada uno; de forma predeterminada se ignoran esta vez. Los departamentos por debajo de uno ignorado no se sincronizan, pero sus usuarios sí.',
    bulkHint:
      '«Renombrar en bloque» omite los departamentos que sincronizan otros orígenes.',
    source: 'Departamento en el origen',
    existing: 'Departamento existente con este nombre',
    hint: 'Los departamentos en gris no tienen conflicto. Solo muestran dónde están los demás.',
    syncedBy: 'Sincronizado por «{{name}}»',
    syncedBefore: 'Sincronizado antes por este origen',
    renameInBulk: 'Renombrar en bloque',
    renamedInBulk: 'Departamentos existentes con nombre nuevo: {{value}}',
    ignoredAll: 'Departamentos marcados para ignorar siempre: {{value}}',
    fate: {
      synced: 'Se sincroniza',
      once: 'No se sincroniza esta vez',
      always: 'No se sincroniza nunca',
    },
    newName: 'Nombre nuevo del departamento existente «{{name}}»',
    newNamePlaceholder: 'Nombre nuevo del departamento existente',
    problem: {
      empty: 'Escribe un nombre nuevo.',
      slash: 'El nombre no puede contener «/».',
      long: 'Usa 100 caracteres como máximo.',
      same: 'Usa un nombre distinto del departamento del origen.',
      taken: 'Ya hay un departamento con este nombre en el mismo lugar.',
    },
  },
  action: {
    of: 'Acción para «{{name}}»',
    link: 'Vincular a una cuenta existente',
    linkBy: {
      username: 'Vincular por nombre de usuario',
      email: 'Vincular por correo',
      both: 'Vincular por nombre de usuario y correo',
    },
    linkTaken: 'Ya elegida para otro usuario',
    linkDisabled:
      'Sigue desactivada. Actívala para que pueda iniciar sesión y actualizarse.',
    linkKept: '«{{name}}» sigue actualizando el nombre y el correo',
    linkTakenOver: '«{{name}}» pasará a actualizar el nombre y el correo',
    create: 'Crear cuenta',
    createWithoutUsername:
      'El nombre de usuario está en uso, así que la cuenta nueva no tendrá',
    createWithoutEmail:
      'El correo está en uso, así que la cuenta nueva tendrá uno provisional que no recibe mensajes',
    createWithoutBoth:
      'El nombre de usuario y el correo están en uso. El nombre queda vacío y el correo es provisional.',
    ignoreOnce: 'Ignorar esta vez',
    ignoreOnceNote:
      'No se escribe ahora. La próxima sincronización vuelve a preguntar.',
    ignoreAlways: 'Ignorar siempre',
    ignoreAlwaysNote: 'Las siguientes sincronizaciones lo omiten sin preguntar',
    rename: 'Renombrar el existente',
    renameNote:
      'El departamento se sincroniza. El existente recibe un nombre nuevo y conserva sus miembros y permisos.',
    renameBlocked:
      'Lo sincroniza «{{name}}», así que no se puede renombrar. Para conservar ambos, define un departamento superior en uno de los orígenes.',
    departmentOnce:
      'Ni este ni los departamentos por debajo se sincronizan ahora. La próxima sincronización vuelve a preguntar.',
    departmentAlways:
      'Ni este ni los departamentos por debajo se sincronizan, ni ahora ni después',
    stayOnce:
      'Conserva por ahora su nombre y posición. Los departamentos nuevos por debajo no se sincronizan. La próxima sincronización vuelve a preguntar.',
    stayAlways:
      'Conserva siempre su nombre y posición. Los departamentos nuevos por debajo no se sincronizan.',
  },
  preview: {
    willWrite: 'Elementos por escribir: {{value}} ({{summary}}).',
    willSkip: 'Elementos que no se escriben: {{value}} ({{summary}}).',
    onlyAlways:
      'Nada que escribir. Confirma para guardar lo que se ignora siempre.',
    nothing: 'Nada que escribir. Confirma para terminar esta sincronización.',
    outdated:
      'La vista previa se actualizó en otra pestaña. Revísala de nuevo.',
  },
  done: {
    finished: 'Sincronización finalizada',
    withErrors: 'Sincronización finalizada. Elementos con errores: {{value}}',
    upToDate: 'Todo está al día',
    onlyReminders: 'Nada que escribir. Avisos: {{value}}',
    written: 'Se escribieron los cambios de «{{name}}».',
    same: 'Este sistema coincide con «{{name}}».',
    nothingWritten: 'No se escribió nada.',
    savedAlways: 'No se escribió nada. Se guardó lo que se ignora siempre.',
    errorsHint:
      'No se escribieron. Resuélvelos según las notas y sincroniza de nuevo.',
    ignoredHint:
      'Ignorados esta vez. La próxima sincronización vuelve a preguntar.',
    remindersHint:
      'Esta sincronización no los ha cambiado. Comprueba si hay que desactivarlos, activarlos o eliminarlos.',
    more: 'Más elementos en «Ver detalles»: {{value}}',
    departmentsNotWritten: 'Departamentos no escritos',
    departmentsNotWrittenHint:
      'Cuentas escritas sin sus departamentos: {{value}}. Resuelve el problema según las notas y sincroniza de nuevo.',
  },
  records: {
    columns: {
      time: 'Fecha',
      source: 'Origen',
      result: 'Estado',
      outcome: 'Resultado',
      actor: 'Realizada por',
    },
    moreOf: 'Acciones de la sincronización de {{time}}',
    allSources: 'Todos los orígenes',
    unknownSource: 'Origen desconocido',
    allResults: 'Todos los estados',
    deleted: 'Eliminado',
    unchanged: 'Sin cambios',
    nothingWritten: 'No se escribió nada',
    incomplete: 'La escritura no terminó',
    incompleteHint:
      'Lo escrito se conserva y la próxima sincronización no lo crea dos veces.',
    emptyTitle: 'Aún no hay sincronizaciones',
    emptyDescription:
      'Aquí aparecen las sincronizaciones que inicies desde «Orígenes».',
    noMatch: 'No hay sincronizaciones que coincidan',
    noMatchHint: 'Prueba con otro origen o estado.',
  },
  record: {
    title: 'Detalles de la sincronización',
    finished: 'Finalizada',
    read: 'Leídos',
    usersRead: 'Usuarios: {{value}}',
    departmentsRead: 'Departamentos: {{value}}',
    gone: 'Esta sincronización ya no existe.',
    failed: 'No se pudo cargar la sincronización.',
  },
  tree: {
    name: 'Departamentos tras la sincronización',
    change: 'Cambio',
    hint: 'Se muestran como quedan tras la sincronización. Los departamentos en gris no cambian.',
    hintRecord:
      'Se muestran en su jerarquía. Los departamentos en gris no cambiaron.',
    showAll: 'Mostrar departamentos sin cambios ({{value}})',
    showChanged: 'Mostrar solo los cambiados',
    renamed: 'Renombrado',
    moved: 'Movido',
    was: 'Antes: {{name}}',
    wasUnder: 'Antes en: {{name}}',
    top: 'nivel superior',
    renames:
      'Departamento existente «{{name}}» (miembros: {{value}}), renombrado por tener el mismo nombre',
    renamedBefore: 'Antes: {{name}} (renombrado por tener el mismo nombre)',
    container: 'Todos los departamentos de este origen van por debajo de este',
  },
  item: {
    name: 'Nombre',
    outcome: 'Resultado',
    expected: 'Resultado previsto',
    notes: 'Notas',
    users: 'Usuarios',
    total: 'Total: {{count}}',
    search: 'Buscar nombres, nombres de usuario o correos',
    empty: 'Sin cambios',
    noMatch: 'Sin coincidencias',
    noMatchHint: 'Prueba con otra palabra clave u otro filtro.',
    department: 'Departamento',
    departments: 'Departamentos',
  },
  outcome: {
    all: 'Todos los resultados',
    create: 'Creado',
    link: 'Vinculado',
    update: 'Actualizado',
    error: 'Error',
    ignore: 'Ignorado',
    reminder: 'Aviso',
    count: '{{outcome}} {{value}}',
    option: '{{outcome}} ({{value}})',
    separator: ', ',
  },
  change: {
    account: 'Vinculado a la cuenta «{{to}}»',
    name: 'Nombre: {{from}} → {{to}}',
    email: 'Correo: {{from}} → {{to}}',
    none: 'vacío',
    placeholder: 'provisional',
    primaryDepartment: 'Departamento principal: {{from}} → {{to}}',
    primaryDepartmentAdded: 'Departamento principal: {{to}}',
    primaryDepartmentEnded: 'Departamento principal: {{from}} → ninguno',
    departmentAdded: 'Departamento adicional: {{to}}',
    departmentEnded: 'Ya no está en: {{from}}',
  },
  note: {
    PERMISSION_SET_MISSING:
      'El conjunto de permisos para cuentas nuevas no existe. Cámbialo en Autenticación.',
    CHANGED_SINCE_REVIEW:
      'Cambió después de la revisión. La próxima sincronización lo procesa de nuevo.',
    WRITE_FAILED: 'Error al escribir. Sincroniza de nuevo.',
    IGNORED_ONCE:
      'Ignorado esta vez. La próxima sincronización vuelve a preguntar.',
    IGNORED_ALWAYS: 'Ignorado siempre. Restáuralo en los ajustes del origen.',
    CREATE_DISABLED:
      '«Crear cuentas para usuarios nuevos» está desactivado en este origen',
    SOURCE_DISABLED:
      'Desactivado en el origen, pero aún puede iniciar sesión en este sistema',
    SOURCE_MISSING: 'No está en el origen. Se conserva en este sistema.',
    LOCAL_DISABLED: 'Desactivado en este sistema. No se actualiza.',
    LOCAL_DELETED: 'Eliminado en este sistema. No se vuelve a crear.',
    LINKED_AUTO: {
      both: 'Vinculado automáticamente: mismo nombre de usuario y correo',
      email: 'Vinculado automáticamente: mismo correo',
      username: 'Vinculado automáticamente: mismo nombre de usuario',
    },
    LINKED_DISABLED:
      'Esta cuenta está desactivada. Actívala para que pueda iniciar sesión y actualizar su perfil.',
    PROFILE_KEPT: '«{{sourceName}}» sigue actualizando el nombre y el correo',
    PROFILE_TAKEN: '«{{sourceName}}» actualiza ahora el nombre y el correo',
    USERNAME_EMPTY: {
      taken: 'Nombre de usuario vacío: ya está en uso',
      shared: 'Nombre de usuario vacío: igual que el de otro usuario nuevo',
      invalid: 'Nombre de usuario vacío: no cumple las reglas',
    },
    EMAIL_MISSING: 'El origen no tiene correo. Se usa uno provisional.',
    EMAIL_TAKEN: 'El correo ya está en uso. Se usa uno provisional.',
    EMAIL_SHARED:
      'Mismo correo que «{{names}}» en el origen. Se usa uno provisional.',
    EMAIL_KEPT: 'Otra cuenta usa el correo nuevo. Se conserva el actual.',
    DEPARTMENT_NAME_INVALID:
      'El nombre del departamento es demasiado largo o está duplicado. Cámbialo en el origen.',
    REPORTING_CYCLE:
      'Las líneas de reporte forman un ciclo, así que no se escribe ningún departamento: {{people}}',
    DEPARTMENT_RENAMED:
      'El departamento existente con este nombre pasa a llamarse «{{newName}}»',
    DEPARTMENT_MOVED_BACK:
      'Se movió en este sistema. Vuelve a la posición que indica el origen.',
    DEPARTMENT_STAY: 'Conserva su nombre y posición',
    DEPARTMENT_SKIPPED:
      'El departamento «{{departments}}» no se sincroniza. Solo se sincroniza la cuenta.',
    DEPARTMENT_RECREATED: 'Eliminado en este sistema, pero sigue en el origen',
    DEPARTMENT_NAME_CONVERTED: 'La «/» del nombre se convirtió en «／»',
    PARENT_SKIPPED:
      'No se sincroniza porque tampoco lo hace el departamento superior «{{name}}»',
    MEMBERSHIP_NOT_WRITTEN:
      'La cuenta se escribió, pero el departamento no. Sincroniza de nuevo.',
    MEMBERSHIP_KEPT: '{{departments}} se conserva como departamento adicional',
    LEADER_VACANT: '{{departments}} se quedará sin responsable',
    PROFILE_KEPT_WITH_DEPARTMENT:
      '«{{sourceName}}» sigue actualizando el nombre, el correo y el departamento principal',
    PROFILE_TAKEN_WITH_DEPARTMENT:
      '«{{sourceName}}» actualiza ahora el nombre, el correo y el departamento principal',
  },
  errors: {
    failed: 'Algo salió mal. Inténtalo de nuevo.',
    denied: 'No tienes permiso para gestionar la sincronización de usuarios.',
    invalid: 'Algunos ajustes no son válidos. Revísalos e inténtalo de nuevo.',
    tooLarge:
      'La solicitud supera el tamaño que permite el servidor. Pide a un administrador que aumente el límite o reduce el alcance.',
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
