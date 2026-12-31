import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  templates: {
    add: 'Añadir plantilla de notificación',
    addTitle: 'Añadir una plantilla de notificación',
    addHint:
      'Las plantillas de notificación se añaden en el código, desde el plugin al que pertenece el evento de negocio. Da este prompt a un agente de desarrollo para añadir una.',
    agentPrompt:
      'Añade una plantilla de notificación a esta aplicación NocoBase. Lee primero la Skill {{skill}}, sobre todo {{reference}}.\n\nEn el service provider de servidor del plugin al que pertenece el evento de negocio, resuelve {{service}} desde {{module}} en {{boot}} y llama a {{register}} con: un id estable como {{id}}; contributor (el nombre del paquete) y contributorLabel; category, name, trigger, recipients y businessRule; languagePolicy; variables con sus descripciones; políticas de canal como {{policies}}; {{defaults}} con el título y el cuerpo en cada idioma; y un sample sintético. Guarda el callback de liberación que devuelve {{register}} y llámalo en {{shutdown}}.\n\nEscribe todo texto para administradores como {{text}} con el texto en inglés como defaultValue, y añade las claves a los archivos de idioma de cliente del plugin para cada idioma que incluye.\n\nEnvíala desde el código de negocio mediante {{service}}: {{send}}, derivando idempotencyKey del evento de negocio para que un evento repetido se envíe una sola vez. Para un enlace o código de un solo uso, declara {{directOnly}} y envíalo con {{sendDirect}}, para que nunca entre en el registro de envíos.\n\nAñade una prueba junto a las pruebas de servidor existentes del plugin que registre la plantilla y notifique con ella, ejecuta lint, typecheck y test del plugin, y luego indica los archivos que cambiaste y dónde aparece la plantilla: Configuración del sistema › Notificaciones › Plantillas de notificación.',
    messageTitle: 'Título',
    messageBody: 'Cuerpo',
    save: 'Guardar',
    invalidTemplate: 'Plantilla no válida o variable desconocida.',
    directOnly: 'Solo envío directo',
    directOnlyHint:
      'Solo se envía de forma síncrona y directa, y nunca aparece en el registro de envíos.',
    conflictTitle: 'Otra persona cambió este texto',
    conflictHint:
      'No se guardó nada. Copie los cambios que quiera conservar y luego cargue el texto más reciente.',
    loadLatest: 'Descartar mis cambios y cargar el más reciente',
    title: 'Plantillas de notificación',
    filters: 'Filtrar plantillas',
    search: 'Buscar plantillas de notificación',
    category: 'Categoría',
    channel: 'Canal',
    all: 'Todas',
    details: 'Detalles de la plantilla',
    close: 'Cerrar',
    providedBy: 'Proporcionada por {{name}}',
    trigger: 'Cuándo se envía',
    recipients: 'Quién la recibe',
    businessRule: 'Condiciones de envío',
    languagePolicy: 'Idioma',
    combined:
      'Un mismo mensaje incluye todos los idiomas ({{languages}}). Todos los destinatarios reciben el mismo contenido.',
    singleLocale: 'Se envía solo en {{language}}.',
    status: 'Canales de envío',
    configured: 'Configurado',
    unconfigured: 'Sin configurar',
    enabled: 'Activado',
    disabled: 'Desactivado',
    variables: 'Variables',
    variablesHelp:
      'Marcadores que se sustituyen por valores reales al enviar la notificación.',
    language: 'Idioma',
    synthetic: 'Usa datos de ejemplo ficticios y nunca envía.',
    preview: 'Vista previa',
    technical: 'Detalles técnicos',
    templateId: 'ID de plantilla de notificación',
    package: 'Paquete',
    channelTypes: {
      inApp: 'Mensaje en la aplicación',
      email: 'Correo electrónico',
    },
    loading: 'Cargando…',
    failed: 'No se pudieron cargar las plantillas.',
    forbidden: 'No tienes permiso para ver las plantillas de notificación.',
    notFound: 'Esta plantilla ya no existe.',
    retry: 'Reintentar',
    empty: 'Todavía no hay plantillas de notificación',
    noResults: 'Ninguna plantilla coincide con estos filtros',
    allCategories: 'Todas las categorías',
    allChannels: 'Todos los canales',
    builtIn: 'Usando el texto integrado',
    customized: 'Usando texto personalizado',
    discard: 'Descartar cambios',
    discardOnClose: 'Si cierras, se perderán los cambios en el texto.',
    discardOnChannel: 'Si cambias de canal, perderás los cambios sin guardar.',
    discardOnLanguage:
      'Al cambiar de idioma se perderán los cambios no guardados.',
    discardTitle: '¿Descartar los cambios no guardados?',
    editForbidden: 'Necesitas el permiso de gestión para cambiar este texto.',
    insertVariable: 'Insertar variable',
    keepEditing: 'Seguir editando',
    kind: 'Plantilla de notificación',
    noChannel:
      'Sin canal configurado. Añada o active uno en la pestaña Canales.',
    notEditable:
      'El texto de esta plantilla procede del código de su plugin y no se puede cambiar aquí.',
    restore: 'Restaurar texto integrado',
    restoreDescription:
      'Se eliminan el título y el cuerpo personalizados en {{language}} y se vuelve al texto integrado.',
    restoreTitle: '¿Restaurar el texto integrado?',
    restored: 'Texto integrado restaurado',
    saveFailed: 'No se pudo guardar el texto.',
    saved: 'Texto guardado',
    text: 'Texto',
    unknownVariables:
      'Variables desconocidas {{variables}}. Corrígelas antes de guardar.',
    unsaved: 'Cambios sin guardar',
    emptyHint:
      'Las plantillas aparecen aquí cuando un plugin las registra en el código.',
    statusFilter: 'Estado de plantilla',
    allTemplates: 'Todas las plantillas',
    customizedOnly: 'Solo personalizadas',
    channelOverridesOnly: 'Con plantillas por canal',
    templateMode: 'Plantilla',
    sharedDefaultAll: 'Compartida en todos los canales',
    sharedDefaultLabel: 'Plantilla común',
    modifiedBadge: 'Modificada',
    sharedDefaultTab: 'Común (predeterminada)',
    addChannelOverride: 'Añadir plantilla de canal',
    removeChannelOverride: 'Quitar plantilla de canal',
    removeChannelTitle: '¿Quitar la plantilla de canal?',
    removeChannelDescription:
      'Se quitará la plantilla personalizada de {{channel}} en {{language}} y volverá a seguir la plantilla común.',
    channelOverrideRemoved: 'Plantilla de canal eliminada.',
    channelOverrideHint:
      'Sobrescribe solo {{channel}}. Al quitarla, vuelve a usar la plantilla común.',
    policySummary:
      'Política predeterminada y canales (los cambios se aplican a quienes heredan la plantilla global)',
    showDetails: 'Expandir',
    hideDetails: 'Contraer',
    emailAutoLinkHint:
      'Los correos añaden el enlace automáticamente cuando el cuerpo no incluye la variable de enlace.',
  },
  logs: {
    deliveryOperations: 'Operaciones de envío',
    recipeDescription:
      'Sigue cada entrega a un canal y cada intento del proveedor.',
    redacted:
      'El cuerpo de los mensajes, los destinatarios y los tokens internos de bloqueo están ocultos.',
    providerAttempts: 'Intentos del proveedor',
    eyebrow: 'Notificaciones',
    title: 'Registros de notificaciones',
    description:
      'Sigue el envío de las notificaciones y cada intento del proveedor. El cuerpo de los mensajes, los destinatarios y los tokens internos de bloqueo están ocultos.',
    refreshing: 'Actualizando…',
    refresh: 'Actualizar',
    deliveriesShown: 'Envíos mostrados',
    needAttention: 'Requieren atención',
    unavailable: 'Registros no disponibles',
    recent: 'Notificaciones recientes',
    loading: 'Cargando el historial de envíos…',
    emptyTitle: 'Aún no hay envíos',
    emptyDescription:
      'Los envíos aparecerán aquí cuando se envíen notificaciones.',
    expand: 'Desplegar notificación',
    collapse: 'Contraer notificación',
    noDeliveries: 'No hay envíos registrados',
    noAttempts: 'No hay intentos registrados',
    columns: {
      source: 'Origen',
      notificationId: 'ID de notificación',
      status: 'Estado',
      deliveries: 'Envíos',
      created: 'Creación',
      channel: 'Canal',
      provider: 'Proveedor',
      attempts: 'Intentos',
      updated: 'Actualización',
    },
  },
  status: {
    pending: 'pendiente',
    processing: 'procesando',
    completed: 'completado',
    partial: 'parcial',
    failed: 'fallido',
    unknown: 'desconocido',
    preparing: 'preparando',
    submitting: 'enviando',
    retrying: 'reintentando',
    accepted: 'aceptado',
  },
  errors: {
    requestFailed: 'No se pudo completar la solicitud de notificación.',
    inAppRecipientNotFound:
      'El destinatario del mensaje en la aplicación no existe.',
  },
  common: {
    close: 'Cerrar',
    done: 'Listo',
    cancel: 'Cancelar',
  },
  nav: {
    notifications: 'Notificaciones',
    notificationsDescription:
      'Canales, plantillas de notificación, configuración de ejecución y registro de envíos.',
    preferencesDescription: 'Elige cómo recibes cada tipo de notificación.',
  },
  authorization: {
    section: 'Mensajes',
    title: 'Notificaciones',
    read: 'Ver',
    manage: 'Gestionar',
    configure: 'Configurar',
  },
  settings: {
    title: 'Notificaciones',
    tabs: {
      channels: 'Canales',
      kinds: 'Plantillas de notificación',
      deliveries: 'Registro de envíos',
      runtime: 'Configuración de ejecución',
    },
    loading: 'Cargando…',
    retryLoad: 'Reintentar',
    errors: {
      unauthorized:
        'Tu sesión ha caducado. Vuelve a iniciar sesión para continuar.',
      network:
        'No se puede conectar con el servidor. Comprueba tu conexión y vuelve a intentarlo.',
      forbidden:
        'No tienes permiso para ver la configuración de notificaciones.',
      notFound: 'Este elemento ya no existe.',
      failed: 'No se pudo cargar. Comprueba tu conexión y vuelve a intentarlo.',
    },
    refresh: 'Actualizar',
    form: {
      discardTitle: '¿Descartar los cambios sin guardar?',
      discardDescription:
        'Tus cambios no se han guardado. Si continúas, se perderán.',
      keepEditing: 'Seguir editando',
      discard: 'Descartar cambios',
      save: 'Guardar',
      unsaved: 'Cambios sin guardar',
      choose: 'Elegir…',
      useDefault: 'Predeterminado',
      keepSecret: 'Sin cambios',
      notSet: 'Sin definir',
      generate: 'Generar',
      advanced: 'Avanzado',
      setByEnvironment: 'Definido por la variable de entorno {{name}}',
      source: {
        config: 'Definido en config.yml',
        store: 'Guardado en esta página',
        default: 'Valor predeterminado',
        code: 'Definido por el código de la aplicación',
      },
      channelSource: {
        environment:
          'Su servicio de envío se define mediante variables de entorno.',
        config: 'Este canal está definido en config.yml.',
        store: 'Este canal se añadió en esta página.',
        code: 'Este canal está definido por el código de la aplicación.',
      },
      errors: {
        required: 'Obligatorio.',
        range: 'Introduce un valor de {{min}} a {{max}}.',
        whole: 'Introduce un número entero.',
        rateLimit:
          'Introduce al menos 1 solicitud y un intervalo de 1 a 86400 segundos, en números enteros.',
        name: 'Empieza con una letra y usa solo letras, dígitos, - o _; ningún otro canal puede tener ese nombre.',
        invalid: 'Revisa este valor.',
        userNeedsPassword:
          'Si introduces un usuario, introduce también la contraseña.',
        passwordNeedsUser:
          'Si introduces una contraseña, introduce también el usuario.',
      },
    },
    change: {
      restart: 'Se aplicará cuando se reinicie la aplicación.',
      shadowed:
        'Aún no se usa: la variable de entorno {{name}} sigue definiéndolo.',
      overridden: 'Aún no se usa: el despliegue sigue definiéndolo.',
    },
    runtime: {
      requests: 'solicitudes',
      requestsPer_one: 'vez cada',
      requestsPer_many: 'veces cada',
      requestsPer_other: 'veces cada',
      window: 'intervalo',
      seconds_one: 'segundo',
      seconds_many: 'segundos',
      seconds_other: 'segundos',
      saved: 'Configuración de ejecución guardada',
      saveFailed: 'No se pudo guardar la configuración.',
      readonly: {
        unavailable:
          'La configuración de esta aplicación no se puede cambiar aquí.',
        storeDisabled:
          'En esta aplicación no se puede guardar la configuración desde aquí. Cámbiala en config.yml y reinicia.',
        permission: 'Puedes ver esta configuración, pero no cambiarla.',
      },
      generated:
        'Se ha rellenado una clave nueva. Tras guardar, cada navegador debe volver a activar el push.',
      locked: 'Bloqueado por el despliegue.',
      attempts_one: 'intento',
      attempts_many: 'intentos',
      attempts_other: 'intentos',
    },
  },
  channels: {
    guideTitle: 'Cómo añadir o cambiar un canal',
    promptTitle: 'Prompt para un agente de desarrollo',
    copied: 'Prompt copiado',
    manualCopy: 'No se pudo copiar. Selecciona el texto y cópialo manualmente.',
    agentPrompt:
      'Configura el canal de notificación «{{type}}» en esta aplicación NocoBase. Primero confirma que el plugin que lo proporciona está registrado y luego define {{fields}} mediante la configuración de la aplicación. Asigna los secretos explícitamente desde el entorno de despliegue y mantén las credenciales fuera del repositorio. Después enumera los archivos modificados y las variables de entorno que necesita el despliegue, y explica cómo reiniciar, cómo probar y a quién llega el mensaje de prueba.',
    retryPrompt:
      'Revisa notification.retry en config.yml. Asigna a maxAttempts (incluido el intento inicial) y a intervalMs los valores solicitados. Explica cuántos reintentos resultan y cómo aplicar la configuración.',
    failureSummary_one: '{{count}} envío falló en las últimas 24 horas.',
    failureSummary_many: '{{count}} envíos fallaron en las últimas 24 horas.',
    failureSummary_other: '{{count}} envíos fallaron en las últimas 24 horas.',
    guideTypes: {
      email: 'Correo electrónico',
      'feishu-webhook': 'Bot de grupo de Feishu',
      'dingtalk-webhook': 'Bot de grupo de DingTalk',
      'wecom-webhook': 'Bot de grupo de WeCom',
      'web-push': 'Push del navegador',
      sms: 'SMS',
      retry: 'Reintentos',
    },
    title: 'Canales',
    failing:
      'Envíos fallidos por {{channel}} en las últimas 24 horas: {{count}}.',
    showFailures: 'Ver envíos fallidos',
    empty:
      'No hay canales configurados. Añade uno en notification.channels de config.yml.',
    columns: {
      name: 'Nombre',
      type: 'Tipo',
      contributor: 'Proporcionado por',
      last24h: 'Envíos, últimas 24 horas',
      status: 'Estado',
      actions: 'Acciones',
    },
    failedCount: 'Fallidos: {{count}}',
    acceptedCount: 'Aceptados: {{count}}',
    test: 'Probar',
    howTo: 'Guía de configuración de canales',
    howToHint:
      'Añade un canal en notification.channels de config.yml y reinicia la aplicación. Solo se muestran los tipos de canal de los plugins instalados; guarda los secretos en variables de entorno.',
    testTitle: 'Probar {{channel}}',
    testToYou:
      'Envía una notificación de prueba solo a ti, a tu cuenta o a tus dispositivos. Aparece en el registro de envíos.',
    testToGroup:
      'Envía un mensaje de prueba al grupo o a la dirección configurados en este canal. Aparece en el registro de envíos.',
    testSend: 'Enviar prueba',
    testSent:
      'Prueba aceptada, registro {{id}}. Los recuentos de las últimas 24 horas están actualizados.',
    testFailed: 'No se pudo enviar la prueba.',
    attention: 'Requiere atención',
    builtinBadge: 'Integrado',
    config: {
      enabled: 'Activado',
      howToChange: 'Cómo cambiarlo',
      name: 'Nombre del canal',
      set: 'Definido',
      type: 'Tipo',
      unset: 'Sin definir',
    },
    copy: 'Copiar',
    emptyHint:
      'Los canales de correo, bots de grupo, SMS y push del navegador aparecen aquí cuando se añaden.',
    emptyTitle: 'Aún no hay canales',
    pendingCount: 'En espera o reintentando: {{count}}',
    showDelivery: 'Ver detalles del envío',
    testPending:
      'La prueba aún se está enviando. El resultado aparecerá en los detalles del envío.',
    testRetrying:
      'El primer intento falló. Se volverá a enviar automáticamente.',
    showDeliveries: 'Ver registro de envíos',
    testDisabled: 'El canal está desactivado.',
    testSending: 'Enviando…',
    testToEmail:
      'Envía un correo de prueba solo a la dirección de tu cuenta. Aparece en el registro de envíos.',
    testToInbox:
      'Envía un mensaje de prueba a tu propia bandeja de entrada en la aplicación. Aparece en el registro de envíos.',
    testToPhone:
      'Envía un SMS de prueba solo a tu número verificado. Aparece en el registro de envíos.',
    testUnsupported: 'Este tipo de canal no puede enviar una prueba.',
    yamlCopied: 'Ejemplo de configuración copiado',
    yamlTitle: 'Ejemplo de config.yml',
    add: 'Añadir canal',
    filters: 'Filtrar canales',
    search: 'Buscar canales',
    allTypes: 'Todos los tipos',
    allStatuses: 'Todos los estados',
    health: {
      normal: 'Normal',
      attention: 'Requiere atención',
      disabled: 'Desactivado',
    },
    total: '{{count}} en total',
    noMatches: 'Ningún canal coincide con estos filtros',
    actionsFor: 'Acciones de {{name}}',
    edit: 'Editar',
    view: 'Ver',
    delete: 'Eliminar',
    deleted: '{{name}} eliminado',
    deleteFailed: 'No se pudo eliminar el canal.',
    deleteTitle: '¿Eliminar {{name}}?',
    restore: 'Restaurar los valores de config.yml',
    restoreTitle: '¿Restaurar {{name}} a los valores de config.yml?',
    restoreDescription:
      'Lo guardado en esta página se elimina y los valores de config.yml se aplican de inmediato.',
    restored: '{{name}} restaurado a los valores de config.yml',
    restoreFailed: 'No se pudieron restaurar los valores.',
    deleteBlocked:
      '«{{entry}}» sigue en uso por: {{users}}. Cambia su configuración a otro servicio de envío antes de eliminar este canal.',
    deleteDescription:
      'Las notificaciones dejan de enviarse por este canal de inmediato. Su registro de envíos se conserva.',
    form: {
      usedBy: 'También lo usa: {{users}}',
      addTitle: 'Añadir canal',
      editTitle: 'Editar canal',
      viewTitle: 'Detalles del canal',
      saved: '{{name}} guardado',
      saveFailed: 'No se pudo guardar el canal.',
      readonly: {
        builtin: 'La bandeja de entrada integrada no necesita configuración.',
        config:
          'Este canal está definido en config.yml, así que se cambia allí.',
        code: 'Este canal lo define el código de la aplicación.',
        permission: 'Puedes ver este canal, pero no cambiarlo.',
        storeDisabled:
          'En esta aplicación no se puede guardar la configuración desde aquí. Cambia este canal en config.yml y reinicia.',
        locked:
          'El despliegue bloquea este canal, así que no se puede cambiar aquí.',
      },
    },
  },
  kinds: {
    policies: {
      sender: 'A elección del remitente',
      required: 'Siempre',
      on: 'Activado de forma predeterminada',
      off: 'Desactivado de forma predeterminada',
    },
    adjustable: 'Cada persona puede cambiar: {{channels}}',
    notAdjustable: 'Las personas no pueden cambiarlo',
    sentDirectly: 'Se envía directamente a los canales configurados',
    sentLast7Days: 'Envíos en 7 días: {{count}}',
    policyTitle: 'Política de canales',
    personCanChange: 'cada persona puede cambiarlo',
    adjustableShort: 'Ajustable por cada persona',
    notAdjustableShort: 'No ajustable',
    senderSelects:
      'El remitente elige los canales y envía directamente a los configurados',
  },
  channelTypes: {
    'in-app': 'Mensajes en la aplicación',
    email: 'Correo electrónico',
    'web-push': 'Push del navegador',
    sms: 'SMS',
    im: 'Chat de grupo',
  },
  deliveries: {
    filters: 'Filtrar envíos',
    outcome: 'Resultado',
    all: 'Todos',
    outcomes: {
      failed: 'Fallido',
      retrying: 'Reintentando',
      unknown: 'Resultado desconocido',
      pending: 'Pendiente',
      accepted: 'Aceptado',
      skipped: 'Omitido',
    },
    skipped: {
      search: 'ID de notificación, nombre o ID de origen (exacto)',
      reasonsColumn: 'Motivos de omisión',
      back: 'Volver a los detalles del envío',
      deliveriesColumn: 'Envíos',
      view: 'Ver destinatarios omitidos',
      title: 'Destinatarios omitidos',
      hint: 'Personas a las que no se envió esta notificación y el motivo.',
      empty: 'No se omitió a nadie en esta notificación.',
      limited: 'Se muestran los primeros {{shown}} de {{total}}.',
      emptyTitle: 'No hay notificaciones omitidas',
      noResults: 'Ninguna notificación omitida coincide con estos filtros',
      nobody:
        'Nadie recibió esta notificación: se omitió a todos los destinatarios.',
      reasons: {
        preference: 'Desactivado por el destinatario',
        no_channel: 'Ningún canal disponible',
        no_recipient: 'Sin dirección en el canal',
      },
      reasonHints: {
        preference:
          'La persona desactivó este canal en sus ajustes de notificaciones.',
        no_channel:
          'No hay ningún canal de este tipo configurado y activado. Añada o active uno en la pestaña Canales.',
        no_recipient:
          'La cuenta de la persona no tiene ninguna dirección ni dispositivo para este canal.',
      },
    },
    channel: 'Canal',
    kind: 'Plantilla de notificación',
    time: 'Fecha',
    ranges: {
      '24h': 'Últimas 24 horas',
      '7d': 'Últimos 7 días',
      '30d': 'Últimos 30 días',
      all: 'Cualquier fecha',
    },
    search: 'Destinatario, ID de notificación, nombre o ID de origen (exacto)',
    columns: {
      time: 'Fecha',
      notification: 'Notificación',
      channel: 'Canal',
      recipient: 'Destinatario',
      result: 'Resultado',
      attempts: 'Intentos',
    },
    directSend: 'Envío directo',
    empty: 'Ningún envío coincide con estos filtros',
    details: 'Detalles del envío',
    source: 'Origen',
    idempotencyKey: 'Clave de idempotencia',
    nextRun: 'Próximo intento',
    lastError: 'Último error',
    howToFix: 'Cómo solucionarlo',
    unknownHint:
      'El proveedor no confirmó el resultado. Es posible que se haya entregado; si reintentas, podría enviarse dos veces.',
    attempts: 'Intentos',
    attempt: 'Intento {{sequence}}',
    noAttempts: 'Aún no hay intentos',
    audits: 'Registro de reintentos',
    retry: 'Reintentar',
    retryHint: 'Solo se pueden reintentar los envíos fallidos.',
    retryTitle: 'Reintentar envío',
    retryDescription:
      'Vuelve a hacer este envío por {{channel}}. El motivo queda guardado en el registro de reintentos.',
    reason: 'Motivo',
    retryFailed: 'No se pudo reintentar el envío.',
    allChannels: 'Todos los canales',
    allKinds: 'Todas las plantillas de notificación',
    clearFilters: 'Borrar filtros',
    clearSearch: 'Borrar búsqueda',
    copied: 'Copiado',
    copy: 'Copiar {{value}}',
    deliveryId: 'ID de envío',
    notificationId: 'ID de notificación',
    emptyHint: 'Los envíos aparecen aquí cuando se envían notificaciones.',
    emptyTitle: 'Aún no hay envíos',
    noResults: 'Ningún envío coincide con estos filtros',
    reasonPlaceholder: 'Por ejemplo: se actualizó la contraseña SMTP',
    recipientLabel: 'para',
    retried: 'Se volvió a enviar',
    total: '{{count}} en total',
    errors: {
      authentication: 'Error de autenticación',
      channel: 'Canal no disponible',
      configuration: 'La configuración del canal no es válida',
      content: 'Se rechazó el contenido del mensaje',
      interrupted:
        'El proceso se interrumpió y se desconoce el resultado del proveedor',
      network: 'Error de red',
      provider: 'Proveedor no disponible',
      providerTimeout:
        'Se agotó el tiempo de espera y se desconoce el resultado del proveedor',
      rateLimit: 'El proveedor limitó la frecuencia de envío',
      recipient: 'Se rechazó el destinatario',
      storage: 'Error de almacenamiento',
      timeout: 'Se agotó el tiempo de espera de la solicitud',
      unknown: 'El envío falló',
    },
    emptyInRange: 'No hay envíos en este intervalo',
    emptyInRangeHint:
      'Elija un intervalo más largo para ver envíos anteriores.',
  },
  preferences: {
    title: 'Notificaciones',
    description:
      'Elige dónde recibes cada tipo de notificación. Los cambios se guardan automáticamente.',
    methods: {
      title: 'Cómo recibes las notificaciones',
      inApp: 'Activado',
      inAppDetail: 'Campana de la barra superior y bandeja de entrada',
      noEmail: 'Sin correo electrónico',
      emailDetail: 'Correo de la cuenta',
    },
    tableTitle: 'Preferencias de notificación',
    tableDescription:
      'Cada interruptor se guarda por separado, sin afectar a los demás.',
    notification: 'Notificación',
    required: 'Siempre se envía',
    requiredHint:
      'Los canales bloqueados como «Siempre se envía» los fija la política de la notificación y no se pueden desactivar.',
    notSent: 'No se envía por este canal',
    empty: 'Aún no hay notificaciones que puedas configurar',
    emptyHint:
      'Aquí aparecen las notificaciones de los plugins instalados cuyo canal puedes elegir. Las notificaciones cuyo canal decide el remitente, como las invitaciones, no se incluyen.',
    saveFailed: 'No se pudo guardar tu elección.',
    errors: {
      unauthorized:
        'Tu sesión ha caducado. Vuelve a iniciar sesión para ver tus ajustes de notificación.',
      forbidden: 'No tienes permiso para ver tus ajustes de notificación.',
      notFound: 'Esta aplicación no ofrece ajustes de notificación personales.',
      network:
        'No se puede conectar con el servidor. Comprueba tu conexión y vuelve a intentarlo.',
      failed:
        'No se pudieron cargar tus ajustes de notificación. Vuelve a intentarlo.',
    },
  },
  dataTable: {
    firstPage: 'Primera página',
    lastPage: 'Última página',
    nextPage: 'Página siguiente',
    previousPage: 'Página anterior',
    pageOf: 'Página {{page}} de {{pageCount}}',
    rowsPerPage: 'Filas por página',
    selectedCount: 'Filas seleccionadas: {{selected}} de {{total}}',
  },
};

export default esES;
