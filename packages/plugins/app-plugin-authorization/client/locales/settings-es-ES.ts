import type { LocaleResource } from '@nocobase/i18n';

import type settingsEnUS from './settings-en-US.js';

const settings: LocaleResource<typeof settingsEnUS> = {
  permissionManagement: 'Roles y permisos',
  refresh: 'Actualizar',
  permissionManagementDescription:
    'Define qué puede abrir y hacer cada rol, y qué datos puede ver.',
  rolesDescription:
    'Elige a qué páginas puede acceder cada rol y qué acciones puede realizar.',
  createRoleAction: 'Crear',
  deleteRole: 'Eliminar rol',
  deleteRoleHint:
    '¿Eliminar el rol «{{name}}»? Los miembros perderán los permisos que solo otorga este rol.',
  roleKeyHint: 'El identificador del rol no se puede cambiar una vez creado.',
  editRole: 'Editar rol',
  dataRules: 'Reglas de datos',
  chooseRecords: 'Seleccionar registros concretos',
  recordsRequired: 'Selecciona al menos un registro.',
  noRecords: 'No hay registros disponibles',
  moreRecords: 'Cargar más registros',
  wideDefault:
    'El acceso predeterminado de {{name}} incluye todos los registros. Un alcance de rol más limitado no puede reducirlo. Para limitarlo, usa una regla de restricción.',
  wideRoleDefault:
    'El acceso predeterminado añade todos los registros para esta acción. Un alcance de rol más limitado no puede reducirlo.',
  dataRulesDescription:
    'El acceso predeterminado, los alcances de los roles y el uso compartido se suman; después se excluyen los registros restringidos. Las acciones siguen necesitando sus propios permisos.',
  noDataRules: 'Esta aplicación no tiene reglas de datos instaladas',
  listChanged: 'La lista ha cambiado. Inténtalo de nuevo.',
  defaultAccess: {
    title: 'Acceso predeterminado',
    scopeHint:
      'Quien pueda realizar una acción también accede a los registros que elijas aquí para ella.',
    kindBusiness: 'operaciones de negocio',
    kindTable: 'tabla de datos',
    kindLabel: '{{title}} ({{kind}})',
    keyFromName: 'Se genera a partir del nombre de la regla. Puedes cambiarlo.',
    keyFromResource:
      'Se genera a partir del objeto de negocio. Puedes cambiarlo.',
    noResourcesShort: 'No hay objetos configurables',
    scopeInvalid:
      'Elige un alcance de datos válido o completa las condiciones de su filtro.',
    deleteChanged:
      'Esta regla ha cambiado o ya no existe. La lista se ha actualizado; revísala antes de eliminar.',
    filterDescription:
      'Aplica las condiciones a la regla y guárdala para que surtan efecto.',
    fieldLabels: {
      name: 'Nombre',
      id: 'ID',
    },
    delete: 'Eliminar',
    description:
      'Amplía los datos accesibles para quienes ya tienen permiso para la acción. Se suma a los alcances de los roles y respeta las reglas de restricción.',
    new: 'Nuevo alcance predeterminado',
    edit: 'Detalles del alcance predeterminado',
    resource: 'Objeto de negocio',
    chooseResource: 'Elige un objeto de negocio',
    scopesAfterResource:
      'Elige un objeto de negocio para definir el alcance de datos de cada acción.',
    action: 'Acción',
    scope: 'Alcance de datos',
    scopes: 'Acciones y alcances de datos',
    none: 'Sin alcance predeterminado',
    all: 'Todos los registros',
    custom: 'Filtro personalizado',
    records: 'Registros seleccionados ({{count}})',
    retained: 'Conservar la configuración actual',
    search: 'Buscar objetos de negocio o identificadores',
    noResources:
      'Todos los objetos de negocio disponibles ya tienen una regla predeterminada, o no hay objetos configurables registrados.',
    unsupported:
      'Esta regla incluye configuración que los plugins actuales no reconocen. Se conserva y se muestra en modo de solo lectura.',
    changed:
      'Esta regla cambió o se eliminó mientras la editabas. Vuelve a cargarla antes de guardar. Tus cambios no se han guardado.',
    duplicate:
      'Este identificador u objeto de negocio ya tiene una regla predeterminada. Usa otro identificador o edita la regla existente.',
    invalid:
      'La configuración no es válida. Revisa el objeto de negocio, la acción y el alcance de datos.',
    keyRequired:
      'Introduce un identificador distinto de options, subjects o records.',
    resourceRequired: 'Elige un objeto de negocio.',
    reload: 'Volver a cargar la regla',
    saved: 'Alcance predeterminado «{{name}}» guardado',
    deleted: 'Alcance predeterminado «{{name}}» eliminado',
    deleteTitle: '¿Eliminar el alcance predeterminado «{{name}}»?',
    deleteHint:
      'Se retira el acceso base que aporta esta regla. Los permisos de los roles y las demás reglas se mantienen. Esta acción no se puede deshacer.',
    back: 'Volver a los alcances predeterminados',
    open: 'Ver o editar',
    emptyTitle: 'Aún no hay accesos predeterminados',
    emptyHint:
      'Añada uno para que quienes tengan permiso de operación accedan a los registros que elija.',
  },
  sharingRules: {
    title: 'Reglas de uso compartido',
    description:
      'Da acceso a registros concretos a personas concretas, además de lo que permiten sus roles. Una regla de uso compartido nunca comparte todos los registros.',
    new: 'Nueva regla de uso compartido',
    edit: 'Regla de uso compartido',
    search: 'Buscar reglas, objetos o personas',
    rule: 'Regla',
    sentenceHeader: 'En una frase',
    sentence: 'Compartir {{resource}} ({{scopes}}) con {{subjects}}',
    none: 'No se comparte',
    nobody: 'nadie todavía',
    name: 'Nombre de la regla',
    namePlaceholder:
      'Por ejemplo: «Los jefes de ventas ven los clientes del equipo»',
    scope: 'Registros compartidos',
    scopeHint:
      'Elige las acciones que quieres compartir y, para cada una, qué registros. Deja sin compartir las que no necesites.',
    subjects: 'Se comparte con',
    subjectsRequired: 'Elige al menos una persona, un rol o un grupo.',
    reason: 'Motivo (opcional)',
    reasonPlaceholder: 'Por qué estas personas necesitan estos registros',
    noResources: 'No hay objetos de negocio que se puedan compartir',
    saved: 'Regla de uso compartido «{{name}}» guardada',
    deleted: 'Regla de uso compartido «{{name}}» eliminada',
    deleteTitle: '¿Eliminar la regla de uso compartido «{{name}}»?',
    deleteHint:
      'Las personas incluidas pierden los registros que compartía, salvo que un rol u otra regla se los siga dando. Esta acción no se puede deshacer.',
    changed:
      'Esta regla cambió o se eliminó mientras la editabas. Vuelve a cargarla antes de guardar. Tus cambios no se han guardado.',
    duplicate: 'Este identificador ya está en uso. Elige otro.',
    emptyTitle: 'Aún no hay reglas de uso compartido',
    emptyHint:
      'Añada una para dar a ciertas personas registros que sus roles no cubren.',
  },
  restrictionRules: {
    title: 'Reglas de restricción',
    description:
      'Fija el máximo al que pueden acceder ciertas personas, sin importar lo que les den sus roles y otras reglas.',
    new: 'Nueva regla de restricción',
    edit: 'Regla de restricción',
    search: 'Buscar reglas, objetos o personas',
    rule: 'Regla',
    sentenceHeader: 'En una frase',
    sentence: 'Límite para {{subjects}}: {{scopes}} en {{resource}}',
    none: 'Sin límite',
    nobody: 'nadie todavía',
    name: 'Nombre de la regla',
    namePlaceholder:
      'Por ejemplo: «El personal en prácticas no ve contratos archivados»',
    scope: 'Lo que sigue permitido',
    scopeHint:
      'Elige a qué puede seguir accediendo cada acción. Todo lo demás se deniega, aunque un rol u otra regla lo permita.',
    subjects: 'Se aplica a',
    subjectsRequired: 'Elige al menos una persona, un rol o un grupo.',
    reason: 'Motivo (opcional)',
    reasonPlaceholder: 'Por qué se limita a estas personas',
    noResources: 'No hay objetos de negocio que se puedan restringir',
    saved: 'Regla de restricción «{{name}}» guardada',
    deleted: 'Regla de restricción «{{name}}» eliminada',
    deleteTitle: '¿Eliminar la regla de restricción «{{name}}»?',
    deleteHint:
      'Las personas incluidas recuperan todo lo que les dan sus roles y otras reglas. Esta acción no se puede deshacer.',
    changed:
      'Esta regla cambió o se eliminó mientras la editabas. Vuelve a cargarla antes de guardar. Tus cambios no se han guardado.',
    duplicate: 'Este identificador ya está en uso. Elige otro.',
    emptyTitle: 'Aún no hay reglas de restricción',
    emptyHint:
      'Añada una para limitar los registros a los que pueden acceder ciertas personas.',
  },
  permissionCheck: {
    key: {
      title: 'Clave de API',
      step: 'La clave',
      disabled:
        'Esta clave está desactivada: se rechazan todas las solicitudes hechas con ella.',
      expired:
        'Esta clave ha caducado: se rechazan todas las solicitudes hechas con ella.',
      unbounded:
        'La clave puede hacer todo lo que permiten los roles de su titular, salvo acceder a páginas.',
      bounded:
        'Acciones que permite la clave: {{count}}. Solo llega hasta donde también lo permiten los roles de su titular y las reglas de datos.',
      personless:
        'No actúa en nombre de ninguna persona: el acceso predeterminado y las reglas de uso compartido que dependen de «yo» no le añaden registros. Las reglas de restricción sí se aplican.',
      objects: '{{business}}: limitada a los registros elegidos ({{count}}).',
      stepUnbounded:
        'La clave no limita nada: deciden los roles de su titular.',
      stepMissing: 'La clave no incluye esta acción, así que se rechaza.',
      stepHumanOnly:
        'Solo una persona puede realizar esta acción; ninguna clave puede, incluya lo que incluya.',
      stepSkipped:
        'Sin comprobar: la clave rechazó la acción antes de consultar los roles y las reglas de datos.',
      stepCovers: 'La clave incluye esta acción.',
      configured: 'Configurado para {{scope}}: {{records}}.',
      reached: 'Accesible ahora: {{records}}.',
      recordsFailed:
        'No se pudo comprobar a cuáles de estos registros accede ahora. Inténtalo de nuevo.',
      leftOut:
        'Excluidos por los roles y las reglas de datos de abajo: {{records}}.',
      intersection:
        'Accede a los registros que incluye la clave y que además permiten los roles y las reglas de datos de abajo.',
      allRecords: 'todos los registros',
      noRecords: 'ningún registro',
      roles: 'Roles del titular de la clave',
      unrestricted:
        'El titular de la clave tiene un rol sin restricciones; aun así, la clave solo permite lo que incluye.',
      noRoles: 'El titular de la clave no tiene ningún rol.',
      ownSet: 'el conjunto de permisos propio de la clave',
      ownSetTitle: 'Conjunto de permisos propio de la clave',
      ownSetHint:
        'La clave obtiene acceso mediante un conjunto de permisos creado junto con ella. No es un rol y no aparece en Roles.',
      stepRoleNone: 'Ningún rol del titular de la clave la permite.',
      chosen: 'registros elegidos ({{count}}): {{ids}}',
    },
    subjectKind: 'Quién',
    member: 'Un miembro',
    title: 'Comprobación de permisos',
    description:
      'Comprueba qué puede hacer un miembro o una clave de API y si la configuración de permisos es coherente.',
    user: 'Usuario',
    searchUser: 'Buscar usuarios por nombre o correo',
    noUsers: 'Ningún usuario coincide',
    changeUser: 'Elegir otro usuario',
    pickUser: 'Elige un usuario para ver sus permisos.',
    mode: 'Qué comprobar',
    all: 'Todos los permisos',
    one: 'Comprobar una página o acción',
    roles: 'Roles',
    noRoles: 'Este usuario no tiene ningún rol',
    unrestricted:
      'Este usuario tiene un rol sin restricciones: supera todas las comprobaciones.',
    withinScope: 'Dentro de un alcance de datos',
    scopeTitle: 'Registros accesibles',
    scopeConditions: 'Condiciones:',
    fromRoles: 'de {{roles}}',
    object: 'Objeto',
    chooseObject: 'Elige un objeto',
    action: 'Acción',
    chooseAction: 'Elige una acción',
    can: 'Puede realizar «{{action}}» en {{object}}',
    canWithin:
      'Puede realizar «{{action}}» en {{object}}, dentro de un alcance de datos',
    cannot: 'No puede realizar «{{action}}» en {{object}}',
    stepRole: 'Roles',
    stepRoleBy: 'Lo permiten:',
    openRole: 'Abrir este rol',
    stepRoleNone: 'Ningún rol de este usuario la permite.',
    step: {
      defaultAccess: 'El acceso predeterminado añade',
      sharingRules: 'Las reglas de uso compartido añaden',
      restrictionRules: 'Las reglas de restricción limitan',
    },
    noRules: 'No se aplica ninguna regla',
    notInstalled: 'No está instalado en esta aplicación.',
    view: 'Qué mostrar',
    checkAccess: 'Comprobar acceso',
    pickKey: 'Elige una clave para ver qué puede hacer.',
    summary: 'Permitido en cada pestaña',
    allowedCount: 'permitidos',
    overviewHint:
      'Lo que puede hacer ahora, según lo decide el servidor, con la misma disposición que el editor de roles. Es de solo lectura: cámbialo en Roles.',
    fromOther: 'Permitido',
    scopeOf: '{{action}}: dentro de un alcance de datos',
    why: '¿Por qué?',
    openPage: 'Abrir la página',
    canOpen: 'Puede abrir «{{object}}»',
    cannotOpen: 'No puede abrir «{{object}}»',
    stepUnrestricted: 'Un rol sin restricciones lo permite todo.',
    stepScope: 'Alcance de datos',
    pageNoScope:
      'Una página se puede abrir o no; los alcances de datos se aplican a las acciones que utiliza.',
    switchNoScope:
      'Esta acción se permite o se rechaza por completo; no tiene alcance de datos.',
    denial: {
      noGrant: 'Ningún rol la otorga.',
      humanOnly:
        'Solo una persona puede hacerlo; no se puede con una clave de API.',
      noRecords:
        'Un rol la otorga, pero su alcance de datos no incluye ningún registro.',
      keyDisabled: 'La clave está desactivada.',
      keyExpired: 'La clave ha caducado.',
      keyScope: 'La clave no incluye esta acción.',
      unknown: 'Este objeto ya no declara esta acción.',
      other: 'Rechazada. La vista técnica de depuración muestra los motivos.',
    },
    layer: {
      role: 'Alcance del rol:',
      defaultAccess: 'Acceso predeterminado:',
      sharingRules: 'Reglas de uso compartido:',
      restrictionRules: 'Reglas de restricción:',
      keyScope: 'Límite de la clave de API:',
      none: 'ninguno',
    },
    consistency: {
      title: 'Páginas y acciones',
      count: 'Por revisar: {{count}}',
      fine: 'Coherente',
      none: 'Todas las páginas que puede abrir muestran sus datos y todas sus acciones están en alguna página que puede abrir.',
      emptyPage:
        '«{{page}}» se abre, pero «{{object}} · {{action}}» está desactivada: la página aparece vacía o responde con un error 403.',
      unreachable:
        '«{{object}}» tiene acciones activadas, pero no se puede abrir ninguna de las páginas que lo usan ({{pages}}): solo funcionan a través de la API.',
    },
    editor: {
      objectsHint:
        'Una acción marcada está permitida ahora. «¿Por qué?» muestra los roles y las reglas de datos que lo determinan.',
      missingPage:
        'No puede abrir {{pages}}: estas acciones solo funcionan desde otras páginas o a través de la API.',
      settingsVisible:
        'Páginas visibles en Configuración del sistema: {{pages}}.',
      settingsNoneVisible: 'No ve ninguna página en Configuración del sistema.',
      pageOpens: 'Puede abrir esta página',
      pageClosed: 'No puede abrir esta página',
      pageNotOpen: 'Hay acciones activadas, pero no puede abrir la página.',
      pageMissingView:
        'La página se abre, pero sin permiso para ver su contenido aparece vacía.',
    },
    lowLevel: {
      title: 'Vista técnica de depuración',
      hint: 'Las tablas de datos subyacentes y las condiciones que aplica la capa de base de datos, para personal técnico.',
      none: 'No hay ninguna tabla de datos registrada',
      unrestricted: 'rol sin restricciones',
      everything: 'todos los registros y campos',
    },
    health: {
      title: 'Estado de la configuración',
      issues: 'Por revisar: {{count}}',
      fine: 'La configuración es coherente: no hay nada que corregir.',
      storedGrants: 'Permisos guardados que ya no se aplican',
      storedGrantsHint:
        'Un rol aún los guarda, pero aquello a lo que se refieren ha cambiado o ya no existe, así que no otorgan nada. Abre el rol para quitarlos.',
      grants: 'otorga {{object}} · {{action}}',
      writeGrant:
        'tiene un permiso de escritura que ya no se aplica en {{field}}',
      hidden: 'Recursos que no aparecen en ninguna pestaña',
      hiddenHint:
        'Tienen acciones registradas, pero ninguna pestaña del editor de roles los muestra, así que no se pueden otorgar desde allí.',
      untitled: 'Páginas identificadas por su ruta',
      untitledHint:
        'La ruta de estas páginas no tiene título, así que el editor de roles muestra su dirección. Asigna a la ruta un título de navegación o de migas de pan.',
      none: 'No se ha encontrado nada',
      problems: {
        unknownAction: 'La aplicación ya no declara esta acción.',
        invalidPolicy:
          'La configuración guardada ya no se ajusta a esta acción.',
        invalidWriteGrant:
          'Incluye un campo o una relación en los que no se puede escribir.',
      },
    },
    grantProblems: {
      unknownAction: 'Acción desconocida: {{action}}',
      unknownScope: 'Alcance de datos desconocido: {{scope}}',
      invalidScope: 'Valor no válido para el alcance de datos {{scope}}',
      scopeNotOffered: 'El alcance de datos {{scope}} no ofrece {{selection}}',
      duplicateScope: 'El alcance de datos {{scope}} está definido dos veces',
      invalidPolicy: 'La configuración guardada no es válida',
      unregisteredType:
        'El alcance de datos {{scope}} se aplica al tipo de recurso {{resourceType}}, que no está registrado',
      noRecordAccess:
        'El alcance de datos {{scope}} se aplica al tipo de recurso {{resourceType}}, que no admite alcances de datos',
      fieldNotWritable:
        '«{{field}}» no es un campo escalar de «{{collection}}» en el que se pueda escribir',
      relationNotFound:
        '«{{collection}}» no tiene ninguna relación «{{relation}}»',
      relationTargetNotFound:
        'El destino «{{target}}» de la relación «{{relation}}» no existe',
      throughNotSupported:
        'through requiere una relación belongsToMany y «{{relation}}» no lo es',
      throughNotFound:
        'La tabla intermedia «{{through}}» de la relación «{{relation}}» no existe',
    },
    reasons: {
      granted: '{{source}} permite {{target}}.',
      unrestricted: 'El acceso sin restricciones permite {{target}}.',
      noGrant: 'Ningún permiso autoriza {{target}}.',
      grantInvalid:
        '{{source}} concede {{target}}, pero ese permiso ya no se aplica.',
      fieldNotAllowed:
        'Uno o más campos de entrada, salida, filtro, orden o agrupación no están permitidos.',
      unknownField: '{{target}} solicita un campo que no está registrado.',
      noRecordAccess: 'Ningún alcance de datos permite esta acción.',
      emptyRecordAccess: 'El alcance de datos no incluye ningún registro.',
      databaseUnavailable:
        'Los permisos de base de datos están instalados sin conexión a una base de datos.',
      userRequired:
        'El alcance de datos depende de un usuario que haya iniciado sesión.',
    },
  },
  ruleSubjects: {
    appliesTo: 'Se aplica a',
    preview: 'Vista previa',
    addSubject: 'Añadir',
    removeSubject: 'Quitar {{name}}',
    addSubjectTitle: 'Añadir personas',
    addSubjectDescription: 'Elige una o varias opciones: {{types}}.',
    subjectType: 'Tipo',
    searchSubjects: 'Buscar',
    noSubjects: 'No hay coincidencias',
    required: 'Obligatorio',
    coversEveryone:
      'Incluye a todas las personas que pueden iniciar sesión, también a las que se añadan más adelante.',
    coversEveryoneAndOthers:
      '«{{name}}» ya incluye al resto de esta lista, también a las personas que se añadan más adelante. Los demás siguen en la regla y se aplican por separado si quitas «{{name}}».',
    coversAny: 'Se aplica a quien cumpla al menos una de estas opciones.',
  },
  unnamedPage: 'Página sin nombre ({{path}})',
  keyConflict: 'Este identificador de rol ya está en uso.',
  userPermissions: 'Usuarios y cuentas',
  readUsers: 'Ver usuarios',
  createUsers: 'Crear usuarios',
  updateUsers: 'Editar usuarios',
  assignRole: 'Asignar roles',
  identityConflict:
    'Este correo electrónico o nombre de usuario ya está en uso.',
  signInAgain: 'Volver a iniciar sesión',
  reload: 'Volver a cargar el rol',
  roles: 'Roles',
  roleSearch: 'Buscar roles por nombre',
  newRole: 'Nuevo rol',
  roleName: 'Nombre del rol',
  key: 'Identificador',
  actions: 'Acciones',
  actionsFor: 'Acciones para {{name}}',
  clear: 'Borrar filtros',
  save: 'Guardar',
  cancel: 'Cancelar',
  saving: 'Guardando…',
  confirm: 'Confirmar',
  enable: 'Activar',
  disable: 'Desactivar',
  revokeSessions: 'Cerrar sesiones',
  saved: '«{{name}}» guardado',
  // Read by role pages ejected before the New role dialog returned; keep until such copies are gone.
  required: 'Introduce un valor en este campo',
  protected: 'Protegido',
  protectedHint:
    'Este rol está protegido. Solo se admiten los cambios permitidos expresamente.',
  unsaved: 'Cambios sin guardar',
  discardTitle: '¿Descartar los cambios?',
  discardHint: 'Perderás los cambios sin guardar.',
  keepEditing: 'Seguir editando',
  failed: 'No se pudo completar la solicitud. Inténtalo de nuevo.',
  invalidRequest:
    'Algunos valores no son válidos. Revisa los datos o los filtros e inténtalo de nuevo.',
  retry: 'Reintentar',
  loading: 'Cargando',
  loadMore: 'Cargar más ({{shown}} de {{total}})',
  loadingMore: 'Cargando…',
  denied: 'No tienes acceso. Ponte en contacto con un administrador.',
  missing: 'Este registro no existe o se ha eliminado.',
  conflict:
    'La solicitud entra en conflicto con los datos actuales. Revisa la última versión del registro antes de volver a intentarlo.',
  sessionEnded: 'Tu sesión ha terminado. Vuelve a iniciar sesión.',
  access: 'Acceso',
  menuPages: 'Páginas del menú',
  otherPages: 'Otras páginas',
  permissionReadOnlyHint: 'Estos permisos son de solo lectura.',
  noRecordScope: 'Usar las reglas predeterminadas',
  permissionFilter: {
    limit: 'Hasta 20 condiciones',
    configure: 'Condiciones',
    title: 'Configurar el filtro de registros',
    description:
      'Aplica las condiciones al rol y guárdalo para que surtan efecto.',
    all: 'Cumplir todas las condiciones',
    any: 'Cumplir alguna condición',
    field: 'Campo',
    operator: 'Operador',
    valueType: 'Tipo de valor',
    value: 'Valor',
    text: 'Texto',
    number: 'Número',
    boolean: 'Sí o no',
    true: 'Sí',
    false: 'No',
    add: 'Añadir condición',
    remove: 'Quitar',
    cancel: 'Cancelar',
    apply: 'Aplicar',
    invalid:
      'Elige campos válidos y completa todos los valores. Incluye al menos una condición.',
    advanced:
      'Este filtro usa condiciones avanzadas. Se conservará salvo que lo vuelvas a configurar.',
    reconfigure: 'Volver a configurar',
    operators: {
      $eq: 'Es igual a',
      $ne: 'No es igual a',
      $includes: 'Contiene',
      $gt: 'Mayor que',
      $gte: 'Mayor o igual que',
      $lt: 'Menor que',
      $lte: 'Menor o igual que',
      $empty: 'Está vacío',
      $notEmpty: 'No está vacío',
    },
  },
  copyOfRole: '{{name}} (copia)',
  selectRole: 'Selecciona un rol',
  duplicateRole: 'Duplicar como rol nuevo',
  rename: 'Cambiar nombre',
  renameTitle: 'Cambiar el nombre del rol',
  discardChanges: 'Descartar cambios',
  unrestrictedRole: 'Todos los permisos',
  openPage: 'Permitir acceso',
  escalation: {
    roles:
      'Quien puede crear o cambiar roles puede dar cualquier permiso a cualquier rol, incluido el suyo. El servidor no lo limita a los permisos que ya tiene, así que concédelo solo a administradores de confianza.',
    users:
      'Asignar un rol da al usuario todo lo que ese rol permite, también si es un rol de administrador. Concédelo solo a administradores de confianza.',
    deleteUsers:
      'Eliminar usuarios borra sus cuentas para siempre: ya no podrán iniciar sesión y no se puede deshacer. Concédelo solo a administradores de confianza.',
  },
  reviewAndSave: 'Revisar y guardar',
  unsavedRisky: 'Cambios sin guardar (incluye permisos de alto riesgo)',
  review: {
    extensionRisky: 'Alto riesgo: {{count}}',
    title: 'Revisar los cambios',
    description_one:
      'Revisa {{count}} cambio antes de guardarlo. Los miembros no aparecen aquí: añadirlos o quitarlos surte efecto al instante.',
    description_many:
      'Revisa estos {{count}} cambios antes de guardarlos. Los miembros no aparecen aquí: añadirlos o quitarlos surte efecto al instante.',
    description_other:
      'Revisa estos {{count}} cambios antes de guardarlos. Los miembros no aparecen aquí: añadirlos o quitarlos surte efecto al instante.',
    highRisk_one:
      '{{count}} cambio concede permisos de alto riesgo. Asegúrate de que todas las personas con este rol deban tenerlos.',
    highRisk_many:
      '{{count}} cambios conceden permisos de alto riesgo. Asegúrate de que todas las personas con este rol deban tenerlos.',
    highRisk_other:
      '{{count}} cambios conceden permisos de alto riesgo. Asegúrate de que todas las personas con este rol deban tenerlos.',
    role: 'Rol',
    lapsedRemoved: 'Permiso obsoleto quitado: {{name}}',
    other: 'Han cambiado los filtros de registros',
    tabs: {
      menus: 'Acceso a páginas',
      objects: 'Operaciones de negocio',
      settings: 'Configuración del sistema',
    },
    added: 'Permitido',
    removed: 'Quitado',
    scope: 'Alcance cambiado',
    ownerAction: '{{owner}}: {{action}}',
    scopeChange: 'De «{{before}}» a «{{after}}»',
    scopeSet: 'Alcance: {{scope}}',
    scopeFilter: 'Condiciones de «{{scope}}» modificadas',
    scopeOf: '{{name}}: {{change}}',
    back: 'Seguir editando',
    confirm: 'Confirmar y guardar',
  },
  ruleHints: {
    inEffect:
      'Reglas de datos activas: {{rules}}. Amplían y limitan lo que puede ver este rol.',
    defaults: 'Acceso predeterminado: {{count}}',
    sharing: 'Reglas de uso compartido: {{count}}',
    restrictions: 'Reglas de restricción: {{count}}',
    wide: 'El acceso predeterminado abre todos los registros de esta tabla a cualquier rol que pueda verla. Considera limitarlo en Reglas de datos.',
  },
  // Read by role pages ejected before Members became a permission tab.
  roleSections: 'Secciones del rol',
  sectionPermissions: 'Permisos',
  roleCreated: 'Rol «{{name}}» creado',
  roleRenamed: 'El rol ahora se llama «{{name}}»',
  roleDuplicated: 'Rol duplicado como «{{name}}»',
  roleDeleted: 'Rol «{{name}}» eliminado',
  members: {
    removeTitle: '¿Quitar a {{name}} de este rol?',
    removeHint:
      'Perderá al instante lo que solo permitía este rol; los cambios de permisos sin guardar no se ven afectados.',
    checkPermissions: 'Comprobar permisos',
    tab: 'Miembros',
    empty: 'Nadie tiene este rol todavía',
    member: 'Miembro',
    type: 'Tipo',
    add: 'Añadir miembros',
    addTitle: 'Añadir miembros',
    addDescription: 'Cada persona que añadas tendrá este rol al instante.',
    search: 'Buscar por nombre',
    noMatches: 'Sin coincidencias',
    alreadyMember: 'Ya es miembro',
    addOne: 'Añadir',
    addMember: 'Añadir a {{name}}',
    added: 'Miembro añadido: {{name}}',
    remove: 'Quitar',
    removeMember: 'Quitar a {{name}}',
    removed: 'Miembro quitado: {{name}}',
    keepOne: 'Este rol debe conservar al menos un miembro.',
    onlyTypes: 'Este rol solo se puede asignar a: {{types}}.',
    typeNotAllowed: 'Este rol no se puede asignar a: {{type}}.',
    immediate:
      'Añadir y quitar miembros surte efecto al instante y no afecta a los cambios de permisos sin guardar.',
  },
  keyPermissions: {
    missing: 'No tienes: {{actions}}',
    quick: 'Ajustes rápidos',
    template: 'Partir de una plantilla…',
    readOnly: 'Solo lectura',
    everything: 'Todo lo que puedo hacer',
    clear: 'Borrar',
    hiddenSummary:
      'Las claves de API no admiten acceso a páginas ni acciones reservadas a personas (áreas: {{count}}), así que esos permisos están ocultos.',
    hiddenPagesOnly:
      'Las claves de API no admiten acceso a páginas, así que los permisos de página están ocultos. Las acciones sensibles y de alto riesgo nunca se seleccionan automáticamente: activa una a una las que necesite la clave.',
    hiddenShow: 'Mostrar ocultos',
    hiddenHide: 'Ocultar',
    hiddenPages: 'Todo el acceso a páginas',
    selectedRecords: 'Registros seleccionados',
    recordsChosen: 'Registros elegidos: {{count}}',
  },
  permissionEditor: {
    savedScope: 'Alcance guardado',
    menusTab: 'Acceso a páginas',
    objectsTab: 'Operaciones de negocio',
    settingsTab: 'Configuración del sistema',
    noMenus: 'No hay páginas',
    openView: 'Activar «{{action}}»',
    opensWith: 'Se muestra con «{{action}}»',
    objects: 'Operaciones',
    search: 'Buscar objetos o acciones',
    clearSearch: 'Borrar búsqueda',
    noResults: 'Ningún objeto ni acción coincide',
    empty:
      'Esta aplicación aún no declara acciones. Las acciones, como «Ver clientes», se declaran al desarrollar una función de negocio y aparecen aquí para activarlas con un alcance de datos.',
    objectColumn: 'Módulo',
    operationsColumn: 'Acciones',
    otherGroup: 'Otros',
    selectObject: 'Todas las acciones de {{object}}',
    selectGroup: 'Todas las acciones en {{group}}',
    selectAll: 'Todas las acciones',
    quickAllHint: 'Activa o desactiva todas las acciones configurables',
    sameAsViewShort: 'Igual que ver',
    objectsHint:
      'Al marcar una página se marcan también las acciones predeterminadas que se pueden activar automáticamente. Los cambios en los permisos surten efecto solo después de guardarlos. Haz clic en una etiqueta para ajustar el alcance de datos; las de borde discontinuo usan el alcance de «Ver» y cambian con él.',
    onlyEnabled: 'Mostrar solo activadas',
    sameAsView: 'Igual que ver ({{scope}})',
    sameAsObjectView: 'Igual que ver {{object}} ({{scope}})',
    needsView: 'Requiere ver {{object}}',
    scopeFor: 'Alcance de datos de {{action}}',
    scopeForSlot: '{{action}}: {{scope}}',
    managed: 'Gestionado por la aplicación',
    unrestrictedTitle: 'Todos los permisos (sin restricciones)',
    unrestrictedDescription:
      'Este rol tiene todos los permisos, incluidos los que se añadan más adelante. Sus permisos son de solo lectura.',
    confirmDisable_one:
      'Si desactivas {{actions}}, también se desactiva {{dependents}}, que lo necesita.',
    confirmDisable_many:
      'Si desactivas {{actions}}, también se desactivan {{dependents}}, que lo necesitan.',
    confirmDisable_other:
      'Si desactivas {{actions}}, también se desactivan {{dependents}}, que lo necesitan.',
    confirm: 'Desactivar',
    confirmDisableTitle: '¿Desactivar también estas acciones?',
    confirmRisky: '«{{action}}» es una acción de alto riesgo.',
    confirmRiskyMany:
      'Esto activa {{count}} acciones de alto riesgo: {{actions}}.',
    confirmRiskyTitle: '¿Activar una acción de alto riesgo?',
    confirmRiskyAction: 'Activar',
    dismiss: 'Cerrar',
    noticeScopeReset_one:
      '{{actions}} queda limitada al alcance de «Ver» ({{view}}) y no se ampliará cuando se amplíe «Ver».',
    noticeScopeReset_many:
      '{{actions}} quedan limitadas al alcance de «Ver» ({{view}}) y no se ampliarán cuando se amplíe «Ver».',
    noticeScopeReset_other:
      '{{actions}} quedan limitadas al alcance de «Ver» ({{view}}) y no se ampliarán cuando se amplíe «Ver».',
    noticeAutoEnabled: 'También se ha activado lo que necesita: {{actions}}.',
    noticeStaysOff_one: '{{actions}} sigue sin activarse.',
    noticeStaysOff_many: '{{actions}} siguen sin activarse.',
    noticeStaysOff_other: '{{actions}} siguen sin activarse.',
    noticeTurnOnFirst_one:
      'Activa primero {{actions}}: nunca se activa automáticamente.',
    noticeTurnOnFirst_many:
      'Activa primero {{actions}}: nunca se activan automáticamente.',
    noticeTurnOnFirst_other:
      'Activa primero {{actions}}: nunca se activan automáticamente.',
    noticeManagedRequirement_one:
      'La aplicación gestiona {{actions}} y no se puede activar aquí.',
    noticeManagedRequirement_many:
      'La aplicación gestiona {{actions}} y no se pueden activar aquí.',
    noticeManagedRequirement_other:
      'La aplicación gestiona {{actions}} y no se pueden activar aquí.',
    noticeManagedDependent_one:
      'No se ha desactivado nada: {{actions}}, que gestiona la aplicación, lo necesita.',
    noticeManagedDependent_many:
      'No se ha desactivado nada: {{actions}}, que gestiona la aplicación, lo necesitan.',
    noticeManagedDependent_other:
      'No se ha desactivado nada: {{actions}}, que gestiona la aplicación, lo necesitan.',
    opensEmpty: 'Se abre vacía',
    defaultsAdded:
      'También se ha permitido {{actions}} con el alcance predeterminado.',
    adjustOperations: 'Ajustar acciones',
    usedOn: 'Se usa en: {{pages}}',
    notOnPage: 'No se usa en ninguna página',
    missingPage:
      'Este rol no puede abrir {{pages}}: estas acciones solo funcionan desde otras páginas o a través de la API.',
    sensitive: 'Sensible',
    highRisk: 'Alto riesgo',
    settingsPageColumn: 'Módulo',
    settingsEntryColumn: 'Abrir página',
    settingsActionsColumn: 'Acciones',
    enterPage: 'Abrir página',
    searchSettings: 'Buscar páginas de configuración o acciones',
    settingsVisible:
      'Páginas que ve este rol en Configuración del sistema: {{pages}}.',
    settingsNoneVisible:
      'Este rol no ve ninguna página en Configuración del sistema. Activa «Abrir página» para mostrar una.',
    settingsPagesOpen: '{{visible}} / {{total}} páginas abiertas',
    publicPage: 'Todos',
    searchPages: 'Buscar páginas',
    onlyChecked: 'Solo marcadas',
    noMatchingPages: 'Ninguna página coincide',
    toggleGroup: 'Mostrar u ocultar {{group}}',
    usedOnLabel: 'Se usa en',
    pageOpens: 'Este rol puede abrir esta página',
    pageClosed: 'Este rol no puede abrir esta página',
    humanOnly: 'Solo personas',
    lapsed: 'Obsoleto',
    quoted: '«{{text}}»',
    filterAll: 'Todo',
    filterEnabled: 'Activado',
    filterRisky: 'Alto riesgo o sensible',
    filterWarnings: 'Avisos',
    searchTab: 'Buscar en esta pestaña',
    undo: 'Deshacer',
    showIds: 'Mostrar ID de permisos',
    noSettingsPageEntry: 'Sin página propia',
    pageNotOpen:
      'Hay acciones activadas, pero este rol no puede abrir la página.',
    openPage: 'Permitir abrir la página',
    pageMissingView:
      'La página se abre, pero este rol no puede ver su contenido, así que aparece vacía.',
    noPageNeeded: 'No necesita página',
    turnedOff: 'Desactivado: {{actions}}.',
    turnedOffWith:
      'Desactivado: {{actions}} y las acciones que dependen de ello ({{dependents}}).',
    lapsedHeading: 'Ya no disponibles',
    lapsedHint:
      'Estos permisos hacen referencia a acciones que la aplicación ya no declara. No tienen efecto; quítalos para limpiar el rol.',
    removeLapsed: 'Quitar',
  },
};

export default settings;
