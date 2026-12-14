import type { ConfigClientResource } from './en-US.js';

const esES: ConfigClientResource = {
  access: {
    section: 'Sistema',
    settings: { application: 'Configuración de la aplicación' },
    actions: { read: 'Ver', update: 'Modificar' },
  },
  common: { close: 'Cerrar', loading: 'Cargando' },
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
  groups: {
    all: 'Todos los ajustes',
    general: 'Básicos y apariencia',
    apiLogging: 'API y registros',
    authMessages: 'Cuentas y mensajes',
    cluster: 'Clúster y concurrencia',
    other: 'Otros',
    bootstrap: 'Infraestructura de arranque',
    descriptions: {
      general: 'Dirección pública, idioma predeterminado, marca y navegación',
      apiLogging:
        'Límites de solicitudes, tiempos de espera y niveles de registro',
      authMessages:
        'Métodos de inicio de sesión, sesiones, remitentes y canales de notificación',
      cluster:
        'Backends de tareas, bloqueos y sincronización de configuración entre instancias',
      other: 'Ajustes de otros plugins, mostrados por su ruta',
      bootstrap:
        'Se cargan al iniciar; cámbielos en config.yml o en variables de entorno',
      bootstrapCollapsed:
        'Base de datos, claves, puertos y otros ajustes que se cargan al iniciar; haga clic para mostrar',
    },
    count_one: '{{count}} elemento',
    count_other: '{{count}} elementos',
    count_many: '{{count}} elementos',
    bootstrapReadOnly: 'Solo lectura',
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
  catalog: {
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
