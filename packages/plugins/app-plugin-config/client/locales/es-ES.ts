import type { ConfigClientResource } from './en-US.js';

const esES: ConfigClientResource = {
  access: {
    section: 'Sistema',
    settings: { application: 'Configuración de la aplicación' },
    actions: { read: 'Ver', update: 'Modificar' },
  },
  common: { close: 'Cerrar', loading: 'Cargando' },
  workspace: {
    toolbar: 'Buscar y filtrar ajustes',
    entryDiscard:
      'Lo que has introducido en este formulario no se ha guardado y se perderá.',
    summary:
      'Gestiona los ajustes de ejecución, consulta el origen de cada valor y mantén las instancias sincronizadas.',
    help: 'Cómo se combinan los valores',
    toggle: 'Mostrar u ocultar la lista de secciones',
    title: 'Secciones',
    description: 'Elige una sección de configuración para ver sus ajustes.',
    categories: 'Categorías',
    collapseAll: 'Contraer todo',
    expandAll: 'Expandir todo',
    status: 'Filtrar por estado',
    clearSearch: 'Borrar búsqueda',
    results:
      'Secciones con coincidencias: {{count}}. Elige una a la izquierda para desplazarte hasta ella; los filtros se mantienen.',
    copy: 'Copiar comando',
    copied: 'Comando copiado',
    copyFailed: 'No se pudo copiar el comando',
    inherited: 'Sin definir · usa {{value}}',
    notSet: 'Sin definir',
    changesOpen: 'Ver cambios',
    changesTitle: 'Cambios sin guardar',
    jump: 'Ir al ajuste',
    undo: 'Deshacer este cambio',
    leaveTitle: '¿Descartar los cambios sin guardar?',
    leaveDescription:
      'Se perderán los cambios de ajustes que aún no se han guardado.',
    stay: 'Seguir editando',
    discard: 'Descartar y salir',
    entriesNote:
      'Las entradas se comprueban y guardan en su propio diálogo, aparte de la barra de guardado.',
    sync: 'Sincronización',
    heartbeat: 'Latido',
    nodesTitle: 'Instancias',
    nodesDescription:
      'La revisión del almacén que ejecuta cada instancia, lo que espera un reinicio y las huellas de sus capas de archivo y de entorno.',
    readWrite: 'Editable en línea',
    readOnly: 'Solo lectura',
    pendingBadge: 'Espera reinicio',
    unsavedBadge: 'Cambios sin guardar: {{count}}',
    hitsBadge: 'Coincidencias: {{count}}',
  },
  nav: {
    title: 'Configuración de la aplicación',
    description:
      'Ajustes en tiempo de ejecución, el origen de cada valor y la sincronización de instancias',
  },
  page: {
    title: 'Configuración de la aplicación',
    precedence:
      'Los valores se combinan en este orden: variables de entorno > cambios en línea (store) > archivo de configuración (config.yml) > valores predeterminados integrados. Los secretos nunca se muestran.',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed:
      'No se pudo actualizar. La configuración mostrada se cargó antes.',
    refresh: 'Actualizar',
    loadFailed: 'No se pudo cargar la configuración.',
    retry: 'Reintentar',
    tabs: { items: 'Ajustes', nodes: 'Sincronización de instancias' },
    single: 'única',
    pending: {
      title_one:
        '{{count}} ajuste está guardado y se aplicará tras un reinicio',
      title_other:
        '{{count}} ajustes están guardados y se aplicarán tras un reinicio',
      title_many:
        '{{count}} ajustes están guardados y se aplicarán tras un reinicio',
      all: ' (incluidos ajustes que requieren reiniciar todas las instancias)',
      paths: 'Pendientes: {{paths}}',
      showOnly: 'Mostrar solo estos',
      restart: 'Reiniciar para aplicar',
    },
    noStore: {
      title:
        'Solo lectura: el almacén de configuración en tiempo de ejecución está desactivado',
      description:
        'Para cambiar los ajustes aquí y mantener las instancias sincronizadas, establezca config.store.type: database en config.yml, o APP_CONFIG_STORE=database.',
    },
    readOnly: {
      title: 'Puede ver la configuración, pero no cambiarla',
      description:
        'Para cambiar ajustes y reiniciar instancias se necesita el permiso “Configuración de la aplicación · Modificar”.',
    },
    storeErrors: 'Algunos valores almacenados no se pudieron usar: {{paths}}',
  },
  filters: {
    search: 'Buscar por nombre, ruta, descripción o variable de entorno…',
    clear: 'Borrar',
    all: 'Todos',
    editable: 'Editables',
    customized: 'Personalizados',
    pendingRestart: 'Pendiente de reinicio',
    lockedByEnv: 'Entorno',
    empty: 'Ningún ajuste coincide con estos filtros.',
    reset: 'Restablecer filtros',
  },
  item: {
    source: {
      store: 'Cambiado en línea',
      deployment: '{{name}}',
      defaults: 'Predeterminado',
      runtime: 'Tiempo de ejecución',
      env: 'Entorno',
    },
    pendingRestart: 'Pendiente de reinicio',
    needsRestart: 'Requiere reinicio',
    needsRestartAll: 'Requiere reiniciar todas las instancias',
    encrypted: 'Cifrado',
    unsaved: 'Sin guardar',
    on: 'Activado',
    off: 'Desactivado',
    empty: '(vacío)',
    secretPlaceholder:
      'Almacenado cifrado · déjelo en blanco para conservarlo, escriba para reemplazarlo',
    arrayPlaceholder: 'Array JSON, como ["a", "b"]',
    invalidArray: 'Introduzca un array JSON.',
    undo: 'Deshacer',
    reset: 'Restablecer valor predeterminado',
    clearSecret: 'Borrar',
    willReset: 'Se restablece a {{value}}',
    builtIn: 'valor predeterminado integrado',
    running: 'En ejecución',
    afterRestart: 'tras reiniciar',
    shadowed: 'El valor almacenado {{value}} está anulado por {{variable}}',
    defaultValue: 'Predeterminado: {{value}} ({{source}})',
    shadowedRunning: 'En uso: {{value}} de {{variable}}',
    stale: {
      title: 'Este cambio ya no se puede guardar:',
      missing: 'el ajuste ya no aparece en la lista.',
      action: 'el ajuste ya no acepta este cambio.',
      secret: 'ha cambiado si el ajuste es secreto.',
      type: 'ha cambiado el tipo del ajuste.',
      permission: 'ya no puede cambiar los ajustes.',
      undo: 'Deshacer cambio no válido',
    },
    secretNote: 'Almacenado cifrado y nunca se muestra',
    details: 'Origen y CLI',
    hideDetails: 'Ocultar',
    readonly: {
      bootstrap: 'Se carga al iniciar',
      shadowedByEnv: 'Definido por una variable de entorno',
      shadowedByEnvNamed: 'Definido por {{variable}}',
      locked: 'Bloqueado por el despliegue',
      noPermission: 'Solo ver',
      storeDisabled: 'Almacén desactivado',
      notWritable: 'No se puede cambiar en línea',
      variantKey: 'Selecciona una variante',
      unknownPath: 'No se puede cambiar en línea',
      default: 'Solo lectura',
    },
    provenance: {
      path: 'Ruta',
      apply: 'Se aplica',
      base: 'Valor sin el almacén',
      variable: 'Variable de entorno',
      none: 'Ninguna',
      cli: 'Comando CLI equivalente',
      applyValues: {
        live: 'live (se aplica de inmediato)',
        restart: 'restart (tras reiniciar esta instancia)',
        'restart-all': 'restart-all (tras reiniciar todas las instancias)',
      },
    },
  },
  draft: {
    count_one: '{{count}} cambio sin guardar',
    count_other: '{{count}} cambios sin guardar',
    count_many: '{{count}} cambios sin guardar',
    note: 'Los cambios se comprueban con una simulación antes de guardarse juntos.',
    stale:
      'Deshaz los cambios en ajustes que ya no se ofrecen como antes: {{paths}}',
    discard: 'Descartar',
    discardStale: 'Deshacer cambios no válidos',
    review: 'Comprobar y guardar ({{count}})',
    checking: 'Comprobando…',
  },
  save: {
    title: 'Revisar los cambios',
    description:
      'Basado en la revisión #{{revision}} del almacén; se guardarán {{count}} cambio(s).',
    effect: {
      now: 'Todo se aplica de inmediato; no es necesario reiniciar.',
      restart: 'Algunos cambios se aplican tras reiniciar las instancias.',
      restartAll:
        'Algunos cambios solo se aplican tras reiniciar todas las instancias.',
      shadowed:
        'Una variable de entorno anula algunos cambios, por lo que el valor en ejecución se mantiene.',
    },
    verdict: {
      now: 'De inmediato',
      restart: 'Tras reiniciar',
      restartAll: 'Tras reiniciar todas las instancias',
      shadowed: 'Anulado por el entorno',
    },
    set: 'Cambiar',
    unset: 'Restablecer',
    secretChanged: 'nuevo secreto',
    audit:
      'El registro de auditoría guarda las rutas, la revisión y quién las guardó, nunca los valores secretos.',
    stale:
      'Los cambios o la revisión del almacén cambiaron después de la comprobación. Vuelve a comprobar antes de guardar.',
    blocked:
      'Algunos cambios ya no se pueden guardar tal como están. Vuelva y deshaga primero los cambios no válidos.',
    recheck: 'Volver a comprobar',
    back: 'Volver a editar',
    confirm: 'Guardar',
    saving: 'Guardando…',
    savedNow: 'Revisión #{{revision}} guardada; los cambios están en vigor.',
    savedRestart:
      'Revisión #{{revision}} guardada; algunos cambios se aplicarán tras un reinicio.',
    savedShadowed:
      'Revisión #{{revision}} guardada; una variable de entorno mantiene el valor en ejecución.',
    unchanged: 'No ha cambiado nada.',
    conflict:
      'Otra persona guardó la configuración antes (ahora en la revisión #{{revision}}). Actualice para ver sus cambios; sus cambios sin guardar se conservan.',
    conflictRefresh: 'Actualizar',
    invalid: 'Los cambios fueron rechazados:',
    failed: 'No se pudieron guardar los cambios.',
  },
  restart: {
    title: 'Reiniciar instancias para aplicar los ajustes pendientes',
    description:
      'Solicita al despliegue que reinicie las instancias de la aplicación.',
    remote: 'Su valor tras el reinicio solo lo conocen las otras instancias.',
    allWarning:
      'Este reinicio aplica un ajuste que requiere reiniciar todas las instancias, así que se reiniciarán todas.',
    nothing: 'Ningún ajuste está pendiente de reinicio.',
    scope: 'Qué instancias',
    scopes: {
      auto: 'Automático (recomendado)',
      autoDescription:
        'Todas las instancias a la vez cuando un ajuste lo requiere; si no, una a una.',
      rolling: 'Una a una (escalonado)',
      rollingDescription:
        'Reinicia las instancias una tras otra para mantener la aplicación disponible.',
      all: 'Todas a la vez',
      allDescription:
        'Reinicia todas las instancias juntas, para ajustes que todas deben compartir.',
    },
    cancel: 'Cancelar',
    confirm: 'Reiniciar',
    restarting: 'Solicitando…',
    requested: 'Reinicio solicitado ({{scope}}).',
    unavailable: 'Este despliegue no puede reiniciar instancias desde aquí.',
    unavailableHint:
      'Reinicie manualmente cada instancia de la aplicación, por ejemplo mediante su gestor de procesos.',
    notNeeded: 'Ningún ajuste está pendiente de reinicio.',
    failed: 'No se pudo solicitar el reinicio.',
  },
  nodes: {
    online: 'Instancias en línea',
    applied: 'Con el almacén más reciente',
    pending: 'Pendiente de reinicio',
    notifier: 'Notificador',
    shared: 'compartido',
    local: 'solo este proceso',
    unknown: 'desconocido',
    restart: 'Reiniciar instancias pendientes',
    unavailableTitle:
      'No hay estado de sincronización de instancias en este modo',
    unavailable:
      'El estado de las instancias requiere un almacén de configuración que rastree las instancias, como APP_CONFIG_STORE=database. Cada ajuste se resuelve aquí a partir del config.yml y el entorno de esta instancia.',
    loadFailed: 'No se pudo cargar el estado de las instancias.',
    warnings: {
      localNotifier:
        'Las instancias no reciben aviso de los cambios de inmediato',
      diverged:
        'Las instancias se ejecutan con ajustes de despliegue distintos',
      deploymentDiverged:
        'Algunas instancias leen un config.yml o una capa de despliegue distintos. Revise los archivos con los que se despliega cada instancia.',
      envDiverged:
        'Algunas instancias se ejecutan con variables de entorno distintas. Revise el entorno de cada instancia.',
    },
    columns: {
      node: 'Instancia',
      state: 'Estado de sincronización',
      revision: 'Revisión del almacén',
      pending: 'Pendiente de reinicio',
      layers: 'Despliegue / entorno',
      times: 'Última sincronización / latido',
    },
    state: {
      synced: 'Sincronizada',
      lagging: 'Atrasada',
      pending: 'Pendiente de reinicio',
      error_one: 'Error de carga',
      error_other: 'Errores de carga ({{count}})',
      error_many: 'Errores de carga ({{count}})',
      offline: 'Sin conexión',
    },
    none: 'Ninguno',
  },
  categories: {
    app: 'Aplicación y apariencia',
    business: 'Negocio e integraciones',
    security: 'Cuentas y seguridad',
    runtime: 'API y clúster',
    extensions: 'Extensiones',
    bootstrap: 'Infraestructura de arranque',
  },
  sections: {
    client: {
      title: 'Interfaz y apariencia',
      description:
        'Marca, logotipos, esquema de color, tema y diseño de navegación',
    },
    app: {
      title: 'Aplicación',
      description: 'Origen público, ruta base e identidad de la aplicación',
    },
    i18n: {
      title: 'Idiomas',
      description:
        'Idioma predeterminado de la interfaz para nuevos visitantes',
    },
    spa: {
      title: 'Aplicación de página única',
      description: 'Desde dónde se sirve la aplicación del navegador',
    },
    mail: {
      title: 'Buzones',
      description:
        'Proveedores de correo para buzones personales y de equipo, y sincronización',
    },
    drive: {
      title: 'Almacenamiento de archivos',
      description:
        'Discos de almacenamiento y disco predeterminado para subidas',
    },
    mailers: {
      title: 'Remitentes del sistema',
      description:
        'Remitentes de restablecimiento de contraseña, invitaciones y otro correo del sistema',
    },
    notification: {
      title: 'Canales de notificación',
      description:
        'Canales de correo, SMS y webhook por los que se envían las notificaciones',
    },
    agents: {
      title: 'Agentes de IA',
      description: 'Ejecuciones, conversaciones y ejecutores de agentes',
    },
    push: {
      title: 'Notificaciones push',
      description: 'Contacto y claves de las notificaciones push del navegador',
    },
    auth: {
      title: 'Autenticación',
      description:
        'Métodos de inicio de sesión, registro y restablecimiento de contraseña',
    },
    session: {
      title: 'Sesiones',
      description: 'Almacenes, duración y cookies de sesión',
    },
    users: {
      title: 'Usuarios',
      description:
        'El primer administrador y los valores predeterminados de usuario',
    },
    authorization: {
      title: 'Autorización',
      description: 'Valores predeterminados de roles y control de acceso',
    },
    sso: {
      title: 'Inicio de sesión único',
      description: 'El proveedor de identidad de las aplicaciones conectadas',
    },
    platform: {
      title: 'Inicio de sesión de plataforma',
      description: 'Inicio de sesión a través de la aplicación principal',
    },
    api: {
      title: 'API y límites',
      description: 'Tamaño del cuerpo, tiempos de espera y límites de /api',
    },
    logging: {
      title: 'Registros',
      description: 'Nivel de registro, archivos y salida de consola',
    },
    audit: {
      title: 'Registro de auditoría',
      description: 'Qué eventos se registran',
    },
    jobs: {
      title: 'Trabajos en segundo plano',
      description: 'Backends de trabajos y el predeterminado',
    },
    caching: {
      title: 'Caché',
      description: 'Proveedores de caché y el predeterminado',
    },
    concurrency: {
      title: 'Bloqueos',
      description:
        'Backends de bloqueo; el predeterminado se puede cambiar en línea',
    },
    queue: {
      title: 'Colas',
      description: 'Backends de colas y el predeterminado',
    },
    messageBroker: {
      title: 'Intermediario de mensajes',
      description: 'Backends por los que las instancias intercambian mensajes',
    },
    scheduler: {
      title: 'Planificador',
      description: 'Tareas programadas y su backend de trabajos',
    },
    realtime: {
      title: 'Tiempo real',
      description: 'Conexiones en tiempo real con el navegador',
    },
    backup: {
      title: 'Copias de seguridad',
      description: 'Almacenamiento, conexiones y herramientas de copia',
    },
    database: {
      title: 'Base de datos',
      description: 'Conexiones de base de datos, cargadas al arrancar',
    },
    server: {
      title: 'Servidor',
      description: 'Host, puerto y salida de arranque',
    },
    secrets: {
      title: 'Claves de secretos',
      description: 'Claves maestras de los valores cifrados',
    },
    config: {
      title: 'Almacén de configuración',
      description:
        'Dónde se guardan los cambios en línea y cómo se sincronizan las instancias',
    },
    snowflake: {
      title: 'Generación de ID',
      description: 'Worker y época de Snowflake',
    },
  },
  entryGroups: {
    mailProviders: 'Proveedores de correo',
    notificationChannels: 'Canales',
    driveDisks: 'Discos',
    sessionStores: 'Almacenes de sesión',
    concurrencyBackends: 'Backends de bloqueo',
    jobsBackends: 'Backends de trabajos',
    queueBackends: 'Backends de colas',
    messageBrokerBackends: 'Backends del intermediario',
    cachingProviders: 'Proveedores de caché',
    databaseConnections: 'Conexiones',
  },
  variants: { email: 'Correo', sms: 'SMS', fs: 'Disco local' },
  sectionNav: {
    label: 'Secciones de configuración',
    all: 'Todas las secciones',
    sections: 'Secciones: {{count}}',
    select: 'Sección',
    unsaved: 'Cambios sin guardar',
    status: {
      editable: 'Tiene ajustes que puede cambiar',
      pending: 'Esperando reinicio',
      readOnly: 'Solo lectura',
    },
  },
  clientPanel: {
    shorthand:
      'config.yml define {{path}} como un único valor; puede verlo en la lista de abajo y cambiarlo en config.yml.',
    preview: {
      label: 'Vista previa en directo',
      unsaved: 'Incluye cambios sin guardar',
      settings: 'Configuración del sistema',
      inHeader: 'Configuración',
    },
    brand: {
      title: 'Marca',
      appTitle: 'Título de la aplicación',
      favicon: 'Icono de la pestaña',
      imagePlaceholder: '/logo.svg o https://…',
      watermark: 'Mostrar la marca de agua de la marca',
      watermarkDescription:
        'Un gráfico tenue de la marca detrás de la parte superior de cada página. Sin definir, se muestra salvo que la aplicación tenga su propio logotipo.',
      logos: {
        light: 'Logotipo (modo claro)',
        dark: 'Logotipo (modo oscuro)',
        mark: 'Símbolo del logotipo (modo claro)',
        markDark: 'Símbolo del logotipo (modo oscuro)',
      },
    },
    appearance: {
      title: 'Esquema de color y tema',
      scheme: 'Esquema de color',
      schemes: {
        system: {
          title: 'Seguir al sistema',
          description: 'Claro u oscuro según el dispositivo',
        },
        light: {
          title: 'Claro',
          description: 'Páginas luminosas y de alto contraste',
        },
        dark: {
          title: 'Oscuro',
          description: 'Páginas atenuadas con menos brillo',
        },
      },
      theme: 'Tema',
      themes: {
        default: {
          title: 'Predeterminado',
          description: 'Espaciado estándar',
        },
        compact: {
          title: 'Compacto',
          description: 'Espaciado más denso, más en pantalla',
        },
      },
    },
    layout: {
      title: 'Navegación y diseño',
      sidebar: 'Estilo de la barra lateral',
      sidebars: {
        sidebar: {
          title: 'Pegada al borde',
          description: 'La barra lateral clásica junto a la página',
        },
        floating: {
          title: 'Flotante',
          description: 'Una tarjeta flotante con esquinas redondeadas',
        },
        inset: {
          title: 'Insertada',
          description:
            'La página como tarjeta elevada junto a la barra lateral',
        },
      },
      entry: 'Acceso a la configuración del sistema',
      entries: {
        sidebar: {
          title: 'Barra lateral, abajo a la izquierda',
          description: 'Debajo de la navegación de la barra lateral',
        },
        header: {
          title: 'Cabecera, junto al avatar',
          description:
            'Un botón de configuración en la cabecera, junto al avatar',
        },
        none: {
          title: 'Oculto',
          description: 'Solo se abre desde su dirección',
        },
      },
      footer: 'Pie de la barra lateral',
      footerDescription:
        'Un título, un subtítulo y un enlace al pie de la barra lateral; deja el título vacío para el pie predeterminado.',
      footerTitle: 'Título',
      footerSubtitle: 'Subtítulo',
      footerHref: 'Enlace',
    },
    more: 'Más ajustes',
  },
  panel: {
    open: 'Abrir {{section}}',
    editable: 'Editable en línea',
    readOnly: 'Solo lectura',
    empty: 'Esta sección no tiene ajustes.',
  },
  entries: {
    count: 'Entradas: {{count}}',
    add: 'Añadir',
    readOnly: 'Solo lectura',
    readOnlyFile: 'Solo lectura · config.yml',
    empty: 'Sin entradas.',
    emptyWritable: 'Aún no hay entradas. Añada una para usarla.',
    noReferences:
      'Aún no hay {{group}}. Añada una en su sección primero y luego selecciónela aquí.',
    currentDefault: 'Predeterminado actual',
    protected: 'Integrado, protegido',
    removing: 'Se elimina tras reiniciar',
    removingNote:
      'Esta entrada se eliminó del almacén y desaparece cuando se reinician las instancias.',
    view: 'Ver',
    edit: 'Editar',
    remove: 'Eliminar',
    restore: 'Restablecer',
    unknownVariant: 'Tipo desconocido',
    missing: 'Esta entrada ya no aparece en la lista.',
    locks: {
      unknownVariant: {
        title: 'Este tipo no se puede editar aquí',
        description:
          'El tipo de esta entrada lo aporta un plugin o config.yml, así que aquí solo se puede ver.',
      },
      protected: {
        title: 'Integrado y protegido',
        description:
          'La aplicación depende de esta entrada, así que no se puede cambiar ni eliminar en línea.',
      },
      notWritable: {
        title: 'Gestionado en config.yml',
        description:
          'Estas entradas pertenecen al despliegue. Cámbielas en config.yml o en variables de entorno y reinicie.',
      },
      bootstrap: {
        title: 'Se carga al arrancar',
        description:
          'La aplicación las lee antes del almacén de configuración. Cámbielas en config.yml o en variables de entorno y reinicie.',
      },
      locked: {
        title: 'Bloqueado por el despliegue',
        description:
          'El despliegue bloquea este grupo, así que no se puede cambiar en línea.',
      },
      noPermission: {
        title: 'Solo lectura',
        description:
          'Cambiar entradas requiere el permiso «Configuración de la aplicación · Cambiar».',
      },
      storeDisabled: {
        title: 'El almacén de configuración está desactivado',
        description:
          'Active el almacén con config.store.type: database para cambiar entradas en línea.',
      },
    },
    conflict:
      'Otra persona guardó la configuración antes. Cierre este diálogo, actualice e inténtelo de nuevo.',
    removeTitle: 'Eliminar {{name}}',
    restoreTitle: 'Restablecer {{name}}',
    removeNote:
      'La entrada se elimina del almacén y desaparece cuando se reinician las instancias.',
    restoreNote:
      'Se quitan los cambios en línea; tras reiniciar, la entrada vuelve a usar su valor de {{source}}.',
    addTitle: 'Añadir a {{group}}',
    editTitle: 'Editar {{name}}',
    writesTo: 'Se guarda como una entrada en {{path}} tras una prueba en seco.',
    sealed: {
      title: 'No hay claves de secretos',
      description:
        'Este tipo guarda secretos, que necesitan secrets.keys en config.yml (o SECRETS_KEYS). Los tipos y ajustes sin un secreto nuevo se pueden guardar.',
    },
    variant: 'Tipo',
    replaceNote: 'Cambiar el tipo sustituye la entrada completa.',
    advanced: 'Opciones avanzadas ({{count}})',
    dryRunNote:
      'Se comprueba con una prueba en seco y se guarda en la revisión #{{revision}} del almacén.',
    save: 'Comprobar y guardar',
    name: 'Nombre',
    nameHint:
      'Letras, dígitos, - y _, empezando por una letra. El nombre no se puede cambiar después.',
    nameErrors: {
      required: 'Introduzca un nombre.',
      pattern: 'Use letras, dígitos, - y _, empezando por una letra.',
      reserved: 'Este nombre está reservado.',
      exists: 'Ya existe una entrada con este nombre.',
    },
    errors: {
      required: 'Obligatorio.',
      number: 'Introduzca un número.',
      json: 'Introduzca JSON válido.',
      sealed: 'No se puede guardar hasta configurar las claves de secretos.',
    },
    secretKeep: 'Guardado cifrado · déjelo en blanco para conservarlo',
    shadowed:
      'Se usa el valor de {{variable}}. Al guardar se conserva el valor que se muestra aquí.',
    mapPlaceholder: 'Objeto JSON, como {"name": {...}}',
  },
  catalog: {
    mailersDefault: {
      title: 'Remitente predeterminado',
      description:
        'El remitente que usa el correo del sistema cuando no se indica otro.',
    },
    driveDefault: {
      title: 'Disco predeterminado',
      description: 'El disco donde se guardan las nuevas subidas.',
    },
    publicOrigin: {
      title: 'Origen público',
      description:
        'La dirección desde la que los usuarios acceden a la aplicación; se usa para callbacks de OAuth, invitaciones y enlaces compartidos.',
    },
    defaultLocale: {
      title: 'Idioma predeterminado',
      description:
        'El idioma que se usa cuando el navegador no tiene una preferencia guardada.',
    },
    appTitle: {
      title: 'Nombre de la aplicación',
      description:
        'Se muestra en la pestaña del navegador y en la página de inicio de sesión.',
    },
    defaultColorScheme: {
      title: 'Esquema de color predeterminado',
      description: 'Esquema de color usado antes de que el usuario elija uno.',
    },
    defaultTheme: {
      title: 'Tema predeterminado',
      description:
        'Tema preestablecido usado antes de que el usuario elija uno.',
    },
    appLogoLight: {
      title: 'Logotipo (modo claro)',
      description:
        'Logotipo completo de la barra lateral en modo claro: ruta desde la raíz (/assets/...), URL HTTP(S) o imagen en línea.',
    },
    appLogoDark: {
      title: 'Logotipo (modo oscuro)',
      description:
        'Logotipo completo en modo oscuro; si no se define, usa el logotipo claro.',
    },
    appLogoMark: {
      title: 'Isotipo (modo claro)',
      description:
        'Marca cuadrada para la barra lateral contraída, el inicio de sesión y los enlaces compartidos.',
    },
    appLogoMarkDark: {
      title: 'Isotipo (modo oscuro)',
      description:
        'Marca cuadrada para modo oscuro; recurre al isotipo claro, logotipo oscuro o logotipo claro.',
    },
    appFavicon: {
      title: 'Icono de la pestaña del navegador',
      description:
        'Ruta desde la raíz (/assets/...), URL HTTP(S) o imagen en línea para el favicon.',
    },
    appWatermark: {
      title: 'Marca de agua de fondo',
      description:
        'Muestra la geometría de NocoBase detrás del contenido; se desactiva por defecto al configurar un logotipo propio.',
    },
    systemSettingsEntry: {
      title: 'Acceso a la configuración del sistema',
      description:
        'Desde dónde se abre la configuración del sistema: la barra lateral, el encabezado o ninguno.',
    },
    personalSettingsOpenMode: {
      title: 'Modo de apertura de la configuración personal',
      description:
        'Abrir la configuración personal desde el menú de la cuenta como página o como diálogo.',
    },
    sidebarFooterTitle: {
      title: 'Título del pie de la barra lateral',
      description:
        'Título personalizado que se muestra al pie de la barra lateral en lugar del lema de NocoBase.',
    },
    sidebarFooterSubtitle: {
      title: 'Subtítulo del pie de la barra lateral',
      description:
        'Línea secundaria debajo del título personalizado del pie; requiere un título.',
    },
    sidebarFooterHref: {
      title: 'Enlace del pie de la barra lateral',
      description:
        'URL HTTP(S) que se abre desde el título personalizado del pie; requiere un título.',
    },
    settingsMenuStyle: {
      title: 'Estilo del menú de configuración',
      description: 'Cómo agrupan sus categorías los menús de configuración.',
    },
    sidebarVariant: {
      title: 'Estilo de la barra lateral',
      description: 'Pegada al borde, como tarjeta flotante o insertada.',
    },
    apiBodyLimit: {
      title: 'Límite del cuerpo de la API',
      description:
        'El cuerpo de solicitud más grande que acepta una ruta /api.',
    },
    apiTimeout: {
      title: 'Tiempo de espera de la API',
      description:
        'Cuánto puede tardar una solicitud sin streaming antes de responder 503.',
    },
    apiRateLimitMax: {
      title: 'Límite de frecuencia por cliente',
      description:
        'Solicitudes permitidas desde una dirección de cliente en cada ventana.',
    },
    loggingLevel: {
      title: 'Nivel de registro',
      description:
        'El nivel más bajo que se escribe en los registros; los cambios se aplican sin reiniciar.',
    },
    loggingPretty: {
      title: 'Registros de consola legibles',
      description: 'Salida de terminal legible en lugar de JSON.',
    },
    auditEnabled: {
      title: 'Registro de auditoría',
      description: 'Si se registran los eventos de auditoría.',
    },
    emailAndPassword: {
      title: 'Inicio de sesión con correo y contraseña',
      description:
        'Permite a los miembros iniciar sesión con un nombre de usuario o correo y una contraseña.',
    },
    passwordReset: {
      title: 'Restablecimiento de contraseña de autoservicio',
      description: 'Requiere el origen público y un remitente de correo.',
    },
    concurrencyDefault: {
      title: 'Backend de concurrencia',
      description:
        'El backend de bloqueos que usa la aplicación de forma predeterminada.',
    },
    jobsDefault: {
      title: 'Backend de tareas',
      description:
        'Dónde se ejecutan las tareas programadas y en segundo plano; varias instancias requieren redis.',
    },
    queueDefault: {
      title: 'Backend de colas',
      description:
        'La cola que usa el trabajo en segundo plano de forma predeterminada.',
    },
    configPollInterval: {
      title: 'Intervalo de sondeo de la configuración (ms)',
      description:
        'Con qué frecuencia cada instancia consulta el almacén cuando no le llega una notificación.',
    },
    serverPort: {
      title: 'Puerto del servidor',
      description: 'El puerto en el que escucha el servidor HTTP.',
    },
    databaseDialect: {
      title: 'Dialecto de la base de datos principal',
      description: 'El tipo de base de datos de la conexión principal.',
    },
  },
};

export default esES;
