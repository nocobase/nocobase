import type { LocaleResource } from '@nocobase/i18n';

import auditLabels from '../../locales/es-ES.js';
import type enUS from './en-US.js';

const resource: LocaleResource<typeof enUS> = {
  ...auditLabels,
  reminderTemplates: {
    expiry: 'Clave de API próxima a vencer',
    idle: 'Clave de API inactiva',
    expiring: 'Una clave está a punto de vencer.',
    disabling: 'Una clave inactiva se desactivará pronto.',
    owner: 'El propietario de la clave.',
    rule: 'El propietario siempre recibe un recordatorio en la aplicación.',
    language: 'Se usa el idioma preferido del propietario.',
    name: 'Nombre de la clave',
    date: 'Fecha de vencimiento',
    disable: 'Fecha de desactivación',
  },
  navigation: {
    personal: 'Claves de API personales',
    system: 'Claves de API',
  },
  permissions: {
    apiKeys: 'Claves de API',
    personalApiKeys: 'Claves de API personales',
    read: 'Ver claves',
    readDescription:
      'Ver las claves del sistema, las de los miembros y las reglas de claves',
    manage: 'Gestionar claves',
    manageDescription:
      'Gestionar las claves del sistema, revocar las de los miembros y editar las reglas',
    create: 'Crear claves personales',
    createDescription:
      'Permitir a los miembros crear sus propias claves de API personales',
  },
  templates: {
    readOnly: 'Solo lectura',
  },
  common: {
    sameAsMe: 'Igual que yo',
    custom: 'Personalizado',
    never: 'No caduca',
    neverUsed: 'Sin usar',
    expired: 'Caducada',
    disabled: 'Desactivada',
    daysLeft_one: 'Queda {{count}} día',
    daysLeft_many: 'Quedan {{count}} días',
    daysLeft_other: 'Quedan {{count}} días',
    expiresSoon_one: 'Caduca en {{count}} día',
    expiresSoon_many: 'Caduca en {{count}} días',
    expiresSoon_other: 'Caduca en {{count}} días',
    createdOn: 'Creada el {{date}}',
    permissionsCount_one: '{{count}} permiso',
    permissionsCount_many: '{{count}} permisos',
    permissionsCount_other: '{{count}} permisos',
    objectsCount_one: 'en {{count}} objeto',
    objectsCount_many: 'en {{count}} objetos',
    objectsCount_other: 'en {{count}} objetos',
    recordsLimited_one: '{{count}} registro seleccionado',
    recordsLimited_many: '{{count}} registros seleccionados',
    recordsLimited_other: '{{count}} registros seleccionados',
    cancel: 'Cancelar',
    done: 'Listo',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'No se pudo copiar. Selecciona el texto y cópialo manualmente.',
    loadFailed: 'No se pudo cargar. Vuelve a intentarlo.',
    retry: 'Reintentar',
    notFound: 'Esta clave no existe o no es tuya.',
    signedOut: 'Sesión caducada',
    signedOutHint: 'Vuelva a iniciar sesión para ver estas claves.',
    forbidden: 'Acceso denegado',
    forbiddenHint:
      'No tiene permiso para ver estas claves. Póngase en contacto con un administrador.',
  },
  personal: {
    title: 'Claves de API personales',
    description:
      'Una clave personal actúa en tu nombre y nunca tiene más permisos que tú. Deja de funcionar si sales del equipo o se desactiva tu cuenta. Para integraciones de larga duración, usa una clave del sistema.',
    myKeys: 'Claves personales',
    count_one: '{{count}} clave',
    count_many: '{{count}} claves',
    count_other: '{{count}} claves',
    newKey: 'Nueva clave personal',
    empty: 'Aún no tienes claves de API',
    emptyCannotCreate: 'Tu rol no te permite crearlas.',
    cannotCreate:
      'Tu rol no te permite crear claves. Puedes seguir viendo y revocando las que ya tienes.',
    columns: {
      name: 'Nombre',
      scope: 'Qué puede hacer',
      expiry: 'Caducidad',
      lastUsed: 'Último uso',
    },
    rotate: 'Rotar',
    revoke: 'Revocar',
    open: 'Abrir',
    reminderSameAsMe:
      '“{{name}}” — Quien tenga esta clave puede llamar a la API con todos tus permisos actuales y futuros, pero no puede usarla para iniciar sesión ni gestionar tu cuenta. Revócala si ya no la necesitas.',
    reminderIdle:
      '«{{name}}» lleva {{days}} días sin usarse. Revócala si ya no hace falta.',
    revokeTitle: '¿Revocar «{{name}}»?',
    revokeDescription:
      'Todo lo que use esta clave dejará de funcionar de inmediato. Esta acción no se puede deshacer.',
    revoked: 'Clave revocada',
    revokeFailed: 'No se pudo revocar la clave.',
    rotateTitle: '¿Rotar «{{name}}»?',
    rotateDescription:
      'El valor anterior deja de funcionar de inmediato. Se conservan el nombre y los permisos. La vigencia vuelve a contar desde ahora y puede acortarse por el límite actual.',
    rotateFailed: 'No se pudo rotar la clave.',
    rotated: 'Nuevo valor de «{{name}}»',
    emptyHint:
      'Crea una para llamar a la API en tu nombre desde un script o una herramienta.',
  },
  system: {
    title: 'Claves de API',
    refresh: 'Actualizar',
    description:
      'Gestiona las claves del sistema, las de los miembros y las reglas de claves. Para tus propias llamadas, usa las claves de API personales.',
    descriptionWithLink:
      'Gestiona las claves del sistema, las de los miembros y las reglas de claves. Para tus propias llamadas, usa {{link}}.',
    tabs: {
      system: 'Claves del sistema',
    },
    personalKeys: 'Claves de API personales',
    more: 'Más acciones',
    memberReview: 'Revisar claves de miembros',
    keyRules: 'Reglas de claves',
    newKey: 'Nueva clave del sistema',
    search: 'Buscar claves',
    clearSearch: 'Borrar búsqueda',
    empty: 'Aún no hay claves del sistema',
    columns: {
      status: 'Estado',
    },
    ownedBy: 'Responsable: {{name}}',
    noOwner: 'Sin responsable',
    managedTag: 'Gestionada · {{title}}',
    statusEnabled: 'Activada',
    enable: 'Activar',
    disable: 'Desactivar',
    enabled: 'Clave activada',
    disabled: 'Clave desactivada',
    delete: 'Eliminar',
    deleted: 'Clave eliminada',
    failed: 'No se pudo guardar el cambio.',
    disableTitle: '¿Desactivar «{{name}}»?',
    disableDescription:
      'Las llamadas con esta clave fallarán de inmediato hasta que se vuelva a activar. Se conservan sus permisos y su historial de cambios.',
    disableManaged:
      'Las llamadas con esta clave fallarán de inmediato y se avisará a {{title}} de que se ha desactivado.',
    deleteTitle: '¿Eliminar «{{name}}»?',
    deleteDescription:
      'Se eliminan la clave, su cuenta de servicio y sus permisos. Todo lo que la use dejará de funcionar. Esta acción no se puede deshacer.',
    deleteManaged:
      'Se eliminan la clave, su cuenta de servicio y sus permisos, y se avisa a {{title}}. Esta acción no se puede deshacer.',
    create: {
      title: 'Nueva clave del sistema',
      breadcrumb: 'Nueva clave del sistema',
      namePlaceholder: 'Por ejemplo: sincronización con el ERP',
      descriptionPlaceholder: 'Opcional: qué la usa y para qué',
      owner: 'Responsable',
      ownerHint:
        'Recibe el recordatorio de caducidad y los avisos sobre la clave. La clave no actúa en su nombre y sigue funcionando si se va.',
      expiryHint:
        'Rótala antes de que caduque; al rotarla se conservan su identidad y sus permisos.',
      dataRules:
        'Puede acceder a todos los registros o solo a los seleccionados: una clave del sistema no es un miembro, así que «míos» y otros registros relativos a una persona no se aplican. Las reglas de restricción sí se le aplican.',
    },
    created: {
      title: 'Clave del sistema creada',
      identity: 'Su propia cuenta de servicio',
    },
    detail: {
      breadcrumb: 'Clave del sistema',
      edit: 'Editar',
      check: 'Comprobación de permisos',
      permissions: 'Permisos',
      activity: 'Historial de cambios',
      save: 'Guardar',
      saved: 'Permisos guardados',
      discard: 'Descartar cambios',
      saveHint:
        'Los cambios se aplican en cuanto los guardas. En el historial de cambios puedes ver los permisos anteriores y posteriores.',
      managed:
        'Gestionada por {{title}}: sus permisos y su rotación se cambian allí. Aquí puedes verla, desactivarla o eliminarla.',
      rotateDescription:
        'La clave recibe un valor nuevo y el anterior deja de funcionar de inmediato. Se conservan su identidad, el nombre, los permisos y el historial de cambios.',
    },
    activity: {
      create: 'Creación',
      update: 'Edición',
      permissions: 'Cambio de permisos',
      rotate: 'Rotación',
      disable: 'Desactivación',
      enable: 'Activación',
      delete: 'Eliminación',
      adopt: 'Importación',
      system: 'Sistema',
      before: 'Antes',
      after: 'Después',
      nothing: 'Nada',
      showAll: 'Mostrar todos los cambios',
      collapse: 'Contraer',
      more: '+{{count}} más',
      summary: '{{before}} antes · {{after}} después',
      addedCount: '+{{count}} añadidos',
      removedCount: '−{{count}} quitados',
      changedCount: '~{{count}} modificados',
      expiryDays_one: 'Caduca en {{count}} día',
      expiryDays_many: 'Caduca en {{count}} días',
      expiryDays_other: 'Caduca en {{count}} días',
      expiryNever: 'No caduca',
      initialPermissions: 'Permisos iniciales',
      nameChanged: 'Nombre: {{before}} → {{after}}',
      descriptionChanged: 'Descripción: {{before}} → {{after}}',
      ownerAssigned: 'Responsable asignado',
      ownerRemoved: 'Responsable quitado',
      ownerReassigned: 'Responsable cambiado',
      rotatedPrefix: 'Nuevo prefijo de la clave:',
      disabledIdle:
        'Desactivada automáticamente tras {{days}} días de inactividad',
    },
    emptyHint:
      'Crea una para que una integración llame a la API sin la cuenta de una persona.',
  },
  members: {
    hint: 'Consulta el resumen de permisos y el último uso de las claves personales de todos los miembros. Quien tenga permisos de gestión puede revocarlas. Los secretos no se muestran y los permisos no se pueden modificar.',
    inheritsMember: 'Hereda los permisos del miembro',
    search: 'Buscar claves o miembros',
    filter: 'Mostrar',
    filters: {
      all: 'Todas',
      sameAsMember: 'Hereda los permisos del miembro',
      idle: 'Sin usar desde hace {{count}} días',
    },
    reset: 'Restablecer',
    columns: {
      member: 'Miembro',
    },
    empty: 'Aún no hay claves de miembros',
    previous: 'Anterior',
    next: 'Siguiente',
    revokeTitle: '¿Revocar «{{name}}» de {{member}}?',
    revokeDescription:
      'Todo lo que use esta clave dejará de funcionar de inmediato y {{member}} no podrá recuperarla. Esta acción no se puede deshacer.',
    revoked: 'Clave revocada',
    emptyHint:
      'Las claves personales que creen los miembros aparecerán aquí para revisarlas.',
  },
  rules: {
    newKeysOnly:
      'Las reglas solo se aplican a las claves que se creen o roten a partir de ahora; las existentes conservan su caducidad.',
    whoMay: 'Ir a Roles y permisos',
    sameAsMe: {
      title: 'Permisos de las claves personales',
      description:
        'Si está activado, los miembros pueden crear claves personales con la opción «Igual que yo». Quien tenga una de estas claves puede llamar a la API con todos los permisos del titular, pero no puede usarla para iniciar sesión ni gestionar la cuenta. Si está desactivado, hay que elegir los permisos de cada clave personal nueva.',
      allow: 'Permitir que los miembros creen claves con todos sus permisos',
    },
    maxDays: {
      title: 'Vigencia máxima de las claves personales',
      description:
        'Las claves personales con permisos elegidos no pueden durar más.',
    },
    defaultDays: {
      title: 'Vigencia predeterminada de una clave personal nueva',
      description:
        'La caducidad que aparece inicialmente cuando un miembro crea una clave.',
    },
    idle: {
      title: 'Desactivar las claves inactivas tras',
      description:
        'Se aplica a las claves personales y del sistema que se creen o roten a partir de ahora; las anteriores conservan la regla que tenían. Se avisa al responsable una semana antes.',
      off: 'Desactivado',
    },
    noLimit: 'Sin límite',
    readOnly:
      'Solo quien gestiona las claves del sistema puede cambiar las reglas.',
    saved: 'Reglas guardadas',
    restored: 'Regla restaurada',
    failed: 'No se pudieron guardar las reglas.',
    allowed: 'permitido',
    notAllowed: 'no permitido',
    sourceLabel: 'Origen:',
    source: {
      default: 'Predeterminado',
      config: 'config.yml',
      environment: 'Variable de entorno',
      store: 'Guardado aquí',
      code: 'Código de la aplicación',
    },
    reason: {
      environment: 'Cambia {{name}} para cambiar esta regla.',
      locked: 'Bloqueada por el despliegue (config.locked).',
      notWritable: 'La define el despliegue; cámbiala en config.yml.',
    },
    restoreConfig: 'Restaurar el valor de config.yml ({{value}})',
    restoreDefault: 'Restaurar el valor predeterminado ({{value}})',
    storeDisabled:
      'Esta aplicación no guarda ajustes mientras se ejecuta (config.store.type: none). Cambia las reglas en config.yml o en las variables de entorno API_KEYS_* y reinicia.',
    shadowed:
      'Guardado, pero una variable de entorno mantiene el valor en uso: {{names}}.',
    errors: {
      conflict:
        'Otra persona cambió los ajustes primero. Se cargaron las reglas más recientes; revísalas y vuelve a guardar.',
      conflictPending:
        'Otra persona cambió los ajustes primero y este servidor aún no ha cargado su cambio. Tus cambios se conservan; vuelve a guardar en un momento.',
      readOnly:
        'Esta aplicación no puede guardar las reglas mientras se ejecuta.',
      locked: 'El despliegue bloquea una regla que cambiaste.',
      invalid:
        'Una regla está fuera de rango. Revisa los valores y vuelve a guardar.',
      forbidden: 'No puedes cambiar las reglas.',
      failed: 'No se pudieron guardar las reglas.',
    },
    leave: {
      title: '¿Descartar los cambios sin guardar?',
      description: 'Tus cambios en las reglas de claves no se han guardado.',
      keep: 'Seguir editando',
      discard: 'Descartar cambios',
    },
  },
  check: {
    systemKey: 'Clave del sistema',
    personalKey: 'Clave personal',
    systemIdentity: 'Clave del sistema',
    search: 'Buscar',
    change: 'Cambiar',
    none: 'No se encontró nada',
    loadMore: 'Cargar más ({{shown}} de {{total}})',
    loading: 'Cargando…',
  },
  create: {
    title: 'Nueva clave personal',
    breadcrumb: 'Nueva clave personal',
    name: 'Nombre',
    namePlaceholder: 'Por ejemplo: sincronización de informes',
    description: 'Descripción',
    descriptionPlaceholder: 'Opcional: qué equipo o proceso la usa',
    scope: 'Permisos',
    custom: 'Personalizado (recomendado)',
    customHint:
      'Elige entre tus permisos actuales; no se podrán cambiar después de crear la clave. Las acciones sensibles y de alto riesgo debes seleccionarlas tú.',
    sameAsMe: 'Igual que yo',
    highRisk: 'Alto riesgo',
    sameAsMeHint:
      'A través de la API, la clave puede hacer todo lo que permiten tus roles, y sus permisos cambian con ellos.',
    sameAsMeKeeps:
      'Incluye todas las acciones de la API que permiten tus roles, también las sensibles y las de alto riesgo, y se le aplican todas tus reglas de datos.',
    sameAsMeNever:
      'No incluye el acceso a páginas ni la aprobación de códigos de dispositivo en el navegador.',
    sameAsMeOff:
      'Desactivado por tu administrador: hay que elegir los permisos de cada clave personal. Si necesitas esta opción, contacta con tu administrador.',
    sameAsMeOffManager:
      'Desactivado: hay que elegir los permisos de cada clave personal. Para activarlo, ve a Configuración del sistema → Claves de API → Reglas de claves y activa «Permitir que los miembros creen claves con todos sus permisos».',
    goToKeyRules: 'Ir a Reglas de claves',
    sameAsMeWarning:
      'Quien tenga esta clave puede llamar a la API con todos tus permisos actuales y futuros, pero no puede usarla para iniciar sesión ni gestionar tu cuenta. Úsala solo en scripts de confianza en tu propio dispositivo.',
    expiry: 'Caduca en',
    days_one: '{{count}} día',
    days_many: '{{count}} días',
    days_other: '{{count}} días',
    never: 'No caduca',
    neverDiscouraged: 'No se recomienda una clave que no caduque.',
    maxDays_one: 'Tu administrador permite {{count}} día como máximo.',
    maxDays_many: 'Tu administrador permite {{count}} días como máximo.',
    maxDays_other: 'Tu administrador permite {{count}} días como máximo.',
    template: 'Empezar con una plantilla…',
    quick: 'Ajustes rápidos',
    everything: 'Todo lo que puedo hacer',
    readOnly: 'Solo lectura',
    clear: 'Borrar',
    dataRules:
      'Los registros que ve la clave también dependen de las reglas de datos (acceso predeterminado, uso compartido y restricción), igual que en tu caso.',
    records: 'Registros:',
    allRecords: 'Todos',
    selectedRecords_one: '{{count}} seleccionado',
    selectedRecords_many: '{{count}} seleccionados',
    selectedRecords_other: '{{count}} seleccionados',
    noneSelected: 'Aún no hay nada seleccionado',
    pickRecords: 'Limitar a algunos registros',
    moreRecords: 'Mostrar más',
    searchRecords: 'Buscar',
    noRecords: 'No hay registros que puedas elegir',
    useAll: 'Todos los registros',
    nothingSelected: 'Elige al menos un permiso.',
    pickRequired: 'Elige los registros de {{name}}.',
    submit: 'Crear clave',
    submitting: 'Creando…',
    failed: 'No se pudo crear la clave.',
    errors: {
      API_KEY_CREATION_FORBIDDEN: 'Tu rol no te permite crear claves.',
      SAME_AS_ME_DISABLED:
        'Las claves con tus mismos permisos están desactivadas. Elige lo que puede hacer la clave.',
      KEY_SCOPE_EXCEEDS_YOURS:
        'La clave podría hacer más de lo que puedes hacer tú ahora. Recarga la página y vuelve a elegir.',
      KEY_ACTION_HUMAN_ONLY:
        'Una de estas acciones solo puede realizarla una persona.',
      EXPIRY_REQUIRED: 'Elige cuándo caduca la clave.',
      INVALID_EXPIRY: 'Elige una caducidad que permita tu administrador.',
      NAME_REQUIRED: 'Introduce un nombre.',
      INVALID_NAME:
        'El nombre de la clave puede tener 100 caracteres como máximo.',
      EMPTY_SCOPE: 'Elige al menos un permiso.',
      SYSTEM_KEY_SCOPE:
        'Una clave del sistema no actúa como ningún miembro: dale acceso a todos los registros o a los seleccionados, no a registros relativos a una persona.',
      INVALID_OWNER: 'Elige como responsable a un miembro activo.',
      SYSTEM_KEY_MANAGED:
        'Esta clave se gestiona en otro lugar: cambia allí sus permisos y rótala allí.',
    },
  },
  created: {
    title: 'Clave creada',
    onceOnly:
      'La clave solo se muestra esta vez. Cópiala ahora: cuando salgas de aquí no podrás volver a verla, solo rotarla.',
    secret: 'Clave',
    name: 'Nombre',
    identity: 'Actúa como',
    you: 'Tú ({{name}})',
    expires: 'Caducidad',
    example: 'Pruébala',
    done: 'Ya la he guardado',
  },
  detail: {
    breadcrumb: 'Clave',
    key: 'Clave',
    expires: 'Caducidad',
    lastUsed: 'Último uso',
    description: 'Descripción',
    what: 'Qué puede hacer',
    sameAsMe:
      'Esta clave puede realizar todas las acciones de la API que permiten tus roles, también las sensibles, las de alto riesgo y las que recibas más adelante, con las mismas reglas de datos que tú. No incluye el acceso a páginas ni la aprobación de códigos de dispositivo en el navegador.',
    lapsed_one:
      '{{count}} permiso ya no funciona: tú ya no lo tienes, así que la clave tampoco. Volverá cuando lo recuperes.',
    lapsed_many:
      '{{count}} permisos ya no funcionan: tú ya no los tienes, así que la clave tampoco. Volverán cuando los recuperes.',
    lapsed_other:
      '{{count}} permisos ya no funcionan: tú ya no los tienes, así que la clave tampoco. Volverán cuando los recuperes.',
    fixed:
      'Los permisos de una clave personal no se pueden cambiar. Para darle más, crea una clave nueva y revoca esta.',
    records: 'Registros: {{records}}',
  },
};

export default resource;
