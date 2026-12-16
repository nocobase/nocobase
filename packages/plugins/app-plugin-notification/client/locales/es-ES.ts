import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  templates: {
    inheritHint: 'Vacía un campo para volver a su texto integrado.',
    messageTitle: 'Título',
    messageBody: 'Cuerpo',
    save: 'Guardar',
    invalidTemplate: 'Plantilla no válida o variable desconocida.',
    templateChanged: 'La plantilla ha cambiado. Vuelve a cargarla.',
    title: 'Plantillas de notificación',
    coverage:
      'Notificaciones que el sistema envía automáticamente y su contenido. No se incluyen las que envían directamente flujos de trabajo o código propio.',
    filters: 'Filtrar plantillas',
    search: 'Buscar plantillas',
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
    statusHelp:
      'El plugin declara la política de canales; aquí es de solo lectura. «Configurado» solo indica que config.yml tiene un canal activo, no que la entrega vaya a funcionar.',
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
    templateId: 'ID de plantilla',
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
    empty: 'Todavía no hay plantillas de notificación.',
    noResults: 'Ninguna plantilla coincide con estos filtros.',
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
    insertVariable: 'Insertar variable:',
    keepEditing: 'Seguir editando',
    kind: 'Tipo de notificación',
    noChannel: 'Sin canal',
    notEditable:
      'El texto de este tipo viene del código del plugin y no se puede cambiar aquí.',
    reload: 'Recargar',
    restore: 'Restaurar texto integrado',
    restoreDescription:
      'Se eliminan el título y el cuerpo personalizados en {{language}} y se vuelve al texto integrado.',
    restoreTitle: '¿Restaurar el texto integrado?',
    restored: 'Texto integrado restaurado.',
    saveFailed: 'No se pudo guardar el texto.',
    saved: 'Texto guardado.',
    text: 'Texto',
    unknownVariables:
      'Variables desconocidas {{variables}}. Corrígelas antes de guardar.',
    unsaved: 'Cambios sin guardar',
  },
  logs: {
    deliveryOperations: 'Operaciones de entrega',
    recipeDescription:
      'Rastree cada transferencia de canal y cada intento de proveedor.',
    redacted:
      'Los cuerpos de los mensajes, los destinatarios y los tokens de arrendamiento están redactados.',
    providerAttempts: 'Intentos del proveedor',
    eyebrow: 'Notificaciones',
    title: 'Registros de notificaciones',
    description:
      'Seguimiento de la entrega de notificaciones y de cada intento del proveedor. Los cuerpos de los mensajes, los destinatarios y los tokens de arrendamiento están redactados.',
    refreshing: 'Refrescante…',
    refresh: 'Actualizar',
    deliveriesShown: 'Entregas mostradas',
    needAttention: 'Necesito atención',
    unavailable: 'Registros no disponibles',
    recent: 'Notificaciones recientes',
    loading: 'Cargando historial de entregas…',
    emptyTitle: 'Aún no hay entregas',
    emptyDescription:
      'Los registros de entrega aparecerán aquí después de que se envíen las notificaciones.',
    expand: 'Ampliar notificación',
    collapse: 'Contraer notificación',
    noDeliveries: 'No se registraron entregas.',
    noAttempts: 'No se registraron intentos.',
    columns: {
      source: 'Fuente',
      notificationId: 'ID de notificación',
      status: 'Estado',
      deliveries: 'Entregas',
      created: 'Creado',
      channel: 'Canal',
      provider: 'Proveedor',
      attempts: 'Intentos',
      updated: 'Actualizado',
    },
  },
  status: {
    pending: 'pendiente',
    processing: 'procesamiento',
    completed: 'completado',
    partial: 'parcial',
    failed: 'falló',
    unknown: 'desconocido',
    preparing: 'preparando',
    submitting: 'presentando',
    retrying: 'reintentando',
    accepted: 'aceptado',
  },
  errors: {
    requestFailed: 'La solicitud de notificación falló.',
    inAppRecipientNotFound:
      'El destinatario de la notificación dentro de la aplicación no existe.',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Notificaciones',
    notificationsDescription:
      'Channels, notification kinds and the delivery log.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Mensajes',
    title: 'Notificaciones',
    read: 'Ver',
    manage: 'Administrar',
  },
  settings: {
    title: 'Notificaciones',
    description:
      'The channels notifications go out on, the kinds the system sends, and every delivery. Channels are set in config.yml.',
    tabs: {
      channels: 'Channels',
      kinds: 'Notification kinds',
      deliveries: 'Delivery log',
    },
    loading: 'Loading…',
    retryLoad: 'Retry',
    errors: {
      unauthorized:
        'Tu sesión ha caducado. Vuelve a iniciar sesión para continuar.',
      network:
        'No se puede conectar con el servidor. Comprueba tu conexión y vuelve a intentarlo.',
      forbidden: 'You do not have permission to view notification settings.',
      notFound: 'This item no longer exists.',
      failed: 'Could not load. Check your connection and retry.',
    },
    failedBadge: '{{count}} fallidos',
    refresh: 'Actualizar',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'Cómo añadir o cambiar un canal',
    promptTitle: 'Instrucción para un agente de desarrollo',
    copied: 'Prompt copied.',
    manualCopy: 'No se pudo copiar. Selecciona el texto y cópialo manualmente.',
    agentPrompt:
      'Configura el canal de notificación «{{type}}» en esta aplicación NocoBase. Primero confirma que el plugin que lo proporciona está registrado y luego define {{fields}} mediante la configuración de la aplicación. Asigna los secretos explícitamente desde el entorno de despliegue y mantén las credenciales fuera del repositorio. Después enumera los archivos modificados y las variables de entorno que necesita el despliegue, y explica cómo reiniciar, cómo probar y a quién llega el mensaje de prueba.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary: '{{count}} envíos fallaron en las últimas 24 horas.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: 'Reintentos',
    },
    title: 'Channels',
    failing:
      'Failed deliveries on {{channel}} in the last 24 hours: {{count}}.',
    showFailures: 'Ver envíos fallidos',
    empty:
      'No channels are configured. Add one under notification.channels in config.yml.',
    columns: {
      name: 'Channel',
      type: 'Type and configuration',
      contributor: 'Provided by',
      last24h: 'Last 24 hours',
    },
    reachesUsers: 'Reaches users',
    groupOnly: 'Group or address only',
    disabled: 'Disabled',
    failedCount: '{{count}} failed',
    acceptedCount: '{{count}} accepted',
    test: 'Test',
    fromConfig: 'From config.yml',
    fromDefault: 'Default',
    delivery: {
      title: 'Delivery',
      retry: 'Retries',
      noRetry: 'Reintento de envío: ninguno tras un fallo',
      retryValue:
        'Reintento de envío: hasta {{count}} intentos tras un fallo, cada {{seconds}} s',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Añade un canal en notification.channels de config.yml y reinicia la aplicación. Solo se muestran los tipos de canal de los plugins instalados; guarda los secretos en variables de entorno.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent:
      'Prueba aceptada · registro {{id}}. Los recuentos de las últimas 24 horas están actualizados.',
    testFailed: 'The test could not be sent.',
    acceptedLabel: '· aceptadas',
    attention: 'Revisar',
    builtinBadge: 'Integrado',
    config: {
      audience: 'Destinatarios',
      description:
        'De notification.channels.{{name}} en config.yml, solo lectura. Los cambios se aplican tras reiniciar.',
      disabled: 'Desactivado (enabled: false)',
      enabled: 'Activado',
      howToChange: 'Cómo cambiarlo',
      name: 'Nombre del canal',
      secretHint:
        'Los secretos solo indican si están definidos, nunca su contenido.',
      set: 'Definido',
      settings: 'Ajustes',
      status: 'Estado',
      type: 'Tipo',
      unset: 'Sin definir',
    },
    configured: 'Canales configurados',
    configuredHint:
      'De notification.channels en config.yml; los cambios se aplican tras reiniciar',
    copy: 'Copiar',
    emptyHint:
      'El correo, los bots de grupo, los SMS y las notificaciones push se añaden en notification.channels de config.yml y aparecen aquí tras reiniciar.',
    emptyTitle: 'Aún no hay otros canales',
    howToAdd: 'Cómo añadir un canal',
    noFailures: 'Sin fallos',
    pendingCount: 'En espera o reintento {{count}}',
    showDeliveries: 'Ver registro de envíos',
    testDisabled: 'El canal está desactivado en config.yml.',
    testSending: 'Enviando…',
    testToEmail:
      'Envía un correo de prueba solo a la dirección de tu cuenta. Aparece en el registro de envíos.',
    testToInbox:
      'Envía un mensaje de prueba a tu propia bandeja de la aplicación. Aparece en el registro de envíos.',
    testToPhone:
      'Envía un SMS de prueba solo a tu número verificado. Aparece en el registro de envíos.',
    testUnsupported: 'Este tipo de canal no puede enviar una prueba.',
    unknownCount: 'Resultado desconocido {{count}}',
    viewConfig: 'Ver la configuración de {{channel}}',
    yamlCopied: 'Ejemplo de configuración copiado.',
    yamlTitle: 'Ejemplo de config.yml',
  },
  kinds: {
    policies: {
      sender: 'A elección del remitente',
      required: 'Siempre',
      on: 'On by default',
      off: 'Off by default',
    },
    adjustable: 'People can change: {{channels}}',
    notAdjustable: 'People cannot change it',
    sentDirectly: 'Sent directly to configured channels',
    sentLast7Days: 'Sent {{count}} in 7 days',
    policyTitle: 'Channel policy',
    personCanChange: 'each person can change it',
    adjustableShort: 'Ajustable por cada persona',
    notAdjustableShort: 'No ajustable',
    policyHint:
      'Siempre: no se puede desactivar. Activado o desactivado por defecto: se cambia en Ajustes personales › Notificaciones. El plugin que registra cada tipo declara su política de canales.',
    senderSelects:
      'El remitente elige los canales y envía directamente a los configurados',
  },
  channelTypes: {
    'in-app': 'In-app messages',
    email: 'Email',
    'web-push': 'Browser push',
    sms: 'SMS',
    im: 'Group chat',
  },
  deliveries: {
    filters: 'Filter deliveries',
    outcome: 'Result',
    all: 'All',
    outcomes: {
      failed: 'Failed',
      retrying: 'Retrying',
      unknown: 'Result unknown',
      pending: 'Pending',
      accepted: 'Accepted',
    },
    channel: 'Channel',
    kind: 'Notification kind',
    time: 'Time',
    ranges: {
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      all: 'All time',
    },
    search: 'Destinatario, ID de notificación u origen (exacto)',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Intentos',
    },
    directSend: 'Direct send',
    empty: 'No deliveries match these filters.',
    details: 'Delivery details',
    source: 'Source',
    idempotencyKey: 'Idempotency key',
    nextRun: 'Next attempt',
    lastError: 'Last error',
    unknownHint:
      'The provider did not confirm the result. It may have been delivered; retrying could send it twice.',
    attempts: 'Attempts',
    attempt: 'Attempt {{sequence}}',
    noAttempts: 'No attempts yet.',
    audits: 'Retry audit',
    retry: 'Retry',
    retryHint: 'Only failed deliveries can be retried.',
    retryTitle: 'Retry delivery',
    retryDescription:
      'Sends this delivery again on {{channel}}. The reason is kept in the retry audit.',
    reason: 'Reason',
    retryFailed: 'The delivery could not be retried.',
    allChannels: 'Todos los canales',
    allKinds: 'Todos los tipos',
    clearFilters: 'Borrar filtros',
    clearSearch: 'Borrar búsqueda',
    copied: 'Copiado.',
    copy: 'Copiar {{value}}',
    deliveryId: 'ID de envío',
    notificationId: 'ID de notificación',
    emptyHint: 'Los envíos aparecen aquí cuando se envían notificaciones.',
    emptyTitle: 'Aún no hay envíos',
    noResults: 'Ningún envío coincide con estos filtros.',
    reasonPlaceholder: 'Por ejemplo: se actualizó la contraseña SMTP',
    recipientLabel: 'para',
    retried: 'Se volvió a enviar.',
    total: '{{count}} en total',
  },
  preferences: {
    title: 'Notificaciones',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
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
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Los canales bloqueados como «Siempre se envía» los fija la política de la notificación y no se pueden desactivar.',
    notSent: 'No se envía por este canal',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Aquí aparecen las notificaciones de los plugins instalados cuyo canal puedes elegir. Las notificaciones cuyo canal decide el remitente, como las invitaciones, no se incluyen.',
    saveFailed: 'Your choice could not be saved.',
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
    selectedCount: '{{selected}} de {{total}} fila(s) seleccionadas.',
  },
  configForms: {
    section: {
      title: 'Canales de notificación',
      description:
        'Los canales por los que salen las notificaciones; la bandeja de la aplicación viene incluida',
      channels: 'Canales de notificación',
    },
    builtIn: {
      title: 'Canales incluidos',
      description: 'Siempre disponibles. No se pueden cambiar ni quitar aquí.',
      protected: 'Incluido y protegido',
      plugin: 'Lo aporta un plugin y se configura en su propia sección',
      view: 'Ver',
    },
    variants: {
      email: {
        title: 'Correo',
        description: 'Envía mediante un remitente de correo del sistema',
        hint: 'Elige un remitente de Remitentes de correo del sistema (mailers). Los remitentes se añaden y cambian en esa sección; este canal solo hace referencia a uno.',
      },
      smtp: {
        title: 'SMTP',
        description: 'Un servidor SMTP propio',
        hint: 'Para un canal con su propio servidor SMTP. Si varias funciones envían correo, mejor un canal de correo con un remitente compartido.',
      },
      resend: {
        title: 'Resend',
        description: 'La API de correo de Resend',
        hint: 'Crea una clave de API en el panel de Resend y verifica el dominio de la dirección del remitente.',
      },
      sms: {
        title: 'SMS',
        description: 'SMS de Alibaba Cloud o Tencent Cloud',
        hint: 'Elige el servicio y completa sus credenciales en aliyun o tencent. Cada tipo de notificación necesita una plantilla aprobada: define templates.<kind>.templateId y templates.<kind>.params.<name> para sus parámetros.',
      },
      'feishu-webhook': {
        title: 'Webhook de Feishu',
        description: 'Un bot de grupo de Feishu',
        hint: 'Añade un bot personalizado al grupo de Feishu y pega su URL de webhook. Define el secreto de firma si la verificación de firma está activa.',
      },
      'dingtalk-webhook': {
        title: 'Webhook de DingTalk',
        description: 'Un robot de grupo de DingTalk',
        hint: 'Añade un robot personalizado al grupo de DingTalk y pega su URL de webhook. Define el secreto de firma si el robot firma.',
      },
      'wecom-webhook': {
        title: 'Webhook de WeCom',
        description: 'Un robot de grupo de WeCom',
        hint: 'Añade un robot de grupo en WeCom y pega su URL de webhook, que empieza por https://qyapi.weixin.qq.com/.',
      },
    },
    fields: {
      enabled: {
        title: 'Activado',
        description: 'Las notificaciones se envían por este canal.',
      },
      mailer: {
        title: 'Remitente de correo',
        description:
          'La entrada de remitentes de correo del sistema que usa este canal.',
      },
      from: {
        title: 'Remitente',
        description: 'Por ejemplo, NocoBase <noreply@example.com>.',
      },
      replyTo: {
        title: 'Responder a',
      },
      host: {
        title: 'Servidor SMTP',
      },
      port: {
        title: 'Puerto SMTP',
      },
      secure: {
        title: 'TLS directo',
        description:
          'Conecta con TLS desde el principio, normalmente en el puerto 465.',
      },
      authUser: {
        title: 'Usuario',
      },
      authPass: {
        title: 'Contraseña',
        description:
          'Se guarda cifrada. Al editar, déjala vacía para conservar la actual.',
      },
      apiKey: {
        title: 'Clave de API',
        description:
          'Se guarda cifrada. Al editar, déjala vacía para conservar la actual.',
      },
      service: {
        title: 'Servicio de SMS',
        description:
          'aliyun o tencent; completa las credenciales correspondientes.',
      },
      signName: {
        title: 'Firma',
        description: 'La firma de SMS aprobada.',
      },
      templateId: {
        title: 'ID de plantilla',
        description: 'La plantilla aprobada para este tipo de notificación.',
      },
      templateParam: {
        title: 'Parámetro de plantilla',
        description:
          'Rellena un parámetro de la plantilla con un valor de la notificación.',
      },
      aliyunAccessKeyId: {
        title: 'AccessKey ID de Alibaba Cloud',
      },
      aliyunAccessKeySecret: {
        title: 'Secreto de AccessKey de Alibaba Cloud',
      },
      aliyunEndpoint: {
        title: 'Endpoint de Alibaba Cloud',
      },
      aliyunRegionId: {
        title: 'Región de Alibaba Cloud',
      },
      tencentSecretId: {
        title: 'SecretId de Tencent Cloud',
      },
      tencentSecretKey: {
        title: 'SecretKey de Tencent Cloud',
      },
      tencentSdkAppId: {
        title: 'SdkAppId de SMS',
        description:
          'El ID de la aplicación de SMS en la consola de Tencent Cloud.',
      },
      tencentEndpoint: {
        title: 'Endpoint de Tencent Cloud',
      },
      tencentRegion: {
        title: 'Región de Tencent Cloud',
      },
      webhookUrl: {
        title: 'URL del webhook',
        description: 'Se guarda cifrada porque contiene el token del bot.',
      },
      secret: {
        title: 'Secreto de firma',
        description: 'Solo si el bot verifica firmas.',
      },
    },
  },
};

export default esES;
