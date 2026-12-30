import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  openAgentSettings: 'Abrir la configuración de agentes',
  actionEditor: {
    title: 'Acciones del agente',
    scopeTitle: 'Ámbito de permisos',
    hint: 'El agente solo puede ejecutar acciones seleccionadas que la persona que lo inicia tenga permitidas.',
    app: 'Acciones de negocio',
    portals: 'Portales',
    settings: 'Ajustes del sistema',
    optIn:
      'Sin acceso por defecto. El ajuste reemplaza esta selección por consultas de solo lectura.',
    preset: 'Diagnóstico de solo lectura',
    clear: 'Borrar selección',
    all: 'Todas',
    granted: 'Permitidas',
    risk: 'Riesgo',
    search: 'Buscar acciones',
    default: 'Por defecto',
    empty: 'No hay coincidencias',
    scopes: {
      callerBusiness: {
        title: 'Seguir al usuario actual (solo acciones de negocio)',
        description:
          'Sigue dinámicamente los permisos de negocio del usuario activo (excluye la configuración del sistema y las acciones de alto riesgo). Los nuevos módulos de negocio funcionan automáticamente.',
      },
      custom: {
        title: 'Ámbito personalizado',
        description:
          'Elija las acciones exactas que puede realizar este agente, siempre en intersección con los permisos del usuario activo. La configuración del sistema se habilita aquí.',
      },
    },
    templates: {
      businessReadOnly: 'Acciones de negocio de solo lectura',
      opsReadOnly: 'Diagnóstico de solo lectura (Configuración del sistema)',
    },
    hidden: 'Acciones ocultas solo para personas',
  },
  myConversations: 'Mis conversaciones',
  fileUsage: 'Adjuntos del chat',
  skillFileUsage: 'Archivos de habilidades',
  modelSuggestions: {
    design:
      'Razonamiento más potente: propuestas, arquitectura, investigaciones difíciles y revisión de cambios importantes; también implementación habitual y cambios entre paquetes.',
    large:
      'Implementaciones grandes, cambios entre paquetes, refactorización e implementación habitual; también propuestas, revisión de código y cambios pequeños.',
    review:
      'Revisión de código y análisis de fallos de CI; también propuestas e investigaciones difíciles.',
    routine:
      'Implementación habitual, pequeños arreglos, pruebas y textos; también análisis de fallos de CI.',
    small:
      'Cambios pequeños, ediciones mecánicas y pruebas, económicos y rápidos; también análisis de fallos de CI.',
    explanation: 'Comprender requisitos, explicar y redactar propuestas.',
  },
  goodAtTemplates: {
    fill: 'Rellenar desde plantilla',
    design: 'Diseño y revisión',
    large: 'Implementación grande',
    review: 'Revisión de código y CI',
    routine: 'Implementación habitual',
    small: 'Cambios pequeños',
    explanation: 'Explicaciones y propuestas',
    undo: 'Deshacer',
  },
  actions: {
    back: 'Volver',
    cancel: 'Cancelar',
    close: 'Cerrar',
    done: 'Listo',
    delete: 'Eliminar',
    edit: 'Editar',
    save: 'Guardar',
  },
  common: {
    filters: 'Filtros',
    refresh: 'Actualizar',
    cancel: 'Cancelar',
    copy: 'Copiar',
    copied: 'Copiado',
    save: 'Guardar',
    close: 'Cerrar',
    create: 'Crear',
    createNamed: 'Crear "{{name}}"',
    creating: 'Creando…',
    noOptions: 'Sin opciones',
    forbidden: 'No está permitido hacer esto.',
    loading: 'Cargando',
    notFound: 'Ya no existe.',
    requestFailed: 'La solicitud falló. Intentar otra vez.',
    retry: 'Reintentar',
    secretKept: 'Establecer: déjelo vacío para conservarlo',
  },
  status: { loading: 'Cargando' },
  unsavedChanges: {
    description: 'Lo que ingresó no ha sido enviado y se perderá.',
    discard: 'Descartar',
    keepEditing: 'Sigue editando',
    title: '¿Descartar cambios no guardados?',
  },
  errors: {
    boundRunnerIncompatible:
      'Este entorno no puede ejecutar el Agent seleccionado. Cambia de entorno para continuar.',
    CONFLICT: 'Entretanto cambió. Vuelva a cargar y vuelva a intentarlo.',
    REVISION_CONFLICT:
      'Entretanto cambió. Vuelva a cargar y vuelva a intentarlo.',
    FORBIDDEN: 'No está permitido hacer esto.',
    AGENT_NOT_FOUND: 'Ya no existe.',
    RUN_NOT_FOUND: 'Ya no existe.',
    SKILL_NOT_FOUND: 'Ya no existe.',
    SKILL_VERSION_NOT_FOUND: 'Ya no existe.',
    CONVERSATION_NOT_FOUND: 'Ya no existe.',
    RUNNER_NOT_FOUND: 'Ya no existe.',
    VARIABLE_NOT_FOUND: 'Ya no existe.',
    MODEL_SERVICE_NOT_FOUND: 'Ya no existe.',
    SCOPE_NOT_FOUND: 'Ya no existe.',
    INVALID_INPUT: 'Algunos valores no son válidos.',
    SECRETS_KEY_MISSING:
      'Las variables no se pueden guardar ni mostrar: el servidor no tiene clave secreta. Pídale a un administrador que configure secrets.keys en la configuración de la aplicación.',
    details: {
      AGENT_EXISTS: 'Este modelo ya tiene un agente.',
      AGENT_CHAT_LIMITED:
        'El agente predeterminado del equipo debe estar disponible para todos.',
      AGENT_MANAGED: 'Esta acción no está disponible para este agente.',
      CHAT_AGENT_UNAVAILABLE: 'Este Chat Agent no está disponible.',
      EFFORT_UNSUPPORTED:
        'Este agente no admite el nivel de razonamiento elegido. Elige otro.',
      MODEL_KEY_REQUIRED:
        'Vuelve a introducir la clave de API después de cambiar el proveedor, el protocolo, el host o el puerto.',
      MODEL_UNAVAILABLE: 'Este modelo no está disponible.',
      NO_CHAT_AGENT: 'No hay ningún Chat Agent que puedas usar.',
      SERVICE_UNAVAILABLE:
        'Este servicio de modelos no existe o está desactivado.',
      NO_CHAT_MODEL: 'No hay ningún modelo de chat habilitado configurado.',
      SKILL_ARCHIVE_INVALID: 'Este archivo no es un ZIP que se pueda leer.',
      SKILL_FILE_MISSING:
        'El archivo ZIP no tiene SKILL.md en su raíz ni en su única carpeta superior.',
      SKILL_TOO_LARGE: 'La habilidad supera el tamaño total permitido.',
      SKILL_TOO_MANY_FILES: 'La habilidad tiene demasiados archivos.',
      tooLarge: 'Un archivo de la habilidad supera el tamaño permitido.',
    },
    AGENT_TEAM_DEFAULT:
      'Este agente es el Agent predeterminado del equipo. Elige primero otro predeterminado arriba.',
  },
  modelChecks: {
    timeout: 'se agotó el tiempo de espera',
    unreachable: 'no se pudo conectar con el proveedor',
    httpStatus: 'el proveedor respondió HTTP {{status}}',
    noApiKey: 'el servicio no tiene clave de API',
    baseUrlRequired: 'el proveedor necesita una URL base',
    invalidModelList: 'la lista de modelos del proveedor no es JSON válido',
    badResponse: 'no se pudo leer la respuesta del proveedor',
    noVector: 'el modelo no devolvió ningún vector',
    wrongDimensions:
      'el modelo devolvió vectores de {{size}} dimensiones, no de {{dimensions}}',
    providerUnavailable:
      'el proveedor «{{provider}}» no está disponible: su plugin no está instalado o activado',
    kindUnsupported: '{{provider}} no ofrece modelos de este tipo',
    unexpected: 'motivo desconocido',
  },
  command: {
    copy: 'Comando de copia',
    copied: 'Copiado',
    copyFailed:
      'No se pudo copiar. Seleccione el comando y cópielo usted mismo.',
  },
  tools: {
    claude: 'Claude Code',
    codex: 'Codex',
    opencode: 'OpenCode',
    pi: 'Pi',
    antigravity: 'Antigravity CLI',
    'command-code': 'Command Code',
    trae: 'TRAE CLI',
    gemini: 'Gemini CLI',
    copilot: 'GitHub Copilot',
    cursor: 'Cursor',
    qwen: 'Qwen Code',
    kimi: 'Kimi CLI',
    codebuddy: 'CodeBuddy Code',
    qoder: 'Qoder CLI',
    goose: 'Goose',
    auggie: 'Auggie',
    droid: 'Factory Droid',
    kilo: 'Kilo Code',
    cline: 'Cline',
    amp: 'Amp',
    vibe: 'Mistral Vibe',
    dsh: 'DeepSeek Harness',
  },
  agents: {
    unavailableNow: 'No disponible ahora',
    title: 'Agentes',
    display: {
      search: 'Búsqueda de modelos o proveedores',
      select: 'Seleccione {{name}}',
      showDisabled: 'Mostrar deshabilitados',
      hideDisabled: 'Ocultar deshabilitados',
    },
    filterLabel: 'Mostrar agentes',
    filters: {
      all: 'Todos {{count}}',
      enabled: 'Habilitado {{count}}',
      unreported: 'Sin entorno de ejecución {{count}}',
      disabled: 'Deshabilitada',
      enabledOnly: 'Habilitada',
    },
    loadFailed: 'No se pudieron cargar los agentes',
    loadMore: 'Cargar más',
    emptyTitle: 'Aún no hay agentes',
    noneEnabled: 'No hay agentes activados',
    noneEnabledHint:
      'Todos los agentes están desactivados. Cambia el filtro de estado para verlos.',
    columns: {
      agent: 'Agente',
      goodAt: 'Bueno en',
      where: 'Donde corre',
      effort: 'Nivel de razonamiento',
      state: 'Estado',
      chatRoles: 'Quién puede chatear',
    },
    where: {
      none: 'Ningún entorno de ejecución',
      team_one: '{{count}} entorno de ejecución del equipo',
      team_other: '{{count}} entornos de ejecución del equipo',
      personal_one: '{{count}} entorno de ejecución personal en línea',
      personal_other: '{{count}} entornos de ejecución personales en línea',
      both: 'Equipo {{team}} · Personal {{personal}}',
      names: '{{names}}',
      noneOnline: 'Ningún entorno de ejecución en línea ahora',
      personalOnly: 'Solo entornos de ejecución personales',
      lastReported: 'Último reportado {{when}}',
      team_many: '{{count}} entornos de ejecución del equipo',
      personal_many: '{{count}} entornos de ejecución personales en línea',
    },
    state: {
      enabled: 'Habilitado',
      disabled: 'Deshabilitado',
      unreported: 'Ningún entorno de ejecución',
    },
    effort: {
      default: 'Valor predeterminado de la herramienta',
      off: 'Desactivado',
      none: 'Desactivado',
      minimal: 'Mínimo',
      low: 'Bajo',
      medium: 'Medio',
      high: 'Alto',
      xhigh: 'Extra alto',
      max: 'Máximo',
      ultra: 'Ultra',
    },
    enable: {
      reportedBy_one:
        'Entornos en línea que lo notifican ({{count}}): {{names}}.',
      reportedBy_other:
        'Entornos en línea que lo notifican ({{count}}): {{names}}.',
      noRunnerNow:
        'Ningún entorno de ejecución que lo tenga está en línea ahora.',
      effortHint: 'El nivel con el que el agente realiza el trabajo.',
      personalOnly:
        'Solo lo tienen entornos personales: solo acepta trabajo que inician sus propietarios.',
      reportedBy_many:
        'Entornos en línea que lo notifican ({{count}}): {{names}}.',
    },
    edit: {
      title: 'Editar {{name}}',
      enabled: 'Habilitado',
      done: '{{name}} guardado',
      model: 'Modelo',
    },
    available: {
      open: 'Añadir Agent',
      status: {
        available: 'Disponible',
        needsSetup: 'Requiere configuración',
        versionTooOld: 'Versión demasiado antigua',
        failed: 'Detección fallida',
      },
      setupUnknown:
        'Esta herramienta necesita configuración, pero no conocemos el comando para ello.',
      upgradeAdvice:
        'Actualiza la herramienta y su adaptador ACP a las últimas versiones en el entorno y vuelve a detectar.',
      noDetail: 'La herramienta no dio más detalles.',
      runners_one: '{{count}} entorno de ejecución',
      runners_other: '{{count}} entornos de ejecución',
      runners_many: '{{count}} entornos de ejecución',
    },
    chatRoles: {
      label: 'Quién puede chatear',
      everyone: 'Todos los miembros',
      roles: 'Roles específicos',
      placeholder: 'Elegir roles',
      hint: 'Los miembros sin estos roles no ven este agente en el panel de chat ni pueden iniciar una conversación con él. Administrar agentes no cambia quién puede chatear. Solo root puede hablar con todos los agentes.',
      required: 'Elige al menos un rol.',
    },
    detail: {
      view: 'Ver',
      viewFor: 'Ver {{name}}',
      readOnly:
        'Puedes ver este agente. Solo quienes administran agentes pueden modificarlo.',
      unsaved: 'Cambios sin guardar',
      unsavedRisky:
        'Cambios sin guardar, incluidas acciones de alto riesgo o del sistema',
      discard: 'Descartar cambios',
      tabs: {
        basic: 'Configuración básica',
        permissions: 'Permisos de acción',
        settings: 'Ajustes',
        actions: 'Acciones de negocio',
        skills: 'Habilidades predeterminadas',
        runs: 'Ejecuciones',
      },
      actionsHint:
        'Todos los agentes tienen las mismas acciones, que declaran los plugins de la aplicación. Un agente solo actúa donde la persona que lo activó también puede actuar: para que alguien pueda hacer algo mediante un agente, concédeselo a su rol en',
      actionsRoles: 'Roles y permisos',
      actionsHumanOnly: 'Solo personas',
      actionsNone: 'Este agente no tiene acciones de negocio.',
      reachTitle: 'Vista previa para una persona',
      reachPick: 'Elige una persona',
      reachHint:
        'Elige una persona para ver cuáles de estas acciones podría realizar mediante este agente.',
      reachUnavailable: 'La vista previa no está disponible.',
      reachAll: '{{name}} podría hacer todo esto mediante este agente.',
      reachNone:
        'Los roles de {{name}} no conceden ninguna de estas acciones, así que este agente no puede hacer nada por esta persona.',
      reachSome: 'Tachado: no concedido a los roles de {{name}}. Concédelo en',
      skillsHint:
        'Habilidades predeterminadas del equipo para cada ejecución de cualquier agente. Puedes cambiarlas en la página de habilidades.',
      skillsNone: 'El equipo aún no tiene habilidades predeterminadas.',
      skillsUnavailable:
        'Necesitas permiso de lectura para ver las habilidades.',
    },
    kinds: {
      all: 'Todos',
      chat: 'Chat Agent',
      coding: 'Coding Agent',
      filterLabel: 'Filtrar por tipo',
      badgeChat: 'Chat',
      badgeCoding: 'Coding',
      chatHint:
        'Responde preguntas, consulta datos y gestiona operaciones de negocio según tus permisos. No necesita un entorno de ejecución.',
      codingHint:
        'Con una herramienta de programación, lee y escribe archivos del proyecto y ejecuta comandos y pruebas. Conecta antes un entorno de ejecución.',
    },
    search: 'Buscar agentes',
    pageDescription:
      'Un Chat Agent se conecta con la clave de API de un proveedor de modelos: responde preguntas, consulta datos y realiza acciones de negocio según los permisos del usuario. Un Coding Agent usa una herramienta de programación en un entorno de ejecución: lee y escribe archivos, ejecuta comandos y pruebas en el directorio del proyecto.',
    goodAtHint:
      'Indica para qué sirve este agente y para qué no: se tiene en cuenta al elegir un agente.',
    unusable: {
      modelUnavailable:
        'El servicio de modelos «{{service}}» no tiene {{model}} marcado como modelo de chat. Márcalo en Servicios de modelos.',
      serviceOff:
        'El servicio de modelos «{{service}}» está desactivado. Actívalo en Servicios de modelos.',
      serviceNoKey:
        'El servicio de modelos «{{service}}» aún no tiene una clave de API.',
      serviceGone:
        'El servicio de modelos se eliminó. Elimina este Agent o añade uno con otro modelo.',
    },
    source: {
      label: 'Origen',
      gone: 'Servicio de modelos eliminado',
      serviceUnavailable: '{{service}} · no disponible',
      serviceOff: '{{service}} · desactivado',
      serviceNoKey: '{{service}} · sin clave de API',
      modelUnavailable: '{{service}} · modelo no marcado como chat',
      coding: '{{tool}} · {{where}}',
      service: 'Proveedor',
      tool: 'Herramienta de programación',
      keySet: 'Clave API configurada',
      keyMissing: 'Sin clave de API',
      test: 'Probar conexión',
      testOk: 'La conexión funciona',
      testFailed: 'Error de conexión: {{message}}',
      readOnly:
        'El origen no se puede cambiar: para usar otro modelo, añade un agente nuevo.',
      runners: 'Entornos de ejecución',
      chatSubtitle:
        'Usa la API de {{service}}; no necesita entorno de ejecución',
      codingSubtitle: 'Proporcionado por {{tool}} en entornos de ejecución',
    },
    effortModelDefault: 'Predeterminado del modelo',
    add: {
      title: 'Añadir agente',
      type: 'Tipo',
      models: 'Modelos',
      search: 'Buscar entre {{count}} modelos que se pueden añadir',
      clearSearch: 'Borrar búsqueda',
      noMatch: 'Ningún modelo coincide con «{{query}}».',
      connected: 'Conectado',
      ready: 'Disponible',
      new: 'Nuevo',
      chosen: '{{count}} seleccionados',
      total_one: '{{count}} en total',
      total_other: '{{count}} en total',
      total_many: '{{count}} en total',
      addedCount_one: '{{count}} añadidos',
      addedCount_other: '{{count}} añadidos',
      addedCount_many: '{{count}} añadidos',
      allAdded: 'Todos añadidos',
      allAddedService:
        'Todos los modelos de este servicio tienen un agente activado',
      allAddedTool:
        'Todos los modelos de esta herramienta tienen un agente activado',
      addedAs: 'Añadido como',
      addedTag: 'Añadido',
      addedCountDisabled: '{{count}} añadidos ({{disabled}} desactivados)',
      disabledTag: 'Desactivado',
      existingAgent: 'Agente existente:',
      existingDisabled: ' (desactivado)',
      willEnable: 'Se activará:',
      keepSettings: ', con su configuración',
      autoAdded: 'Añadido automáticamente',
      lockedHint: 'Ya añadido; no se puede quitar aquí.',
      matches_one: '{{count}} coincidencia',
      matches_other: '{{count}} coincidencias',
      matches_many: '{{count}} coincidencias',
      fromService: 'Modelos de este servicio',
      fromTool:
        'Modelos de esta herramienta, según los detectan los entornos de ejecución',
      testConnection: 'Probar conexión',
      connectionOk: 'La conexión funciona.',
      connectionFailed: 'Error de conexión: {{message}}',
      editService: 'Editar en Servicios de modelos',
      viewRuntimes: 'Ver entornos de ejecución',
      selectAll: 'Seleccionar todos los que se pueden añadir',
      selectNone: 'Borrar selección',
      goodAt: 'Puntos fuertes: {{text}}',
      tags: { webSearch: 'Búsqueda web' },
      showMore: 'Mostrar {{count}} más',
      orSearch: 'o busca arriba',
      notOfferedNow:
        'Ningún entorno de ejecución lo ofrece ya, así que se dejó como estaba.',
      noMatchAsk:
        'Ningún modelo coincide con «{{query}}». Para usar un modelo que no está en la lista, pide a un administrador que lo añada en Servicios de modelos.',
      noModels:
        'No se obtuvieron modelos: puede que este proveedor no liste sus modelos. Añádelos por ID de modelo.',
      byId: {
        open: '+ Añadir por ID de modelo',
        openHint:
          'Para un modelo que no está en la lista: uno nuevo, o uno en un proxy o un despliegue privado',
        title: 'Añadir por ID de modelo a {{title}}',
        placeholder: 'Por ejemplo deepseek-r2-preview',
        add: 'Añadir',
        hint: 'El ID del modelo en la API del proveedor; distingue mayúsculas y minúsculas. Marcado, se une a los modelos de este servicio al añadir.',
        empty: 'Escribe un ID de modelo.',
        added: '{{title}} ya tiene este modelo, añadido como {{agent}}.',
        listed: '{{title}} ya tiene este modelo; está marcado en la lista.',
        done: 'Se seleccionó {{id}} para {{title}}. Se añadirá al servicio cuando añadas el agente.',
        tag: 'Añadido por ID',
        remove: 'Quitar',
        onSubmit: 'Se une a los modelos de {{title}} con un agente al añadir',
        off: 'No se añade a este servicio si no está marcado',
        noMatch:
          'Ningún modelo coincide con «{{query}}». Añádelo por ID de modelo:',
        addTo: '+ Añadir {{id}} a {{title}}',
        count: ' ({{n}} por ID)',
      },
      unavailable: { keyMissing: 'Sin clave de API', disabled: 'Desactivado' },
      why: {
        keyMissing:
          'Falta la clave de API: conéctelo para añadir los modelos de abajo.',
        disabled:
          'Este servicio está desactivado: actívelo para añadir los modelos de abajo.',
        signIn:
          'Esta herramienta aún no ha iniciado sesión: inicie sesión para añadir los modelos de abajo.',
        setup:
          'Esta herramienta aún no está configurada: configúrela para añadir los modelos de abajo.',
        tooOld:
          'La versión de esta herramienta es demasiado antigua: actualícela para añadir los modelos de abajo.',
        failed:
          'No se pudo comprobar esta herramienta: corrija el problema de abajo y vuelva a comprobar.',
      },
      fix: {
        checkingOn: 'Detectando de nuevo en {{names}}…',
        detected: '{{title}} se ha detectado de nuevo.',
        stillUnavailable: '{{title}} todavía no se puede usar: {{reason}}.',
        askOwner:
          'Pida al propietario del entorno de ejecución que vuelva a detectar.',
        keyPlaceholder: 'Pega la clave de API de {{title}}',
        saveKey: 'Guardar y conectar',
        connectFailed: 'Error de conexión: {{message}}. No se guardó nada.',
        enable: 'Activar',
        runOnRuntime:
          'Ejecuta esto en el entorno de ejecución y vuelve a comprobar:',
        recheck: 'Volver a comprobar',
      },
      fixed: {
        ready: '{{title}} ya está disponible.',
        connected:
          '{{title}} está conectado: se encontraron {{count}} modelos de chat.',
        enabled: '{{title}} está activado.',
      },
      askAdminFix: 'Pide a un administrador que lo solucione.',
      addService: '+ Añadir servicio de modelos',
      addServiceHint: '¿No es el modelo que quieres?',
      addRuntime: '+ Añadir entorno de ejecución',
      addRuntimeHint: '¿Otra herramienta de programación u otra máquina?',
      firstStep: 'Empieza aquí',
      askAdminService:
        'Aún no hay ningún servicio de modelos que puedas usar. Pide a un administrador que añada uno.',
      askAdminRuntime:
        'Aún no hay ningún entorno de ejecución que puedas usar. Pide a un administrador que añada uno.',
      unreachable: {
        title: 'No se pudo conectar con {{title}}',
        hint: 'El servidor de la aplicación no recibió respuesta, así que la clave de API no se comprobó. Revisa la red o el proxy del servidor, o la Base URL, y vuelve a intentarlo. No se guardó nada.',
        detail: 'Detalles: {{message}}',
      },
      serviceForm: {
        addedById:
          'Servicio de modelos {{title}} añadido mediante {{id}}, marcado abajo.',
        byIdLabel:
          '¿El proveedor no lista sus modelos? Conecta con un ID de modelo',
        connectById: 'Conectar con este modelo',
        byIdHint:
          'Se hace una pregunta corta al modelo con esta clave; no se guarda nada si no responde.',
        addedNoModels:
          'Servicio de modelos {{title}} añadido. No se encontraron modelos de chat. Añade uno por ID.',
        intro:
          'Aún no hay servicios de modelos. Un Chat Agent responde a través de la API de un servicio de modelos: elige un proveedor y pega su clave de API; sus modelos de chat aparecerán en esta lista en cuanto se conecte.',
        provider: 'Proveedor',
        apiKey: 'Clave API',
        keyPlaceholder: 'Pega la clave de API',
        baseUrl: 'Base URL',
        baseUrlHint:
          'Déjalo vacío para usar {{url}}. Para un proxy o un despliegue privado.',
        baseUrlRequired:
          'La dirección de la API del proveedor, que empieza por http:// o https://.',
        customUrl: 'Base URL personalizada (proxy o despliegue privado)',
        connect: 'Conectar y obtener modelos',
        connecting: 'Conectando y obteniendo modelos…',
        savedAs:
          'Se guardará como «{{title}}» y quedará activado. Puedes cambiar el nombre y otros ajustes en Servicios de modelos.',
        failed: 'Error de conexión: {{message}}. No se guardó nada.',
        added:
          'Servicio de modelos {{title}} añadido: se encontraron {{count}} modelos de chat.',
      },
      runtime: {
        fixHint: 'Cuando se resuelva, sus modelos aparecerán en la lista.',
        joinedNoneFix:
          '{{name}} se ha unido · resuelva {{needs}} para añadir sus modelos',
        signIn: 'Requiere iniciar sesión',
        intro:
          'Aún no hay entornos de ejecución. Un entorno de ejecución es un ordenador o servidor con herramientas de programación instaladas, donde los Coding Agents leen y escriben archivos y ejecutan comandos.',
        chooseTitle: 'Herramientas de programación y ámbito de uso',
        slotsSummary: 'hasta {{slots}} a la vez',
        moreTools: '{{count}} más…',
        change: 'Cambiar',
        installTitle: 'Instalar en esa máquina',
        installLocked: 'Se muestra cuando se genera el comando',
        installDone: 'Comando de instalación ejecutado',
        orRun: 'O ejecuta esto en esa máquina:',
        waitTitle: 'Esperando la conexión',
        resultTitle: 'Resultado de la conexión',
        waiting: 'Esperando a que se conecte el entorno de ejecución…',
        checking:
          '{{name}} está conectado; comprobando sus herramientas de programación…',
        closeHint:
          'Puedes cerrar esta ventana: cuando el entorno de ejecución se conecte, aparecerá en la página Entornos de ejecución y sus modelos estarán en esta lista la próxima vez que la abras.',
        found_one:
          '{{name}} está conectado: se encontró {{count}} herramienta de programación.',
        found_other:
          '{{name}} está conectado: se encontraron {{count}} herramientas de programación.',
        found_many:
          '{{name}} está conectado: se encontraron {{count}} herramientas de programación.',
        newTool_one: 'Herramienta nueva · {{count}} modelo',
        newTool_other: 'Herramienta nueva · {{count}} modelos',
        newTool_many: 'Herramienta nueva · {{count}} modelos',
        known: 'Ya en la lista · entornos de ejecución {{from}} → {{to}}',
        othersWork: 'Los demás entornos de ejecución siguen funcionando',
        runOn: 'Ejecuta esto en {{name}}:',
        readyHint: 'Ya se pueden añadir sus modelos.',
        loginHint: 'Cuando inicies sesión, sus modelos aparecerán en la lista.',
        goToModels: 'Elegir modelos →',
        later: 'Más tarde',
        noneFound:
          '{{name}} está conectado, pero no se encontró ninguna de estas herramientas: {{tools}}.',
        noneHint:
          'En esa máquina, asegúrate de que las herramientas están instaladas y se ejecutan directamente en un terminal (en el PATH), y vuelve a comprobar. O vuelve atrás y elige otras herramientas.',
        chooseAgain: 'Elegir otras herramientas',
        joined: '{{name}} se unió · {{ready}} se pueden añadir',
        joinedSome:
          '{{name}} se ha unido · {{ready}} se pueden añadir, {{needs}} requiere atención',
        joinedNone: '{{name}} se unió · inicia sesión para añadir sus modelos',
      },
      defaults: {
        title: 'Añadir con la configuración predeterminada',
        later: 'Cámbiala más tarde en la configuración del agente',
        labels: {
          name: 'Nombre',
          goodAt: 'Puntos fuertes',
          effort: 'Nivel de razonamiento',
          audience: 'Quién puede chatear',
          actionScope: 'Permisos de acción',
          webSearch: 'Búsqueda web',
          permission: 'Permisos',
          where: 'Dónde se ejecuta',
          state: 'Estado',
        },
        chat: {
          name: '«Servicio · Modelo», como DeepSeek · DeepSeek V4 Pro',
          goodAt: 'La sugerencia, o vacío si no hay ninguna',
          effort: 'Predeterminado del modelo',
          audience: 'Todos los miembros',
          actionScope: 'Seguir al usuario actual (solo acciones de negocio)',
          webSearch: 'Activada en los modelos que pueden buscar en la web',
          state: 'Habilitado de inmediato',
        },
        coding: {
          name: '«Herramienta · Modelo», como Claude · Sonnet 5.5',
          goodAt: 'La sugerencia, o vacío si no hay ninguna',
          permission: 'Editar código',
          effort: 'Predeterminado del modelo',
          where: 'Cualquier entorno de ejecución disponible',
          audience: 'Todos los miembros',
          actionScope: 'Seguir al usuario actual (solo acciones de negocio)',
          state: 'Habilitado de inmediato',
        },
      },
      hint: 'Marca modelos: cada uno se convierte en un agente.',
      hintNoService: 'Añade primero un servicio de modelos',
      hintNoRuntime: 'Conecta primero un entorno de ejecución',
      selected_one: '{{count}} seleccionado',
      selected_other: '{{count}} seleccionados',
      selected_many: '{{count}} seleccionados',
      submit: 'Añadir',
      submitCount_one: 'Añadir {{count}}',
      submitCount_other: 'Añadir {{count}}',
      submitCount_many: 'Añadir {{count}}',
      done_one: 'Se añadió {{count}} agente.',
      done_other: 'Se añadieron {{count}} agentes.',
      done_many: 'Se añadieron {{count}} agentes.',
      goChat: 'Chatear ahora',
      partial: 'Se añadieron {{succeeded}}; {{failed}} no se pudieron añadir.',
      selectedEnable:
        '{{count}} seleccionados: activar {{enable}} desactivados',
      selectedMixed:
        '{{count}} seleccionados: {{create}} nuevos, activar {{enable}} desactivados',
      submitEnable: 'Activar {{count}}',
      submitMixed: 'Añadir {{create}}, activar {{enable}}',
      doneEnable_one: 'Se activó {{count}} agente.',
      doneEnable_other: 'Se activaron {{count}} agentes.',
      doneEnable_many: 'Se activaron {{count}} agentes.',
      doneMixed: 'Se añadieron {{create}} y se activaron {{enable}} agentes.',
      serviceManageRequired:
        'Añadir un modelo que el servicio aún no ofrece requiere permiso para gestionar los servicios de modelos.',
    },
    menu: {
      label: 'Acciones',
      actionsFor: 'Acciones para {{name}}',
      enable: 'Activar',
      disable: 'Desactivar',
      enabled: 'Se activó {{name}}',
      disabled: 'Se desactivó {{name}}',
      statusHint:
        'También puedes activar o desactivar este agente desde su menú en la lista.',
    },
    settings: {
      name: 'Nombre',
      capabilities: 'Capacidades',
      webSearch: 'Búsqueda web',
      webSearchHint: 'Puede buscar en la web al responder',
      webSearchUnsupported: 'Este modelo no puede buscar en la web',
      sandbox: 'Sandbox',
      sandboxHint:
        'Siempre activado: ejecuta scripts y procesa archivos en un entorno aislado, con las habilidades predeterminadas.',
      permission: 'Permisos',
      permissions: {
        plan: 'Leer y planificar',
        acceptEdits: 'Editar código',
        bypass: 'Sin restricciones',
      },
      permissionHints: {
        plan: '«Leer y planificar»: lee el código y planifica; no modifica archivos.',
        acceptEdits:
          '«Editar código»: modifica archivos del directorio de trabajo; los comandos siguen la política local del entorno.',
        bypass:
          '«Sin restricciones»: ejecuta cualquier comando sin preguntar, dentro de la política local del entorno.',
      },
      actionsNote:
        'Las acciones de negocio siguen los permisos de quien conversa en',
      rolesLink: 'Roles y permisos',
      skillsNote: '; las habilidades son las globales',
      skillsLink: 'habilidades predeterminadas',
      delete: 'Eliminar',
      deleteTitle: '¿Eliminar {{name}}?',
      deleteDescription:
        'Esta acción es irreversible. Puedes volver a añadir el modelo desde Añadir agente. Si solo quieres dejar de usarlo temporalmente, desactívalo.',
      deleted: '{{name}} eliminado',
      nameRequired: 'Introduce un nombre.',
    },
    teamDefault: {
      label: 'Agente predeterminado del equipo',
      none: 'Ninguno (el primer Chat Agent disponible)',
      hint: 'Las conversaciones nuevas usan este agente si no hay una selección actual o recordada ni un agente predeterminado personal. Debe estar habilitado y todos los miembros deben poder chatear con él.',
      saved: 'Se ha guardado el agente predeterminado del equipo',
      badge: 'Predeterminado del equipo',
      stale: 'Ya no cumple los requisitos',
      loadFailed: 'No se pudo cargar el Agent predeterminado del equipo',
    },
    clearFilters: 'Borrar filtros',
    emptyDescription:
      'Añade un Chat Agent desde un servicio de modelos, o un Coding Agent desde una herramienta de código que informe un entorno de ejecución.',
    emptyReadOnly:
      'Todavía no se ha añadido ningún agente. Pide a un administrador que añada uno.',
    noMatch: 'Ningún agente coincide con la búsqueda o los filtros.',
  },
  agentSkills: {
    title: 'Habilidades',
    description:
      'Manuales que el Agent lee cuando una tarea coincide con su descripción. Colocado en su directorio de trabajo antes de cada ejecución.',
    manage: 'Administrar habilidades',
    placeholder: 'Seleccionar habilidades',
    empty: 'Aún no tengo habilidades.',
    save: 'Guardar habilidades',
    descriptionOnline:
      'Manuales que el Agent lee cuando una tarea coincide con su descripción, en un entorno limitado de solo lectura en el servidor.',
  },
  brief: {
    preview: 'Vista previa del mensaje completo',
    previewTitle: 'Vista previa del mensaje completo',
    previewDescription:
      '¡Menuda tirada de este Agent se enviaría ahora, sobre un tema inventado! No hay nada en cola.',
    scenario: 'Escenario',
    sample:
      'Sobre un tema inventado: {{subject}}. Los valores marcados [muestra] están compuestos.',
    previewFailed: 'No se pudo representar el mensaje completo.',
    system: 'Aviso del sistema',
    showAs: 'Mostrar como',
    rendered: 'Renderizado',
    raw: 'Sin procesar',
    platform:
      'Reglas de la plataforma y tarea · unos {{size}} caracteres (en inglés)',
    platformNote:
      'Las reglas de la plataforma se envían en inglés; el Agent aún responde en su idioma.',
    agentPrompt: 'Aviso del agente (escrito por usted)',
    noAgentPrompt: 'Este Agent no tiene aviso propio.',
    firstMessage: 'Primer mensaje',
    empty: 'Vacío',
    previewPlaceholders:
      'Las notas entre corchetes sobre el entorno de ejecución son completadas por el entorno de ejecución que lo ejecuta: sus directorios de trabajo y las indicaciones de inicialización de los directorios que acaba de preparar.',
    placeholders:
      'Los marcadores de posición {{runner.…}} son completados por el entorno de ejecución que lo ejecuta: sus directorios de trabajo y las indicaciones de inicialización de los directorios que acaba de preparar.',
    layers: {
      system: 'Reglas',
      task: 'Tarea',
      context: 'Contexto',
      agent: 'Mensaje del agente',
      turn: 'Primer turno',
    },
  },
  envVars: {
    title: 'Variables de entorno',
    description:
      'Pasado a la herramienta de codificación en cada ejecución y enmascarado en los registros de ejecución; Los valores no se muestran nuevamente después de guardarlos. Cualquiera que utilice un Agent compartido puede recibir estos valores en su propia computadora; marque los secretos de alto riesgo como "Solo entornos de ejecución de equipo".',
    add: 'Añadir variable',
    addTitle: 'Añadir variable de entorno',
    editTitle: 'Reemplazar {{name}}',
    writeOnly: 'El valor se almacena cifrado y reemplaza el valor anterior.',
    name: 'Nombre',
    nameHint: 'Letras mayúsculas, dígitos y guiones bajos.',
    value: 'Valor',
    valueTooLong: 'El valor es mayor que 8 KB.',
    keepValueHint: 'Déjelo vacío para mantener el valor actual.',
    teamRunnersOnly: 'Solo entornos de ejecución en equipo',
    teamRunnersOnlyHint:
      'Sin él, una ejecución envía el valor al entorno de ejecución que lo toma, incluido el entorno de ejecución personal de cualquiera que pueda usar el Agent. Con él, solo el entorno de ejecución del equipo realiza ejecuciones que obtienen esta variable.',
    teamRunnersOnlyBadge: 'Solo entornos de ejecución en equipo',
    fromRunner: 'Tomar del entorno de ejecución',
    fromRunnerHint:
      'Aquí no se guarda ningún valor: el entorno de ejecución que realiza una ejecución lo proporciona desde su propia máquina, configurado allí con {{command}} o pasado con `--pass-env`. Un entorno de ejecución que no lo proporciona falla en la ejecución antes de comenzar.',
    fromRunnerBadge: 'Desde el entorno de ejecución',
    valueRequired:
      'Ingrese un valor o continúe tomándolo del entorno de ejecución.',
    empty: 'Sin variables de entorno.',
    scope: 'Ámbito',
    updated: 'Actualizado',
    actionsHead: 'Acciones',
    edit: 'Reemplazar valor',
    actions: 'Acciones para {{name}}',
    accessLog: 'Registro de acceso',
    accessLogAll: 'Ver el registro de acceso completo',
    accessLogOf: 'Registro de acceso de {{name}}',
    accessLogDescription:
      'Quién vio, configuró o eliminó las variables y cuándo, y qué ejecuciones las recibieron.',
    delete: 'Eliminar',
    deleteTitle: '¿Eliminar {{name}}?',
    deleteDescription:
      'Las ejecuciones posteriores a esto ya no reciben la variable.',
    deleteConfirm: 'Eliminar',
    deleted: 'Eliminado {{name}}.',
    saved: 'Guardado {{name}}.',
    updatedBy: '{{name}} · {{time}}',
    reveal: 'Revelar valores',
    revealTitle: '¿Revelar los valores?',
    revealAudit:
      'La revelación queda registrada en el registro de acceso con su nombre y la hora.',
    revealedTitle: 'Valores variables',
    revealedNote:
      'Esta revelación quedó registrada. Ciérralo cuando hayas terminado.',
    runner: 'Tiempo de ejecución {{id}}',
    auditsEmpty: 'Aún no se ha registrado nada.',
    auditAction: {
      reveal: 'revelado',
      set: 'establecido',
      delete: 'eliminado',
      deliver: 'recibido para una ejecución',
    },
    nameProblems: {
      required: 'Ingrese un nombre.',
      pattern:
        'Utilice únicamente letras mayúsculas, dígitos y guiones bajos, sin comenzar con un dígito.',
      reserved: 'Este nombre está reservado.',
      duplicate: 'Existe una variable con este nombre; edítelo en su lugar.',
    },
  },
  scopeVariables: {
    title: 'Variables y secretos',
    description:
      'Se aplican a todos los agentes que trabajan aquí. Tienen prioridad las variables del directorio de trabajo y, por encima de estas, las del agente.',
  },
  scopes: { workdir: 'Directorio de trabajo' },
  subjects: { conversation: 'Conversación', consultation: 'Consulta' },
  usage: {
    refreshFailed:
      'No se pudo actualizar el uso. Las cifras de abajo son de la última carga correcta.',
    legacyChat: {
      title: 'Conversaciones de Chat anteriores a la actualización',
      description:
        'Registradas antes de que las conversaciones de Chat Agent se contaran con las ejecuciones de arriba, por lo que solo se leen por fecha y modelo, sin agente, persona ni conversación.',
      turns: 'Turnos',
      origins: {
        panel: 'Panel de chat',
        scope: 'Asistente de la aplicación',
        entry: 'Otra entrada',
      },
    },
    export: {
      label: 'Exportar',
      csv: 'CSV',
      json: 'JSON',
      durationMs: 'Duración (ms)',
      reasoning: 'Razonamiento',
    },
    kpi: {
      label: 'Cifras clave',
      cost: 'Coste estimado',
      coverage: '{{priced}} de {{total}} ejecuciones con precio',
      runs: 'Ejecuciones y turnos',
      duration: 'Tiempo de trabajo {{duration}}',
      tokens: 'Tokens',
      cacheHit: 'Aciertos de caché {{rate}}',
      other: 'Otro uso de modelos',
      calls: 'Llamadas: {{count}}',
    },
    agentDeleted: 'Eliminado',
    builtinChat: 'Chat sin agente',
    otherUse: {
      refreshFailed:
        'No se pudo actualizar el otro uso de modelos. Las cifras de abajo son de la última carga correcta.',
      sources: {
        knowledgeIndexing: 'Indexación de la base de conocimiento',
        knowledgeSearch: 'Búsqueda en la base de conocimiento',
        webSearch: 'Búsqueda web',
      },
      unpricedNote:
        'Algunos de estos modelos aún no tienen precio, por lo que su coste aparece como «—».',
      loadFailed: 'No se pudo cargar el otro uso de modelos',
      title: 'Otro uso del modelo',
      description:
        'Las llamadas a modelos que hace la propia aplicación fuera de los agentes, como indexar y buscar en la base de conocimiento.',
      purpose: 'Uso',
      source: 'Preguntado por',
      model: 'Modelo',
      calls: 'Llamadas',
      units: 'Artículos',
      purposes: {
        embedding: 'Incrustaciones',
        rerank: 'Reclasificación',
        text: 'Generación de texto',
      },
    },
    title: 'Uso',
    description:
      'Lo que usaron las conversaciones de Chat Agent y las ejecuciones de Coding Agent, y su coste con los precios actuales de los modelos.',
    loadFailed: 'No se pudo cargar el uso',
    groupBy: 'Agrupar por',
    groupByValue: 'Grupo por {{group}}',
    empty: 'No hay uso en este periodo',
    emptyHint: 'Elige un periodo más largo para ver el uso anterior.',
    noMatch: 'Ningún uso de este periodo coincide con los filtros.',
    total: 'Total',
    noGroup: 'Ninguno',
    unknown: 'Desconocido',
    onlineTool: 'Chat Agent (servicio de modelos)',
    setPrices: 'Configurar precios',
    chart: {
      title: 'Tendencia diaria',
      loadFailed: 'No se pudo cargar el gráfico',
      metric: 'Mostrar',
      cost: 'Costo',
      tokens: 'Fichas',
      total: 'Total',
      other: 'Otro',
    },
    pricedNote:
      'El costo cubre {{priced}} de las ejecuciones {{total}}; Estos modelos aún no tienen precio: {{models}}.',
    filters: {
      reset: 'Restablecer filtros',
      allTypes: 'Todos los tipos de agente',
      agentType: 'Tipo de agente',
      allGroups: 'Todos: {{group}}',
      agent: 'Agente',
      allAgents: 'Todos los agentes',
      person: 'Despertado por',
      allPeople: 'Todos',
      range: 'Rango de fechas',
      presets: 'Rangos rápidos',
    },
    presets: {
      last7: 'Últimos 7 días',
      last30: 'Últimos 30 días',
      thisMonth: 'Este mes',
      lastMonth: 'El mes pasado',
      last90: 'Últimos 90 días',
    },
    groups: {
      agent: 'Agente',
      person: 'Despertado por',
      group: 'Grupo',
      subject: 'Asunto',
      day: 'Día',
      model: 'Modelo',
      tool: 'Origen',
      type: 'Tipo de agente',
    },
    columns: {
      runs: 'Ejecuciones',
      duration: 'Duración',
      input: 'Entrada',
      output: 'Salida',
      cacheRead: 'Lectura de caché',
      cacheWrite: 'Escritura en caché',
      cost: 'Costo estimado',
    },
    tabs: { usage: 'Uso', prices: 'Precios' },
  },
  defaultSkills: {
    title: 'Habilidades predeterminadas',
    description:
      'Todos los agentes que trabajan aquí también adquieren estas habilidades.',
    save: 'Guardar habilidades',
    saved: 'Habilidades predeterminadas guardadas.',
  },
  runs: {
    title: 'Registro de ejecución',
    empty: 'Aún no hay ejecuciones.',
    loadFailed: 'No se puede cargar el registro de ejecución',
    unknownAgent: 'Agente',
    attempt: 'intento {{attempt}} de {{max}}',
    viewTranscript: 'Ver transcripción',
    transcriptTitle: 'Transcripción de la ejecución',
    viewAll: 'Ver todo {{count}}',
    allTitle: 'Todas las ejecuciones ({{count}})',
    filters: {
      agent: 'Agente',
      status: 'Estado',
      allAgents: 'Todos los agentes',
      allStatuses: 'Todos los estados',
    },
    noMatch: 'Ninguna ejecución coincide con estos filtros.',
    cancel: 'Detener',
    stopping: 'Deteniendo…',
    cancelTitle: '¿Detener esta ejecución?',
    cancelDescription: 'Se detendrá {{name}}. Lo que ya cambió se queda.',
    cancelRequested: 'Parada solicitada',
    retry: 'Reintentar',
    retried: 'Ejecución puesta de nuevo en cola',
    viewBrief: 'Ver aviso completo',
    briefTitle: 'Mensaje completo',
    briefDescription:
      'Las instrucciones que recibió el agente la última vez que se asumió esta ejecución.',
    briefOf: 'Intento {{attempt}}, reivindicado {{time}}',
    briefUnavailable:
      'No hay ningún mensaje completo disponible para esta ejecución.',
    processDataCleared:
      'Los datos del proceso de ejecución se borraron según la política de retención.',
    briefFailed: 'No se pudo cargar el mensaje completo',
    workspaceReset: {
      button: 'Limpiar directorio de trabajo',
      title: '¿Limpiar el directorio de trabajo?',
      description:
        'La siguiente ejecución comienza desde una nueva verificación y recibe nuevamente las indicaciones de inicialización. Los cambios que no se implementaron se pierden en ese entorno de ejecución. Un directorio utilizado en su lugar nunca se elimina.',
      confirm: 'Limpiar',
      done: 'La siguiente ejecución comienza desde una nueva compra.',
    },
    stateChanged:
      'La ejecución cambió de estado. El registro ha sido actualizado.',
    status: {
      queued: 'En cola',
      dispatched: 'Despachado',
      running: 'En ejecución',
      completed: 'Turno finalizado',
      failed: 'Error',
      cancelled: 'Cancelado',
      cancelling: 'Deteniendo',
    },
    trigger: {
      retry: 'Reintentar',
      message: 'Mensaje',
      consultation: 'Consulta',
    },
    activity: {
      queued: '{{name}} estaba en cola',
      dispatched: '{{name}} está iniciando',
      running: '{{name}} comenzó a funcionar',
      completed: '{{name}} finalizó su turno',
      failed: 'Error en {{name}}',
      cancelled: '{{name}} fue detenido',
    },
    live: {
      working: '{{name}} está funcionando',
      workingFor: '{{name}} está funcionando · {{minutes}} mín.',
      queued: '{{name}} está en cola',
    },
  },
  transcript: {
    title: 'Transcripción de la ejecución',
    notFound: 'Esta ejecución no existe.',
    waiting: 'Esperando que el Agent inicie…',
    empty: 'Esta ejecución no registró eventos.',
    fetchFailed: 'No se pueden recuperar nuevos eventos. Reintentando…',
    expand: 'Mostrar todo',
    truncated:
      'Brevemente: el texto completo era demasiado largo para conservarlo.',
    summary_one: 'Creado {{created}} · Evento {{count}}',
    summary_other: 'Eventos {{created}} · {{count}} creados',
    took: 'tomó {{duration}}',
    pendingInputs_one: 'Comentario {{count}} esperando al Agent',
    pendingInputs_other: 'Comentarios de {{count}} esperando al Agent',
    inputDelivered_one: 'Entregado al agente',
    inputDelivered_other: '{{count}} entradas entregadas al agente',
    tokens: 'Tokens {{input}} adentro, {{output}} afuera',
    kinds: {
      text: 'Agente',
      thinking: 'Pensando',
      toolUse: 'Herramienta',
      toolResult: 'Resultado',
      allowed: 'Permitido',
      denied: 'Denegado',
      input: 'Entrada',
      checkout: 'Checkout',
      status: 'Estado',
      error: 'Error',
      usage: 'Uso',
    },
    summary_many: 'Eventos {{created}} · {{count}} creados',
    pendingInputs_many: 'Comentarios de {{count}} esperando al agente',
    inputDelivered_many: '{{count}} entradas entregadas al agente',
  },
  failures: {
    runnerUpgrade:
      'Interrumpido por actualización de la máquina de ejecución; la ejecución continuará.',
    runnerDiskFull: 'La máquina de ejecución se quedó sin espacio en disco.',
    runnerOfflineBeforeStart:
      'El entorno de ejecución se desconectó antes de iniciar la ejecución.',
    runnerOffline: 'El entorno de ejecución se desconectó.',
    leaseExpired: 'El entorno de ejecución dejó de informar.',
    startTimeout: 'El entorno de ejecución no inició la ejecución a tiempo.',
    cancelled: 'Cancelado.',
    idleTimeout: 'El Agent dejó de avanzar.',
    setupFailed: 'No se pudo preparar la ejecución.',
    cliUnavailable:
      'El entorno de ejecución no pudo instalar la CLI de la aplicación.',
    workspaceBusy:
      'El directorio de trabajo está ocupado; esperando otro intento.',
    checkoutFailed: 'Falló la verificación del repositorio.',
    toolAuth:
      'La herramienta de codificación no está registrada en el entorno de ejecución.',
    toolQuota: 'La herramienta de codificación se quedó sin cuota.',
    sessionUnavailable:
      'No se pudo reanudar la sesión original de la herramienta de programación.',
    toolRateLimit:
      'La herramienta de codificación tenía una velocidad limitada.',
    toolNetwork: 'La herramienta de codificación no pudo alcanzar su servicio.',
    toolProcess: 'La herramienta de codificación se cerró inesperadamente.',
    contextOverflow: 'La conversación supera el límite de contexto del modelo.',
    delegatedQueueTimeout: 'Tiempo de espera de cola de delegación; retirado',
    queuedExpired: 'Ningún entorno de ejecución tomó la ejecución a tiempo.',
    modelUnavailable: 'El modelo del Agent no está disponible.',
    stepLimit:
      'El Agent llamó a las herramientas demasiadas veces sin responder.',
    policyRefused:
      'Ninguna política de entorno de ejecución le permite realizar este trabajo.',
    prepareNetwork:
      'El entorno de ejecución no pudo alcanzar el host del repositorio mientras preparaba la ejecución.',
    repoAccessUnavailable:
      'El acceso al repositorio no está disponible temporalmente.',
    repoAccessDenied:
      'La aplicación no emitirá una credencial para uno de los repositorios de la ejecución.',
    unknown: 'La ejecución falló.',
  },
  runtimes: {
    pathHint:
      'El runner busca las herramientas de programación con su propio PATH. En un terminal donde funcione which codex / which claude, vuelve a ejecutar nocobase-runner service install y reinicia el servicio (o vuelve a ejecutar nocobase-runner start) para que obtenga el PATH correcto.',
    quota: {
      ceilingReached: 'Umbral de cuota alcanzado',
      ceilingLabel: 'Pausar al',
      ceilingInput: 'Pausar nuevos trabajos de {{tool}} al porcentaje usado',
      ceilingSave: 'Aplicar',
      ceilingInvalid:
        'Introduce un porcentaje entero entre 1 y 100 o déjalo vacío.',
      ceilingPaused:
        'Una ventana alcanzó el límite; el nuevo trabajo afectado espera al reinicio o a un cambio del límite.',
      workspaceStatus: {
        active: 'El trabajo continúa',
        ended: 'Finalizado · limpieza permitida',
        checks: 'Finalizado · cheques pendientes',
        inUse: 'Retenido: en uso',
        changed: 'Retenido: reutilizado',
        trackedChanges: 'Retenido: archivos no confirmados',
        unpushed: 'Retenido: trabajo no enviado',
        missingEvidence: 'Retenido: se necesita verificación',
        gitFailed: 'Retenido: Falló la verificación de Git',
        runNotFound: 'Retenido: ejecución no encontrada',
        ownershipUnknown: 'Retenido: propietario no verificado',
        ambiguousSubject: 'Retenido: tarea ambigua',
        bindingUnavailable: 'Retenido: enlace no disponible',
        subjectUnknown: 'Retenido: tarea desconocida',
        unknown: 'Retenido: no verificado',
      },
      usageLimit: 'Límite de uso',
      shortReset: 'restablece {{time}}',
      shortUnknown: 'restablecer desconocido',
      automatic: 'Se borra solo durante el reinicio.',
      since: 'desde {{time}}',
      marks_one: 'Marca de cuota {{count}}',
      marks_other: 'Marcas de cuota {{count}}',
      queueHint:
        'Aún se puede seleccionar un Agent con cuota. El trabajo se pondrá en cola con la fecha límite de espera existente.',
      partial: 'Se ejecuta en {{available}} · {{blocked}} en cuota',
      workspaceSize: 'Tamaño del espacio de trabajo: {{value}}',
      providers_one: '{{count}} proveedor con la cuota agotada',
      providers_other: '{{count}} proveedores con la cuota agotada',
      models_one: '{{count}} modelo sin cuota',
      models_other: '{{count}} modelos sin cuota',
      models_many: '{{count}} modelos sin cuota',
      percent: '{{percent}}%',
      runColumns: {
        issue: 'Tarea / conversación',
        agent: 'Agente',
        status: 'Estado',
        started: 'Iniciado',
        duration: 'Duración',
      },
      filter: {
        all: 'Todo',
        active: 'Activo',
        retained: 'Retenido',
        ended: 'Finalizado',
      },
      columns: {
        directory: 'Directorio / tarea',
        type: 'Tipo',
        size: 'Tamaño',
        push: 'Estado de empuje',
        status: 'Estado',
        lastUsed: 'Último usado',
      },
      previous: 'Anterior',
      next: 'Siguiente',
      working: 'Trabajando',
      readOnly: 'Copia de solo lectura',
      clean: 'Limpiar',
      unpushed: 'Sin empujar',
      overview: 'Descripción general',
      workspaces: 'Espacios de trabajo',
      runs: 'Ejecuciones',
      title: 'Cuota',
      reached: 'Cuota alcanzada',
      unknown: 'Tiempo de reinicio desconocido',
      resets: 'Restablece {{time}}',
      near: 'Cerca del límite',
      clear: 'Borrar',
      clearMark: 'Borrar registros',
      confirmTitle: '¿Borrar los registros de cuota antiguos de {{target}}?',
      confirm:
        'Bórrelos solo después de confirmar que la cuota se ha restablecido. {{target}} vuelve a recibir trabajo de inmediato y la siguiente ejecución informa de nuevo del uso real.',
      observed: 'Último reportado {{time}}',
      usedPercent: '{{percent}}% usado',
      noUsage: 'Aún no hay datos de cuota',
      hint: 'Una marca se borra sola a la hora de reinicio conocida o cuando la herramienta vuelve a informar cuota disponible. Bórrela a mano solo después de confirmar que la cuota se ha restablecido. Sólo el propietario y los administradores del entorno de ejecución pueden borrar las marcas.',
      marks_many: 'Marcas de cuota {{count}}',
      providers_many: '{{count}} proveedores con la cuota agotada',
      ceilingSaved: '{{tool}} pausará nuevas ejecuciones al {{value}} % de uso',
      ceilingRemoved: '{{tool}} ya no pausa nuevas ejecuciones por uso',
    },
    workspaces: {
      paused:
        'El nuevo trabajo se pausa hasta que se recupere espacio en el disco. Las ejecuciones existentes continúan.',
      working: 'Tipo: Directorio de trabajo',
      readOnly: 'Tipo: Copia de sólo lectura',
      size: 'Tamaño: {{value}}',
      pushed: 'Estado de empuje: limpio, sin trabajo sin empujar',
      unpushed:
        'Estado de envío: Trabajo no confirmado, no enviado o no verificado',
      notApplicable: 'Estado de inserción: No aplicable',
      title: 'Diagnóstico del espacio de trabajo',
      low: 'Poco espacio en disco',
      previousLow: 'Último informe: poco espacio en disco',
      notReported:
        'Aún no se ha recibido ningún informe del espacio de trabajo',
      diskUnknown: 'No se pudo medir el espacio en disco',
      thresholdOff:
        'No se configuró ninguna advertencia de espacio libre mínimo',
      free: 'Espacio libre: {{value}}',
      threshold: 'Espacio libre mínimo: {{value}}',
      reportedAt: 'Último informe: {{time}}',
      stale:
        'Estas son lecturas anteriores; El espacio en disco actual no está confirmado.',
      empty: 'No hay directorios de trabajo en el último informe',
      ended: 'Finalizado',
      active: 'El trabajo continúa',
      unknown: 'No se puede confirmar si el trabajo finalizó',
      oldRunner:
        'Este entorno de ejecución no ha proporcionado razones de diagnóstico',
      noCleanup: 'No se ha recibido el resultado de la limpieza local',
      discardsUntracked: 'La limpieza descartará los archivos sin seguimiento',
      decision: {
        settled:
          'Trabajo finalizado; Se requieren controles de limpieza locales.',
        active: 'El trabajo continúa',
        runNotFound: 'No se puede confirmar: ejecución no encontrada',
        ownershipUnknown:
          'No se puede confirmar: no se pudo verificar la propiedad del entorno de ejecución',
        ambiguousSubject: 'No se puede confirmar: clave de asunto ambigua',
        bindingUnavailable:
          'No se puede confirmar: la aplicación no tiene enlace de espacio de trabajo',
        subjectUnknown:
          'No se puede confirmar: la aplicación no pudo resolver el tema',
      },
      cleanup: {
        allowed: 'Terminado; limpieza permitida',
        inUse: 'Retenido: el directorio está en uso',
        changed: 'Retenido: el directorio ha sido reutilizado',
        trackedChanges:
          'Retenido: los archivos rastreados tienen cambios no confirmados',
        unpushed:
          'Retenido: confirmaciones no enviadas u objetos de confirmación locales insuficientes',
        missingEvidence: 'Retenido: evidencia de confirmación insuficiente',
        gitFailed: 'Retenido: Falló la verificación de Git',
      },
    },
    title: 'Entornos de ejecución',
    description:
      'Gestiona los entornos de ejecución de los agentes y consulta las herramientas de programación disponibles en cada uno.',
    add: 'Añadir entorno de ejecución',
    loadFailed: 'No se pudieron cargar los entornos de ejecución',
    emptyTitle: 'Aún no hay entornos de ejecución conectados',
    emptyDescription:
      'Cuando se conecta un entorno de ejecución, los Coding Agents trabajan allí con sus herramientas de programación.',
    noneConnected: 'No hay ningún entorno de ejecución conectado.',
    revokedList_one: '{{count}} revocó el entorno de ejecución',
    revokedList_other: '{{count}} revocó entornos de ejecución',
    lastSeen: 'Visto por última vez {{time}}',
    activity: {
      online: 'En línea {{active}}/{{slots}}',
      busy: 'Ocupado {{active}}/{{slots}}',
      low_disk: 'Poco espacio en disco {{active}}/{{slots}}',
      offline: 'Sin conexión · {{time}}',
      offlineNever: 'Sin conexión',
    },
    toolUsage: {
      short: 'Ejecuciones {{used}}/{{limit}}',
      hint: 'Como máximo {{limit}} ejecuciones de {{tool}} a la vez; {{used}} en curso',
    },
    toolSlots: {
      label: 'Límites por herramienta de codificación',
      hint: 'Cuántas ejecuciones de cada herramienta de codificación se necesitan a la vez, como menos para una herramienta cuya suscripción permite menos sesiones. Deje uno vacío para limitarlo únicamente a las ejecuciones simultáneas.',
      none: 'Ninguno',
      invalid: 'Ingrese números enteros del 1 al 64, o déjelos vacíos.',
      inputLabel: 'Ejecuciones de {{tool}} a la vez',
      overTotal:
        'El límite de {{tools}} está por encima del máximo de ejecuciones simultáneas ({{slots}}): como máximo, {{slots}} se ejecuta a la vez.',
      noneChecked:
        'Marque una herramienta de codificación arriba para limitarla.',
    },
    modelDetection: {
      failed: 'No se pudieron detectar los modelos',
      timedOut: 'Se agotó el tiempo de detección de modelos',
      commandFailed: 'Falló el comando para listar los modelos',
      invalidResponse: 'La respuesta de la lista de modelos no es válida',
    },
    toolTable: {
      tool: 'Herramienta',
      enabled: 'En',
      state: 'Estado',
      limit: 'De inmediato',
      active: 'En ejecución',
    },
    policy: {
      title: 'Política local',
      description:
        'Lo que el propietario del entorno de ejecución le permite tomar, según informó. Se cambia en la máquina, no aquí.',
      none: 'No hay política local: acepta cualquier trabajo para el que esté registrado.',
      any: 'Cualquiera',
      nothing: 'Ninguno',
      agents: 'Agentes',
      subjects: 'Sujetos',
      repos: 'Repositorios',
    },
    variables: {
      title: 'Variables de esta máquina',
      description:
        'Las variables que proporciona a las ejecuciones que las toman del entorno de ejecución, por nombre; Los valores permanecen en la máquina. Configure uno allí con `nocobase-runner env set NAME` o páselo con `--pass-env NAME`.',
      none: 'Ninguno: una ejecución que toma una variable del entorno de ejecución falla aquí antes de comenzar.',
      unknown:
        'No informado: su entorno de ejecución es más antiguo que esta característica. Actualiza el entorno de ejecución para verlos.',
    },
    jobs: {
      allow: 'Permitir trabajos de construcción',
      hint: 'Compilaciones y otros pasos que configura esta aplicación, ejecutados sin un modelo. Este entorno de ejecución informa: {{kinds}}.',
      unsupported:
        'El entorno de ejecución de este entorno de ejecución no acepta trabajos. Actualice el entorno de ejecución para activar esto.',
    },
    noTools: 'No se encontró ninguna herramienta de codificación',
    actionsFor: 'Acciones para {{name}}',
    columns: {
      name: 'Nombre',
      status: 'Estado',
      tools: 'Herramientas',
      sharing: 'Compartir',
      version: 'Ejecutor',
      lastSeen: 'Visto por última vez',
      slots: 'Máximo de ejecuciones simultáneas',
    },
    detail: {
      general: 'Generales',
      tools: 'Herramientas',
      toolsDescription:
        'Las herramientas de codificación que informó. Aquí no se envía trabajo para una herramienta que está apagada, o cuya cuota está agotada. Los interruptores y límites se guardan con "Guardar".',
      version: 'Ejecutor {{version}}',
      runs: 'Ejecuciones recientes',
      runsEmpty: 'Aún no hay ejecuciones.',
      runsTotal: '{{count}} ejecuciones',
      runsPagination: 'Paginación del historial',
      runsPrevious: 'Anterior',
      runsNext: 'Siguiente',
      runsPage: 'Página {{page}} de {{pageCount}}',
      runsFailed: 'No se pudieron cargar sus ejecuciones.',
      readOnly: 'Sólo su propietario puede cambiarlo.',
      owner: 'Propietario {{name}}',
    },
    status: {
      updatePending: 'Ejecutor esperando actualización',
      pruning: 'Ejecutor limpiando tienda compartida',
      online: 'En línea',
      offline: 'Sin conexión',
      revoked: 'Revocado',
      upgrade_required: 'Actualización requerida',
    },
    upgradeRequired: {
      title: 'Este entorno de ejecución necesita una actualización',
      older:
        'Su entorno de ejecución {{version}} habla el protocolo de Agent {{protocol}}; esta aplicación necesita el protocolo {{required}}. Permanece conectado pero no ejecuta nada hasta que se actualiza.',
      newer:
        'Su entorno de ejecución {{version}} habla el protocolo de Agent {{protocol}}, más nuevo que esta aplicación (protocolo {{required}}). Permanece conectado pero no ejecuta nada hasta que ejecuta un entorno de ejecución al que sirve esta aplicación.',
      latest:
        'Esta aplicación sirve al entorno de ejecución {{latest}}. Ejecute esto en su host para actualizarlo:',
      noLatest:
        'Instale un entorno de ejecución que hable el protocolo {{required}} o ejecútelo en su host para actualizarlo:',
      reinstall:
        'Su entorno de ejecución no dice cómo fue instalado. Instálelo nuevamente en su host con el comando de Añadir entorno de ejecución.',
    },
    tool: {
      checking: 'Esperando detección',
      failed: 'Error de detección',
      redetect: 'Detectar de nuevo',
      notProvided: 'No proporcionado',
      signedIn: 'Iniciado sesión',
      signedOut: 'No iniciado sesión',
      notInstalled: 'No instalado',
      off: 'Desactivado',
      offHint:
        'Desactivado: el trabajo para esta herramienta no se envía a este entorno de ejecución.',
      enableLabel: 'Ejecute {{tool}} en {{name}}',
      version: 'Versión {{version}}',
      redetectRequested:
        'Se pidió a {{name}} que vuelva a detectar sus herramientas de código',
    },
    trust: {
      isolationHint:
        'Tanto en entornos de ejecución personales como compartidos, ejecuta el runner en una máquina virtual o un entorno aislado: los agentes tienen acceso total y el runner no es un sandbox.',
      label: 'Para quién funciona',
      team: 'Equipo',
      teamHint:
        'Las ejecuciones son las que inicia cualquier miembro del equipo, con sus variables y secretos. Para servidores compartidos y máquinas virtuales.',
      ownerOnly: 'Personales',
      ownerOnlyHint:
        'Ejecuta sólo el trabajo que inicia. El valor predeterminado para un entorno de ejecución que añada.',
      personalOnly:
        'Este entorno de ejecución será personal: ejecuta sólo el trabajo que usted inicia. Puedes compartirlo con el equipo más tarde.',
    },
    share: {
      title: '¿Compartir {{name}} con el equipo?',
      description:
        'Las ejecuciones de otras personas se ejecutarán en este entorno de ejecución, con sus variables y secretos, y podrán leer lo que contiene. Compártelo sólo si te parece bien.',
      confirm: 'Compartir con el equipo',
    },
    edit: {
      button: 'Editar',
      title: 'Editar {{name}}',
      name: 'Nombre',
      nameRequired: 'Ingrese un nombre.',
      slotsHint: 'Cuántas ejecuciones toma el entorno de ejecución a la vez.',
      slotsInvalid: 'Ingrese un número entero del 1 al 64.',
      saved: 'Guardado {{name}}',
    },
    upgrade: {
      show: 'Versión {{version}}: hay un entorno de ejecución más nuevo disponible',
      available: 'Actualización disponible',
      badge: 'Actualizable',
      latest: 'Actual',
      installed: 'Versión {{version}}',
      title: 'Un entorno de ejecución más nuevo para {{name}}',
      description:
        'Instalado {{version}}, esta aplicación sirve para {{latest}}.',
      hint: 'Se actualiza solo una vez que no se está ejecutando ningún Agent. Para actualizarlo ahora, ejecútelo en su host.',
    },
    revoke: {
      title: '¿Revocar la credencial de {{name}}?',
      description:
        'Su entorno de ejecución se detiene en su siguiente solicitud y sus ejecuciones regresan a la cola. Para volver a conectarlo, añada nuevamente el entorno de ejecución.',
      confirm: 'Revocar',
      done: 'Revocada la credencial de {{name}}',
    },
    delete: {
      title: '¿Eliminar {{name}}?',
      description:
        'El entorno de ejecución revocado se elimina de la lista. Sus ejecuciones pasadas permanecen.',
      confirm: 'Eliminar',
      done: 'Eliminado {{name}}',
    },
    revokedList_many: '{{count}} revocó entornos de ejecución',
    filters: {
      allSharing: 'Cualquier alcance de uso',
      allStatuses: 'Cualquier estado',
      allTools: 'Cualquier herramienta de código',
      clear: 'Borrar filtros',
      sharing: 'Alcance de uso',
      status: 'Estado',
      tool: 'Herramienta de código',
    },
    noMatch:
      'Ningún entorno de ejecución coincide con la búsqueda o los filtros.',
    search: 'Buscar por nombre, máquina o propietario',
  },
  connect: {
    manual: 'O instálalo tú mismo',
    promptTitle: 'Deja que un Agent lo configure',
    promptCopy: 'Copiar la instrucción para el Agent',
    promptShow: 'Ver la instrucción',
    promptHide: 'Ocultar la instrucción',
    promptHint:
      'Copia esta instrucción a un Agent (Claude Code, Codex y similares) en la máquina de destino y realizará por ti los pasos siguientes. Contiene una credencial de un solo uso: dásela solo a ese Agent.',
    windowsPowerShell:
      '1. Instala WSL: ejecútalo en PowerShell y reinicia Windows:',
    windowsUbuntu:
      '2. Abre Ubuntu y ejecuta el comando de Linux de abajo. Instala Node.js y las herramientas de programación dentro de WSL Ubuntu.',
    windowsNetwork:
      'Si WSL no puede acceder a internet, activa la red en modo espejo en WSL.',
    promptWindows:
      'PRIMERO, determina si te ejecutas dentro de WSL Ubuntu. Si NO estás en WSL Ubuntu, DETENTE: no ejecutes ningún comando de instalación ni de registro. Dile al usuario que ejecute wsl --install en PowerShell, reinicie Windows, abra el Agent dentro de WSL Ubuntu y vuelva a ejecutar esta instrucción. Continúa con los pasos siguientes SOLO dentro de WSL Ubuntu. Instala tanto Node.js como las herramientas de programación dentro de WSL. Si WSL no puede acceder a internet, activa la red en modo espejo.\n\n',
    promptBody:
      'Configura esta máquina como entorno de ejecución de NocoBase. Usa una máquina virtual o un entorno aislado: los agentes tienen acceso total y el runner no es un sandbox.\n\nComprueba que hay Node.js 24 o posterior y que estas herramientas de programación están instaladas y con sesión iniciada: {{tools}}. Usa sus métodos de instalación oficiales, no paquetes snap.\n\nEjecuta este comando de registro de un solo uso para instalar el runner y la CLI de la aplicación, registrarlo e instalar su servicio en segundo plano:\n{{command}}\n\nResuelve los problemas habituales de configuración: asegúrate de que el PATH del servicio contiene las herramientas de programación (comprueba which codex / which claude en el terminal de instalación y vuelve a ejecutar nocobase-runner service install y reinicia el servicio); configura el proxy necesario para las descargas y para el servicio; resuelve los permisos de instalación global de npm con un prefijo propiedad del usuario o un gestor de versiones de Node, sin sudo npm install.\n\nTermina con nocobase-runner status y confirma la conexión y las herramientas de programación. Indícame los pasos de inicio de sesión o de red que queden por hacer. Trata la credencial de registro como un secreto y no la incluyas en tu informe.',
    title: 'Añadir entorno de ejecución',
    description:
      'Ejecute el siguiente comando en un host que tenga una herramienta de codificación instalada: un servidor, una máquina virtual o su propio dispositivo. Los agentes se ejecutan allí con acceso completo, como el usuario que ejecuta el entorno de ejecución, y pueden leer y cambiar cualquier cosa que el usuario pueda, incluidas las claves SSH y otras credenciales. El entorno de ejecución no es un límite de seguridad: ejecútelo como un usuario dedicado, en un contenedor o en una VM.',
    createCredential: 'Generar comando de instalación',
    advanced: 'Avanzado: límites por herramienta de codificación',
    run: 'Ejecute esto en ese host. Descarga el entorno de ejecución (nocobase-runner) y la CLI de esta aplicación desde esta aplicación, registra el entorno de ejecución y lo inicia al iniciar sesión:',
    nodeRequired:
      'El host necesita Node.js 24 o posterior (verifique con node --version). El comando se detiene y dice cómo instalarlo cuando falta.',
    installed: '¿Ya tienes instalado nocobase-runner? Regístrelo en su lugar:',
    tokenOnce:
      'El comando lleva una credencial de un solo uso para un entorno de ejecución "{{trust}}". Funciona una vez, hasta {{time}}.',
    after:
      'En cuestión de segundos, el entorno de ejecución aparece en la lista, con cada herramienta de codificación que encontró...',
    tokenTools: 'Herramientas de codificación: {{tools}}.',
    tools: 'Herramientas de codificación',
    toolsHint:
      'Este entorno de ejecución se ofrece para funcionar solo para las herramientas marcadas. Puede cambiarlo en la página Runtimes en cualquier momento.',
    toolsRequired: 'Elija al menos una herramienta de codificación.',
    slots: 'Máximo de ejecuciones simultáneas',
    slotsHint:
      'Cuántas ejecuciones toma el entorno de ejecución a la vez. Puede cambiarlo en la página Runtimes en cualquier momento.',
    tokenSlots: 'Ejecuciones simultáneas máximas: {{slots}}.',
    tokenToolSlots: 'Por herramienta de codificación: {{limits}}.',
    connected: '{{name}} está conectado.',
    done: 'Hecho',
    system: { macos: 'macOS', linux: 'Linux', windows: 'Windows' },
  },
  chat: {
    clamp: { more: 'Mostrar más', less: 'Mostrar menos' },
    options: {
      title: 'Opciones de la conversación',
      summary: 'Opciones de la conversación: {{summary}}',
      effort: 'Nivel de razonamiento',
      effortValue: 'Nivel de razonamiento: {{level}}',
      providerDefault: 'Predeterminado del proveedor',
      agentDefault: 'Predeterminado',
      defaultEffort: 'Predeterminado',
      runner: 'Entorno de ejecución',
      runnerValue: 'Entorno de ejecución: {{name}}',
      chooseRunner: 'Elegir un entorno de ejecución',
      online: '{{n}} en línea',
      auto: 'Automático',
      autoHint: 'Según tu preferencia',
      team: 'Equipo',
      personal: 'Personal',
      noOtherRunner: 'No hay otro entorno de ejecución disponible',
      switchTitle: '¿Cambiar el entorno de ejecución a {{name}}?',
      switchDescription:
        'Nada se detiene ahora. Tu próximo mensaje vincula esta conversación a {{name}} e inicia allí un contexto de herramientas nuevo, sin el estado local de {{current}}.',
      switchConfirm: 'Cambiar',
      cancel: 'Cancelar',
      pending:
        'Tu próximo mensaje cambia al entorno de ejecución {{name}} (contexto nuevo)',
      pendingShort: 'El próximo mensaje cambia a {{name}}',
      pendingUnavailable:
        '{{name}} ya no está disponible. Deshaz el cambio o elige otro entorno de ejecución.',
      runnerUnavailable:
        '{{name}} no está disponible ahora. Elige otro entorno de ejecución o usa Automático.',
      useAuto: 'Usar Automático',
      undo: 'Deshacer',
      efforts: {
        off: 'Desactivado',
        minimal: 'Mínimo',
        low: 'Bajo',
        medium: 'Medio',
        high: 'Alto',
        xhigh: 'Muy alto',
        max: 'Máximo',
        ultra: 'Ultra',
      },
    },
    process: {
      separator: ' · ',
      plan: 'Plan {{done}}/{{total}}',
      inProgress: 'En curso…',
      thinking: 'Pensando…',
      failed_one: '{{count}} con error',
      failed_other: '{{count}} con errores',
      failed_many: '{{count}} con errores',
      counts: {
        think_one: 'Pensó {{count}} vez',
        think_other: 'Pensó {{count}} veces',
        think_many: 'Pensó {{count}} veces',
        execute_one: '{{count}} comando ejecutado',
        execute_other: '{{count}} comandos ejecutados',
        execute_many: '{{count}} comandos ejecutados',
        read_one: '{{count}} archivo leído',
        read_other: '{{count}} archivos leídos',
        read_many: '{{count}} archivos leídos',
        skill_one: '{{count}} habilidad leída',
        skill_other: '{{count}} habilidades leídas',
        skill_many: '{{count}} habilidades leídas',
        edit_one: '{{count}} archivo editado',
        edit_other: '{{count}} archivos editados',
        edit_many: '{{count}} archivos editados',
        search_one: '{{count}} búsqueda',
        search_other: '{{count}} búsquedas',
        search_many: '{{count}} búsquedas',
        fetch_one: '{{count}} página consultada',
        fetch_other: '{{count}} páginas consultadas',
        fetch_many: '{{count}} páginas consultadas',
        other_one: '{{count}} herramienta usada',
        other_other: '{{count}} herramientas usadas',
        other_many: '{{count}} herramientas usadas',
      },
      kinds: {
        think: 'Pensar',
        execute: 'Ejecutar',
        read: 'Leer',
        skill: 'Habilidad',
        edit: 'Editar',
        search: 'Buscar',
        fetch: 'Consultar',
        other: 'Herramienta',
      },
      actions: {
        write: 'Escribir',
        create: 'Crear',
        delete: 'Eliminar',
        move: 'Mover',
      },
      status: {
        running: 'En ejecución',
        stopped: 'Detenido',
        interrupted: 'Interrumpido',
        noOutput: 'Sin salida',
        exitCode: 'Código de salida {{code}}',
      },
      meta: {
        lines_one: '{{count}} línea',
        lines_other: '{{count}} líneas',
        lines_many: '{{count}} líneas',
        results_one: '{{count}} resultado',
        results_other: '{{count}} resultados',
        results_many: '{{count}} resultados',
      },
      output: {
        full: 'Ver la salida completa',
        hideFull: 'Ocultar la salida completa',
        truncated: 'La salida superó los 64 KB y se truncó.',
        unavailable: 'No se pudo leer la salida guardada.',
        loading: 'Cargando la salida guardada…',
        omitted: '… Líneas anteriores omitidas: {{count}}',
        tail: '{{total}} líneas · se muestran las últimas {{shown}}',
      },
      input: 'Entrada',
      result: 'Resultado',
      subAgent: {
        title: 'Subagente · {{task}}',
        untitled: 'Subagente',
        running: 'Trabajando…',
        done: 'Completado',
        failed: 'Error',
        interrupted: 'Interrumpido',
        steps_one: '{{count}} paso',
        steps_other: '{{count}} pasos',
        steps_many: '{{count}} pasos',
      },
      turn: {
        cancelled: 'Detenido',
        failed: 'Error',
        seconds_one: 'Tardó {{count}} segundo',
        seconds_other: 'Tardó {{count}} segundos',
        seconds_many: 'Tardó {{count}} segundos',
        minutes: 'Tardó {{minutes}} min {{seconds}} s',
        input: 'Entrada {{count}}',
        cached: 'Caché {{count}}',
        output: 'Salida {{count}}',
      },
      phase: {
        waiting: 'Esperando a que un entorno de ejecución asuma la tarea…',
        preparing: 'Preparando el espacio de trabajo…',
        starting: 'Iniciando el agente…',
        thinking: 'Pensando…',
      },
      stages: {
        waiting: 'Asumir la tarea',
        preparing: 'Preparar espacio de trabajo',
        starting: 'Iniciar agente',
        thinking: 'Pensar',
      },
    },
    review: {
      waiting: 'Pendiente de tu aprobación · {{action}}',
      actions: {
        execute: 'Ejecutar un comando',
        edit: 'Modificar un archivo',
        read: 'Leer un archivo',
        other: 'Usar {{tool}}',
      },
      approved: 'Aprobado por ti',
      denied: 'Denegado por ti',
      reason: 'Motivo: {{reason}}',
    },
    queue: {
      queued: 'En cola · se atenderá después de este turno',
      withdrawn: 'Retirado',
      unanswered: 'Sin respuesta: el turno terminó antes',
      withdraw: 'Retirar',
      taken: 'El agente ya lo ha recibido',
    },
    code: { copy: 'Copiar', copied: 'Copiado' },
    failure: {
      stepLimit:
        'Este turno se pausó al alcanzar el límite de {{limit}} pasos. La conversación y los resultados de las herramientas se conservan.',
      detailsUnavailable:
        'No se pudieron leer los detalles del error del modelo.',
      detailsLoading: 'Cargando detalles…',
      providerCode: 'Código de error del proveedor: {{code}}',
      providerStatus: 'Estado HTTP del proveedor: {{status}}',
      model: {
        quota:
          'Se agotó la cuota del servicio de modelos. Comprueba la cuota o el límite de gasto de la cuenta.',
        rateLimit:
          'El servicio del modelo recibió demasiadas solicitudes. Inténtalo más tarde.',
        authentication:
          'Falló la autenticación del servicio del modelo. Pide a un administrador que revise la configuración.',
        timeout: 'La solicitud agotó el tiempo de espera. Inténtalo de nuevo.',
        contextOverflow:
          'La conversación superó el límite de contexto del modelo. Inicia una nueva conversación.',
        unavailable:
          'El servicio del modelo no está disponible temporalmente. Inténtalo más tarde.',
      },
      failed: 'La respuesta falló',
      unknown: 'Resultado sin confirmar',
      cancelled: 'Cancelada',
      paused: 'En pausa',
      continue: 'Continuar',
      check:
        'Es posible que algunas acciones ya se hayan completado. Revísalas antes de volver a enviar.',
      disconnected:
        'Se interrumpió la conexión y es posible que esta respuesta haya terminado. Actualiza el historial para comprobarlo antes de decidir si vuelves a enviar.',
      unconfirmed:
        'Es posible que algunas acciones ya se hayan completado. Actualiza el historial para comprobarlas antes de decidir si vuelves a enviar.',
      resend: 'Reenviar',
      details: 'Ver detalles',
      hideDetails: 'Ocultar detalles',
      retry: 'Reintentar',
      log: 'Ver registro de la ejecución',
      hideLog: 'Ocultar registro de la ejecución',
      retryFailed:
        'No se pudo volver a iniciar la ejecución. Actualiza la conversación; es posible que ya se haya reintentado.',
      sendAgain:
        'Es posible que un reintento no vuelva a entregar tu mensaje al agente. Vuelve a enviarlo para continuar o revisa el registro de la ejecución.',
    },
    thinking: {
      levels: {
        'provider-default': 'Predeterminado',
        none: 'Desactivado',
        minimal: 'Mínimo',
        low: 'Bajo',
        medium: 'Medio',
        high: 'Alto',
        xhigh: 'Muy alto',
      },
      adjusted:
        'Este modelo no admite el nivel de razonamiento «{{requested}}»; en esta respuesta se usó «{{used}}».',
      adjustedToDefault:
        'Este modelo no admite el nivel de razonamiento «{{requested}}»; en esta respuesta se usó el valor predeterminado del proveedor.',
      warning:
        'Es posible que el modelo no haya aplicado el nivel de razonamiento «{{level}}» en esta respuesta.',
      title: 'Nivel de razonamiento',
      choose: 'Nivel de razonamiento: {{level}}',
      useDefault: 'Usar el valor predeterminado del proveedor',
    },
    fileInputFailures: {
      imageCapability:
        'Este modelo no tiene configurada la entrada de imágenes. Cambia a un modelo con soporte de imágenes verificado.',
      unsupportedFormat:
        'El modelo seleccionado no tiene configurada la entrada para este formato de adjunto y ningún extractor de texto local lo admite. Usa un formato de documento compatible o un modelo con soporte de archivos verificado.',
      formatMismatch:
        'El nombre del archivo adjunto y su tipo de contenido indican formatos de documento distintos. Comprueba el formato y vuelve a subirlo.',
      invalidInline:
        'Los datos del archivo adjunto no son válidos o son demasiado grandes. Vuelve a subirlo o usa un archivo más pequeño.',
      fileTooLarge:
        'Un adjunto supera su límite de tamaño. Usa un archivo más pequeño.',
      inputTooLarge:
        'Los adjuntos de la conversación superan el límite de entrada. Usa archivos más pequeños o empieza una conversación nueva.',
      documentTooLarge:
        'El adjunto supera el límite de texto extraído. Usa un archivo más pequeño.',
      contextTooLarge:
        'Los adjuntos de la conversación superan el límite de texto extraído. Usa archivos más pequeños o empieza una conversación nueva.',
      fileCount:
        'La conversación supera el límite de 100 archivos de entrada. Empieza una conversación nueva.',
      nativeFileCount:
        'La conversación supera el límite configurado de archivos nativos. Usa menos adjuntos o conviértelos a un documento de texto compatible.',
      unreadable:
        'El adjunto no contiene texto legible. Los documentos escaneados requieren OCR.',
      extractionFailed:
        'No se pudo extraer el texto del adjunto. Comprueba que el documento sea legible y vuelve a subirlo.',
      extractionTimeout:
        'Se agotó el tiempo de extracción del texto del adjunto. Usa un archivo más pequeño o inténtalo de nuevo.',
      preparationFailed:
        'No se pudo preparar el adjunto. Comprueba tu acceso y el formato del archivo e inténtalo de nuevo.',
    },
    untitled: 'Conversación sin título',
    renamed: 'Renombrado',
    archivedNamed: 'Archivado «{{title}}»',
    unarchived: 'Conversación restaurada',
    undo: 'Deshacer',
    sendFailed: 'El mensaje no fue enviado. Intentar otra vez.',
    availability: {
      online: 'En línea',
      agentMissing: 'Eliminado',
      agentArchived: 'No habilitado',
      forbidden: 'No disponible para ti',
      noModel: 'Configurar un modelo de chat primero',
      noRunner: 'Ningún entorno de ejecución en línea, no se puede elegir',
      othersPersonal:
        'Sólo los entornos de ejecución personales de otros lo tienen.',
      modelUnavailable: 'Modelo no disponible',
    },
    offline: {
      fallbackDone: 'Esta conversación ahora utiliza otro Agent',
      restoreDone: 'Regresado',
      newSession: 'El Agent inicia una nueva sesión y lee esta conversación.',
      agentMissing: '{{name}} ya no existe',
      agentArchived: '{{name}} no está habilitado',
      forbidden: 'Ya no puedes usar {{name}}',
      noModel: 'Configurar un modelo de chat primero',
      noRunner: '{{name}} no tiene ningún entorno de ejecución en línea',
      othersPersonal:
        '{{name}} solo está disponible en entornos personales de otros usuarios. Conecta tu propio entorno.',
      modelUnavailable:
        'El modelo de {{name}} no está disponible. Consulta con un administrador.',
      kept: 'Tus mensajes se conservan y se responderán cuando pueda responder.',
      fallback: 'Usar otro Agent aquí',
      usingDefault:
        'Esta conversación usa temporalmente {{name}} en lugar de {{own}}.',
      restore: 'Volver a {{own}}',
    },
    notice: {
      switchedToDefault:
        'Se cambió a {{name}}, el valor predeterminado del sistema, hasta que regrese {{own}}.',
      switchedToOnline:
        '{{own}} no tiene ahora ningún entorno de ejecución para ti, así que {{name}} responde hasta que {{own}} vuelva a estar disponible.',
      onlineFallbackUnavailable:
        'El Chat Agent de reserva no puede responder ({{reason}}). Esta conversación permanece con {{own}} mientras espera un entorno de ejecución.',
      switchedAgent:
        'Se cambió a {{name}}, conservando el historial de esta conversación.',
      switchedBack: 'De vuelta con {{name}}.',
      runFailed: 'El Agent se detuvo antes de responder.',
      runFailedReason: 'El Agent se detuvo antes de responder: {{reason}}',
      runCancelled: 'Cancelación solicitada.',
    },
    consultation: {
      unavailableTitle: 'Agent consultado no disponible',
      snapshotTitle: 'Solicitado {{name}} en su momento',
      title: 'Consultado {{name}}',
      question: 'Pregunta',
      answer: 'Respuesta',
      steps: 'Sus pasos',
      usage: 'Usó {{input}} tokens de entrada y {{output}} de salida.',
      state: {
        running: 'Respondiendo…',
        completed: 'Respondida',
        failed: 'Fallido',
        refused: 'Rechazada',
      },
    },
    steps: {
      thinking: 'Pensando…',
      reading: 'Mirando a {{subject}}',
      working: 'Trabajando en {{subject}}',
      count_one: '{{count}} paso',
      count_other: '{{count}} pasos',
      count_many: '{{count}} pasos',
      title: 'Pasos',
      waiting: 'Esperando a que un entorno de ejecución acepte el trabajo…',
      starting: 'Iniciando…',
      started: 'El Agent está respondiendo.',
      finished: 'El Agent terminó de responder.',
    },
    agents: {
      personalOnly: 'Solo entornos de ejecución personales',
      hint: 'Muestra los agentes activados y explica por qué alguno no puede responderte ahora. Las respuestas se generan en un entorno de ejecución: la primera espera a que uno la tome, normalmente unos segundos.',
      chooseFor: 'Elige un Agent',
      empty: 'Ningún Agent puedes elegir',
      none: 'Ningún Agent',
      unknown: 'Agent desconocido',
      placeholder: 'Elige un Agent',
      myDefault: 'Mi valor predeterminado',
      systemDefault: 'Valor predeterminado del sistema',
      models: 'Modelos',
      defaultModel: 'Modelo predeterminado',
      runnerAgents: 'Agentes',
      modelPlaceholder: 'Elige un modelo',
      modelSwitch: 'Modelo: {{name}} · {{service}}; elige un modelo o un Agent',
      modelOnlySwitch: 'Modelo: {{name}} · {{service}}; elige un modelo',
      modelLoadFailed: 'No se pudo cargar el modelo de la conversación',
      modelChangeFailed: 'No se pudo confirmar el cambio de modelo',
      modelHint: 'Elige un modelo en línea con el que chatear.',
      mixedHint:
        'Elige un modelo en línea o un agente de un entorno de ejecución para chatear.',
      search: 'Buscar modelos o agentes',
      noResults: 'No hay modelos ni agentes que coincidan',
      switch: 'Agent: {{name}}; elige otro',
      withStatus: '{{name}}, {{status}}',
      chatWith: 'Chatear con',
      startWith: 'Iniciar una nueva conversación con',
      boundHint:
        'Una conversación se queda con su Agent; si eliges otro, se inicia una nueva conversación.',
      noneToChat: 'No hay ningún Agent con el que puedas chatear',
      field: 'Agente: {{name}}',
      personal: 'Solo entornos de ejecución personales',
      temporary: 'Temporal',
      chatHint:
        'Muestra los agentes habilitados e indica por qué alguno no puede responder ahora. Los Chat Agents responden con un servicio de modelos; los Coding Agents esperan un entorno de ejecución disponible.',
    },
    sharing: {
      related: 'Registros relacionados',
      title: 'Compartir instantánea',
      description:
        'Los destinatarios solo pueden ver el contenido existente en el momento en que compartes. Se excluye cualquier turno sin terminar. Vuelve a compartir para actualizar la instantánea.',
      sensitive:
        'Esta conversación puede contener información confidencial. Compártela solo con quienes deban verla.',
      asOf: 'Compartido a fecha de {{time}}',
      agentUnavailable: '{{name}} ya no está disponible.',
      recipient: 'Seleccionar usuarios de la aplicación',
      share: 'Compartir',
      update: 'Actualizar',
      revoke: 'Revocar',
      copy: 'Copiar enlace',
      copied: 'Enlace copiado',
      copyFailed: 'No se pudo copiar el enlace',
      none: 'Todavía no hay destinatarios.',
      failed:
        'No se pudo cargar ni actualizar el uso compartido. Inténtalo de nuevo.',
      failedRecipients:
        'No se pudo compartir con: {{names}}. Estos usuarios siguen seleccionados para reintentarlo.',
      older: 'Cargar mensajes anteriores',
      empty: 'No hay turnos terminados en esta instantánea.',
    },
    webSearch: {
      title: 'Búsqueda web',
      queryCount: 'Consultas · {{count}}',
      expand: 'Expandir',
      collapse: 'Contraer',
      toggle: 'Buscar en la web',
      unsupported:
        'Selecciona un modelo compatible para habilitar la búsqueda web.',
      searching: 'Buscando…',
      completed: 'Fuentes obtenidas',
      unverified: 'Búsqueda no verificada',
      unverifiedNotice:
        'El proveedor devolvió una respuesta sin pruebas de búsqueda. No se pudo verificar la ejecución de la búsqueda, su actualidad ni sus fuentes.',
      partial: 'Algunas búsquedas fallaron',
      failed: 'Búsqueda no disponible',
      cancelled: 'Búsqueda cancelada',
      interrupted: 'Búsqueda interrumpida',
      timeout: 'Se agotó el tiempo de la búsqueda.',
      unavailable: 'La búsqueda no está disponible temporalmente.',
      noEvidence: 'No se devolvió ninguna prueba web verificada.',
      sources: 'Fuentes',
    },
    cancel: 'Cancelar',
    editMessage: 'Editar',
    copyMessage: 'Copiar',
    refreshReply: 'Regenerar',
    copyFailed: 'No se pudo copiar el mensaje.',
    resend: {
      rejected: 'El mensaje no se reenvió. Se ha conservado tu edición.',
      unknown:
        'Se desconoce el resultado del reenvío. Actualiza el historial y espera antes de volver a intentarlo; puede que el mensaje ya se haya aceptado.',
      needsSync:
        'El mensaje se aceptó, pero el historial no se ha sincronizado. Actualiza el historial; no lo vuelvas a enviar.',
    },
    contextFailed:
      'No se pudo leer el contexto seleccionado ni enviar el mensaje. Comprueba la página actual e inténtalo de nuevo.',
    approval: {
      denyReason: 'Motivo (opcional)',
      confirmDeny: 'Confirmar rechazo',
      cancelDeny: 'Cancelar',
      request: 'Esta herramienta necesita tu aprobación antes de ejecutarse.',
      approve: 'Aprobar',
      deny: 'Denegar',
      denied: 'Se denegó la ejecución de la herramienta.',
      failed:
        'No se confirmó la aprobación. Actualiza el mensaje guardado antes de volver a intentarlo.',
    },
    feedback: {
      sending: 'Enviando…',
      waiting: 'Esperando al Agent…',
      thinking: 'Pensando…',
      stopping: 'Detención solicitada. Esperando a que el Agent termine…',
    },
    historicalReadOnly:
      'Esta conversación histórica es de solo lectura. Inicia un nuevo chat para continuar.',
    connectionUnknown:
      'Conexión interrumpida. El resultado es desconocido. Actualiza el historial guardado antes de decidir si vuelves a enviar.',
    allowAnother: 'Permitir otro envío (puede duplicarse)',
    refreshHistory: 'Actualizar historial',
    title: 'Chat con el Agent',
    ask: 'Preguntar al agente',
    launcher: 'Abrir chat',
    closeLauncher: 'Cerrar chat',
    close: 'Cerrar',
    expand: 'Ancho completo',
    restoreSize: 'Volver al panel lateral',
    openPage: 'Abrir en pantalla completa',
    openInPanel: 'Abrir en el panel lateral',
    openInPanelSending:
      'Se abre en el panel lateral cuando se envíe el mensaje',
    openPageSending: 'Se abre a pantalla completa cuando se envíe el mensaje',
    focusPageComposer: 'Ir al cuadro de mensaje',
    pageReadOnly: 'Esta conversación compartida es de solo lectura',
    resizePanel: 'Cambiar el ancho del panel',
    emptyDescriptionPage:
      'Pregunte lo que quiera o describa el trabajo que desea organizar.',
    more: 'Más',
    newConversation: 'Nueva conversación',
    rename: 'Cambiar nombre',
    renameHint: '{{title}} (haz clic para cambiar el nombre)',
    archive: 'Archivar',
    unarchive: 'Desarchivar',
    you: 'Tú',
    agentGone: 'Agent eliminado',
    chatAgentGone:
      'El Agent de esta conversación ya no está disponible: puedes leerla, pero no continuarla. Empieza una nueva con otro Agent.',
    anyAgent: 'Agente',
    loadFailed: 'No se pudo cargar la conversación',
    notFound: 'No se puede abrir esta conversación',
    notFoundDescription:
      'Puede que se haya eliminado o que pertenezca a otra persona.',
    emptyTitle: '¿Qué puede hacer {{name}} por ti?',
    emptyDescription:
      'Pregunta lo que quieras o describe el trabajo que hay que organizar. Lo que muestra esta página se envía como contexto.',
    noAgent:
      'No hay ningún agente con el que puedas chatear. Pide a un administrador que habilite uno o conecta un entorno de ejecución.',
    chooseAgent:
      'Elige abajo con quién chatear. Para empezar siempre con el mismo agente, selecciónalo como predeterminado en tu perfil.',
    messages: 'Mensajes',
    olderMessages: 'Mensajes anteriores',
    sources: { panel: 'Panel de chat' },
    reasoning: { title: 'Razonamiento', thinking: 'Pensando…' },
    reply: {
      writing: 'Escribiendo…',
      interrupted: 'La respuesta se detuvo aquí.',
    },
    pending: {
      sending: 'Enviando…',
      failed: 'No enviado',
      retry: 'Volver a enviar',
      discard: 'Descartar',
      attachmentsGone:
        'Algunos archivos ya no están disponibles: los archivos no enviados se conservan durante un día. Copie el texto que necesite, descarte este mensaje y vuelva a añadir los archivos.',
    },
    composer: {
      label: 'Mensaje para el Agent',
      placeholder: 'Pregunta o describe el trabajo que hay que organizar…',
      hint: 'Intro para enviar, Mayús+Intro para una nueva línea',
      runningHint: 'En ejecución. Puedes detenerla.',
      tooLong: 'Como máximo {{max}} caracteres.',
      send: 'Enviar',
      stop: 'Detener',
      stopping: 'Deteniendo…',
    },
    attachments: {
      attach: 'Adjuntar archivos',
      label: 'Archivos que lleva el próximo mensaje',
      sent: 'Archivos enviados con este mensaje',
      images: 'Imágenes',
      files: 'Archivos',
      remove: 'Quitar {{name}}',
      uploading: 'Subiendo…',
      tooLarge: 'Supera {{max}}',
      failed: 'No se pudo subir',
      tooMany: 'Como máximo {{max}} archivos por mensaje.',
      blocked: 'Quita los archivos que no se pudieron subir para poder enviar.',
      waiting: 'Se enviará cuando se suban los archivos…',
      drop: 'Suelta los archivos para adjuntarlos',
      preview: 'Vista previa de {{name}}',
      download: 'Descargar {{name}}',
      previous: 'Imagen anterior',
      next: 'Imagen siguiente',
    },
    context: {
      label: 'Contexto que lleva el próximo mensaje',
      sent: 'Contexto que llevó este mensaje',
      filter: 'Filtro: {{filter}}',
      selection: 'Texto seleccionado: «{{text}}»',
      remove: 'Quitar contexto: {{label}}',
      inspect: 'Mostrar contexto: {{label}}',
      preview: 'Contexto: {{label}}',
    },
    history: {
      title: 'Conversaciones',
      fold: 'Contraer la lista de conversaciones',
      unfold: 'Expandir la lista de conversaciones',
      search: 'Buscar conversaciones',
      show: 'Mostrar',
      active: 'Abiertas',
      archived: 'Archivadas',
      agent: 'Agente',
      allAgents: 'Todos los agentes',
      source: 'Iniciada desde',
      allSources: 'Cualquier lugar',
      loadFailed: 'No se pudieron cargar las conversaciones',
      noMatch: 'Ninguna conversación coincide',
      noArchived: 'No hay conversaciones archivadas',
      empty: 'No hay conversaciones',
      more: 'Cargar más',
      unread: 'Nueva respuesta',
      actions: 'Acciones para {{title}}',
      waiting: 'Esperándote',
      running: 'En curso',
      recent: 'Recientes',
      ownOnly:
        'Solo se muestran tus conversaciones. Las personas con quienes compartas una conversación solo podrán leerla.',
    },
    list: {
      waiting_one: 'Me necesitan {{count}}',
      waiting_other: 'Me necesitan {{count}}',
      waiting_many: 'Me necesitan {{count}}',
      active_one: 'En curso {{count}}',
      active_other: 'En curso {{count}}',
      active_many: 'En curso {{count}}',
      label: 'Conversaciones',
      archivedTitle: 'Archivadas',
      back: 'Volver a las conversaciones',
      all: 'Todos',
      filters: 'Mostrar',
      today: 'Hoy',
      yesterday: 'Ayer',
      week: 'Esta semana',
      earlier: 'Anteriores',
      restore: 'Restaurar',
      offline: 'Entorno de ejecución sin conexión',
      needsMe: 'Me necesita',
      working: 'En curso',
      failed: 'Fallido',
      confirm: 'Pregunta para ti',
    },
    loading: 'Cargando',
    retry: 'Reintentar',
    errors: {
      forbidden: 'No tienes permiso para hacer esto.',
      notFound: 'Ya no existe.',
      requestFailed: 'La solicitud falló. Inténtalo de nuevo.',
    },
    transcript: {
      waiting: 'Esperando a que el Agent empiece…',
      empty: 'Esta ejecución no registró ningún evento.',
      fetchFailed: 'No se pudieron obtener nuevos eventos. Reintentando…',
      expand: 'Mostrar todo',
      truncated:
        'Recortado: el texto completo era demasiado largo para conservarlo.',
      events: 'Transcripción de la ejecución',
      inputDelivered: 'Entradas entregadas al agente: {{count}}',
      tokens: '{{input}} tokens de entrada, {{output}} de salida',
      kinds: {
        text: 'Agente',
        thinking: 'Razonamiento',
        toolUse: 'Herramienta',
        toolResult: 'Resultado',
        allowed: 'Permitido',
        denied: 'Denegado',
        input: 'Entrada',
        checkout: 'Checkout',
        status: 'Estado',
        error: 'Error',
        usage: 'Uso',
      },
    },
    backToList: 'Volver a la lista',
    backToConversation: 'Volver a la conversación',
    showDetails: 'Mostrar detalles',
    hideDetails: 'Ocultar detalles',
    detailsTitle: 'Detalles de la sesión',
    sessionDetails: 'Sesión',
    runtime: 'Entorno de ejecución',
    agent: 'Agente',
    started: 'Iniciada',
    usageTitle: 'Uso',
    relatedWork: 'Trabajo relacionado',
    unlink: 'Quitar asociación',
    unlinkFailed: 'No se pudo quitar la asociación.',
    expandPanel: 'Ancho completo',
    restorePanel: 'Restaurar panel',
    delete: 'Eliminar',
    deleteDialog: {
      menu: 'Eliminar',
      title: '¿Eliminar «{{title}}»?',
      description:
        'Sus mensajes, archivos y asociaciones se eliminan definitivamente y la ejecución activa se detiene. Los registros relacionados se conservan. Esta acción es irreversible.',
      cancel: 'Cancelar',
      confirm: 'Eliminar',
      done: 'Se eliminó «{{title}}»',
      body: 'Sus mensajes, archivos y asociaciones se eliminan definitivamente y la ejecución activa se detiene. Los registros relacionados se conservan. Esta acción es irreversible.',
    },
    usage: {
      title: 'Uso',
      context: 'Contexto {{used}} / {{size}} tokens ({{percent}} %)',
      window: 'Ventana de contexto',
      input: 'Entrada',
      cached: 'En caché',
      output: 'Salida',
      cost: 'Coste',
    },
  },
  chatProfile: {
    loadFailed: 'No se pudo cargar la configuración de su Agent',
    defaultAgent: 'My Agent de chat predeterminado',
    systemDefault: 'Valor predeterminado del sistema',
    systemDefaultNamed: 'Valor predeterminado del sistema ({{name}})',
    noDefault: 'No se establece ningún valor predeterminado del sistema.',
    saved: 'Agent de chat predeterminado guardado',
  },
  models: {
    title: 'Servicios de modelos',
    description:
      'Administra los modelos de chat, embeddings y reordenación, y los servicios que los ofrecen.',
  },
  defaultModel: {
    title: 'Modelo de chat predeterminado',
    description:
      'Un chat que no indica modelo responde con él: un chat nuevo empieza con su Chat Agent, y las funciones de IA de la aplicación lo usan.',
    none: 'Aún no hay ningún modelo de chat activado. Añade un servicio de modelos y activa un modelo de chat: el primero se convierte en el predeterminado.',
    saved: 'El modelo de chat predeterminado ahora es {{model}}.',
  },
  services: {
    agents: {
      option:
        'Añadir agentes para los modelos de chat recién marcados ({{count}})',
      optionHint:
        'Cada modelo recibe su propio Chat Agent, que podrá cambiar o desactivar más tarde en la lista de agentes.',
      has: 'Tiene un agente',
      hasOff: 'Tiene un agente (desactivado)',
      saved_one: '{{title}} guardado, {{count}} agente añadido.',
      saved_other: '{{title}} guardado, {{count}} agentes añadidos.',
      saved_many: '{{title}} guardado, {{count}} agentes añadidos.',
      added_one: '{{count}} agente añadido.',
      added_other: '{{count}} agentes añadidos.',
      added_many: '{{count}} agentes añadidos.',
      failed_one: 'No se pudo añadir {{count}} agente:',
      failed_other: 'No se pudieron añadir {{count}} agentes:',
      failed_many: 'No se pudieron añadir {{count}} agentes:',
      failedModel: '{{model}} ({{reason}})',
      retry: 'Reintentar',
      view: 'Ver',
      viewAgents: 'Ver agentes',
      existing: 'Ya tenía un agente:',
      checking: 'Comprobando cuáles ya tienen un agente…',
      checkFailed:
        'No se pudo comprobar cuáles ya tienen un agente; al guardar se omiten.',
    },
    list: 'Servicios de modelos',
    columns: {
      name: 'Nombre',
      provider: 'Tipo de proveedor',
      status: 'Estado',
    },
    loadFailed: 'No se pudieron cargar los servicios del modelo.',
    empty: {
      title: 'Aún no hay servicio de modelo',
      description:
        'Una vez que agregas un servicio de modelos, los Chat Agents pueden responder a través de él.',
      readOnly: 'Pide a un administrador que añada un servicio de modelos.',
    },
    add: {
      open: 'Añadir servicio',
      title: 'Añadir un servicio de modelos',
      provider: 'Tipo de proveedor',
      created: 'Se agregó {{title}}.',
    },
    status: {
      on: 'Activado',
      off: 'Desactivado',
      noKey: 'Sin clave de API',
      noModels: 'Ningún modelo activado',
    },
    service: {
      edit: 'Editar {{title}}',
      defaultHost: 'Proveedor predeterminado',
      actions: 'Más acciones para {{title}}',
      turnOn: 'Activar',
      turnOff: 'Desactivar',
      turnedOn: '{{title}} está activado.',
      turnedOff: '{{title}} está desactivado.',
      name: 'Nombre',
      enabled: 'Habilitado',
      enabledHint:
        'Los Chat Agents pueden usar sus modelos solo mientras está activado.',
      saved: '{{title}} guardado.',
      delete: 'Eliminar',
      deleteTitle: '¿Eliminar {{title}}?',
      deleteDescription:
        'Los agentes que usan sus modelos dejan de responder hasta que se les asigne otro. Su uso y sus precios de modelos se conservan para los informes.',
      deleted: '{{title}} eliminado.',
    },
    connection: {
      apiKey: 'Clave de API',
      keyPlaceholder: 'Pega la clave de API',
      baseUrl: 'URL base',
      baseUrlHint:
        'Vacío utiliza el valor predeterminado del proveedor, {{url}}.',
      baseUrlRequired: 'La dirección del API del proveedor.',
      baseUrlInvalid: 'La base URL comienza con http:// o https://.',
      test: 'Conexión de prueba',
      testing: 'Probando…',
      testOk: 'Conectado: Respondió {{model}}.',
      testFailed: '{{model}} no respondió: {{message}}',
      testNeedsModel: 'Verifique un modelo para probar la conexión.',
      openCodeHint:
        'OpenCode envía x-opencode-session con cada solicitud (una identificación de sesión por conversación). Atiende a cada familia de modelos a través de su propio API: DeepSeek, GLM, Kimi y MiMo hasta DeepSeek o OpenAI-compatible, Claude, MiniMax y Qwen hasta Anthropic, GPT y Grok hasta OpenAI. Añade un servicio de cada tipo que necesites, todo con esta base URL.',
      baseUrlMissing: 'Introduce la dirección de la API del proveedor.',
    },
    models: {
      title: 'Modelos',
      description:
        'Selecciona los modelos que ofrece este servicio e indica para qué sirve cada uno. Los modelos de chat generan las respuestas de los agentes, los de embeddings indexan texto para la búsqueda y los de reordenación ordenan los resultados. Para los de embeddings, puede que tengas que indicar la dimensión de los vectores.',
      fetching: 'Obteniendo los modelos del proveedor…',
      fetchFailed: 'El proveedor no lista sus modelos: {{message}}',
      fetch: 'Obtener modelos',
      search: 'Modelos de búsqueda',
      noMatch: 'Ningún modelo coincide.',
      empty:
        'Ningún modelo todavía. Consígalos del proveedor o añada uno por su ID.',
      add: 'Añadir modelo',
      addPlaceholder: 'Identificación del modelo',
      kind: 'Para qué sirve {{model}}',
      kinds: {
        chat: 'Charla',
        embedding: 'Incrustación',
        rerank: 'Reclasificación',
      },
      test: 'Prueba {{model}}',
      testOk: 'Respondido como {{kind}}.',
      testFailed: 'No respondió: {{message}}',
      notKind: {
        chat: 'Este modelo no parece un modelo de chat',
        embedding: 'Este modelo no parece un modelo incrustado',
        rerank: 'Este modelo no parece un modelo de reordenación',
      },
      looksLike: '{{notKind}}: responde como {{kind}}.',
      kindNouns: {
        chat: 'un modelo de chat',
        embedding: 'un modelo de incrustación',
        rerank: 'un modelo de reordenamiento',
      },
      dimensions: 'Tamaño del vector de {{model}}',
      dimensionsPlaceholder: 'Predeterminado',
      counts: {
        chat: 'charla {{count}}',
        embedding: 'Incrustación {{count}}',
        rerank: 'Reordenamiento {{count}}',
      },
      dimensionsInvalid:
        'Introduce un número entero de 1 a 8192 o déjalo vacío.',
    },
    filters: {
      allProviders: 'Cualquier proveedor',
      allStatuses: 'Cualquier estado',
      clear: 'Borrar filtros',
      provider: 'Proveedor',
      status: 'Estado',
    },
    noMatch:
      'Ningún servicio de modelos coincide con la búsqueda o los filtros.',
    search: 'Buscar por nombre, host o proveedor',
  },
  prices: {
    kinds: { chat: 'Chat', embedding: 'Embedding', rerank: 'Reordenación' },
    service: {
      disabled: 'Desactivado',
      deleted: 'Eliminado',
      priced: '{{priced}} de {{total}} con precio',
    },
    loadFailed: 'No se pudieron cargar los precios de los modelos.',
    section: {
      noModels: 'Este servicio no tiene ningún modelo al que poner precio.',
      inactive: 'Servicios desactivados o eliminados',
      onlineHint:
        'Se ponen precios en cada servicio de modelos: modelos de chat para Chat Agents, modelos de embedding y reordenación para la base de conocimiento.',
      title: 'Precios de los modelos',
      description:
        'Por millón de tokens. Los informes calculan los costes a partir de ellos.',
      online: 'Servicios de modelos',
      noOnline:
        'Aún no hay ningún modelo al que poner precio. Añade primero un servicio de modelos y sus modelos.',
      runner: 'Coding Agents (herramientas de programación)',
    },
    price: {
      reload: 'Cargar el precio actual',
      changed:
        'Otra persona guardó este precio mientras lo editabas. Carga su versión y vuelve a hacer tu cambio.',
      changedTitle: 'Este precio ha cambiado',
      conflict:
        'Otra persona ha cambiado los precios mientras tanto. Se muestran los precios actuales; vuelve a hacer el cambio.',
      unpriceDescription:
        'Su uso aparecerá con coste «—» en los informes hasta que vuelva a tener precio.',
      unpriceTitle: '¿Quitar el precio de {{model}}?',
      unprice: 'Quitar el precio',
      dialogDescription: 'En {{source}}, por millón de tokens.',
      dialogTitle: 'Precio de {{model}}',
      modelRequired: 'Introduce un modelo o un patrón.',
      required: 'Introduce un precio.',
      notePlaceholder: 'De dónde sale el precio o por qué cambió',
      note: 'Nota',
      currency: 'Moneda',
      edit: 'Editar el precio de {{model}}',
      cacheWrite: 'Escritura de caché / 1M',
      cacheRead: 'Lectura de caché / 1M',
      model: 'Modelo',
      state: 'Fuente de precios y acciones',
      input: 'Entrada / 1M',
      output: 'Salida / 1M',
      saved: 'Precio de {{model}} guardado.',
      remove: 'Eliminar el precio de {{model}}',
      removed: 'Precio de {{model}} eliminado.',
      unpriced: 'Sin precio',
      unpricedHint:
        'Su costo se lee «—» en los informes hasta que tenga precio.',
      via: 'por {{pattern}}',
      viaHint:
        'Precio según la regla {{pattern}}. Ahorrar aquí le da a este modelo su propio precio.',
      invalid: 'Los precios son números de 0 o más.',
      readOnly:
        'Sólo podrá modificarlos quien maneje los precios de los modelos.',
    },
    tool: {
      description:
        'Cuánto cuestan las ejecuciones de {{tool}}, con el precio según el modelo que informa cada ejecución.',
      subscription: 'Suscripción (no facturada)',
      subscriptionTag: 'Suscripción',
      subscriptionHint:
        'Pagado mediante un plan mensual: sus tiradas no cuestan nada en los informes.',
      subscribed: '{{tool}} se factura mediante suscripción.',
      unsubscribed: '{{tool}} se factura según sus precios.',
      seen: 'Modelos vistos en tiradas.',
      noneSeen:
        'Ninguna ejecución de {{tool}} ha informado de un modelo todavía.',
      rules: 'Reglas de precios ({{count}})',
      rulesHint:
        'Una regla es un ID de modelo o un patrón como claude-sonnet-4*; el partido más específico gana.',
      ruleModel: 'Modelo o patrón',
      addRule: 'Añadir precio',
      ruleAdded: 'Se agregó el precio de {{model}}.',
    },
  },
  skills: {
    attachments: 'Adjuntos',
    globalMount: 'Adjunto global',
    globalMountDescription:
      'Se guarda inmediatamente. Todas las ejecuciones futuras reciben esta habilidad.',
    mountSaved: 'Configuración de archivos adjuntos guardada.',
    mountRetry: 'No se pudieron cargar las configuraciones. Reintentar',
    unavailableTarget: 'Objetivo no disponible',
    noAttachments: 'No adjunto a ninguna parte.',
    title: 'Habilidades',
    description:
      'Administra las habilidades y define las predeterminadas a nivel global, de proyecto o de directorio de trabajo.',
    new: 'Nueva habilidad',
    newTitle: 'Nueva habilidad',
    newDescription:
      'Escribe SKILL.md: el texto inicial nombra y describe la habilidad. Añada archivos ahora o más tarde.',
    breadcrumb: 'Habilidad',
    loadFailed: 'No se pudieron cargar las habilidades',
    backToList: 'Volver a habilidades',
    emptyTitle: 'Aún no hay habilidades',
    emptyDescription:
      'Cuando añades una habilidad, los agentes leen su archivo SKILL.md cada vez que una tarea lo requiere.',
    emptyReadOnly: 'Pídale a un administrador que añada una habilidad.',
    content: 'SKILL.md',
    contentHint:
      'El campo «name» de la cabecera YAML (front matter) es el nombre de la carpeta de la habilidad: si lo cambias, también cambia el nombre de la habilidad. El campo «description» indica a los agentes cuándo leerla.',
    contentTooLarge: 'SKILL.md es más grande que {{max}}.',
    emptyContent: 'Esta habilidad aún no tiene contenido.',
    created: 'Habilidad creada "{{name}}"',
    saved: 'Guardado como versión {{version}}.',
    saveVersion: 'Guardar nueva versión',
    editing: 'Edición',
    note: 'Nota',
    notePlaceholder: 'Qué cambió en esta versión (opcional)',
    deleted: 'Habilidad eliminada "{{name}}".',
    edit: 'Editar',
    delete: 'Eliminar habilidad',
    deleteTitle: '¿Eliminar la habilidad "{{name}}"?',
    deleteDescription:
      'Cada Agent y cada lugar que utilice esta habilidad por defecto la pierde.',
    readOnly:
      'Solo el creador de la habilidad y los administradores del espacio de trabajo pueden cambiar esta habilidad.',
    conflict:
      'Alguien más acaba de cambiar esta habilidad. Se carga la última versión; intentar otra vez.',
    conflictTitle: 'Alguien más acaba de cambiar esta habilidad.',
    conflictDraft:
      'Alguien guardó una nueva versión después de que usted comenzó a editar, por lo que sus cambios no se guardaron. Copie lo que desea conservar, luego cargue la última versión y edítela nuevamente.',
    loadLatest: 'Cargar la última versión',
    mountedAgents: 'Agentes vinculados',
    noAgents: 'Aún no está vinculado a ningún Agent.',
    defaults: 'Habilidad predeterminada de: {{places}}.',
    defaultsSeparator: ', ',
    files: 'Archivos',
    usage: 'Archivos {{files}}/{{maxFiles}} · {{size}}/{{maxSize}}',
    uploadTooLarge: '{{name}} es más grande que {{max}}.',
    uploadInvalidName:
      '{{name}} no se puede añadir aquí; cámbiele el nombre primero.',
    skillTooLarge: 'Una habilidad tiene como máximo {{max}} en total.',
    tooManyFiles: 'Una habilidad tiene como máximo archivos {{max}}.',
    filesTooLarge: 'Mayor que {{max}}: {{paths}}.',
    binaryFile: 'Archivo binario, {{size}}. No se puede editar aquí.',
    executable: 'Ejecutable',
    scriptBadge: 'Guión',
    compatibility: 'Compatibilidad: {{value}}',
    fileContent: 'Contenido de {{path}}',
    export: 'Exportar',
    exportVersion: 'Exportar versión {{version}} como zip',
    import: 'Importar',
    importVersion: 'Importar nueva versión',
    imported: 'Habilidad importada "{{name}}".',
    importInvalid: 'No se puede utilizar el SKILL.md del archivo: {{problem}}',
    tree: {
      label: 'Archivos de habilidades',
      newFile: 'Nuevo archivo',
      newFolder: 'Nueva carpeta',
      upload: 'Subir archivos',
      actionsFor: 'Acciones para {{name}}',
      rename: 'Cambiar nombre',
      delete: 'Eliminar',
      download: 'Descargar',
      replace: 'Reemplazar',
      markExecutable: 'Marcar como ejecutable',
      unmarkExecutable: 'Marcar como no ejecutable',
      dropHint: 'Suelte archivos en una carpeta para cargarlos allí.',
    },
    entry: {
      description: 'Los nombres se comparan con los archivos que ya existen.',
      folderHint:
        'Una carpeta vacía no se guarda: agréguele un archivo antes de guardarla.',
      location: 'Ubicación',
      root: 'Carpeta de habilidades (/)',
      name: 'Nombre',
      renameTitle: 'Cambiar el nombre de "{{name}}"',
      conventional: {
        scripts: 'Código que los agentes pueden ejecutar.',
        references: 'Documentación que los agentes leen cuando la necesitan.',
        assets: 'Plantillas, imágenes y otros recursos.',
      },
      problems: {
        required: 'Ingrese un nombre.',
        invalid: 'Utilice un nombre sin "/", distinto de "." y "..".',
        taken: 'Ya existe un archivo o carpeta con este nombre.',
        reserved: 'SKILL.md es la habilidad en sí; elige otro nombre.',
      },
      deleteFileTitle: '¿Eliminar el archivo "{{name}}"?',
      deleteFolderTitle:
        '¿Eliminar la carpeta "{{name}}" y todo lo que contiene?',
      deleteDescription:
        'Se elimina de este proyecto; las versiones guardadas lo conservan.',
    },
    editor: {
      write: 'Escribir',
      preview: 'Vista previa',
      nothingToPreview: 'Aún no hay nada que ver.',
      noPreview: 'No hay vista previa para este tipo de archivo.',
    },
    frontMatter: {
      title: 'Arreglar la portada de SKILL.md',
      reasons: {
        missing:
          'Inicie SKILL.md con el texto inicial entre dos líneas "---", con nombre y descripción.',
        yaml: 'La portada no es YAML válida.',
        notMapping:
          'El texto inicial debe contener claves y valores, como "nombre: mi-habilidad".',
        required: 'Añadir {{field}}.',
        empty: '{{field}} no debe estar vacío.',
        type: '{{field}} tiene el tipo incorrecto.',
        tooLong: '{{field}} tiene más caracteres que {{max}}.',
        pattern:
          'utiliza letras minúsculas, dígitos y guiones simples, y no comienza ni termina con un guión.',
        mismatch:
          'nombre debe ser el nombre de la carpeta que contiene SKILL.md.',
        taken: 'Otra habilidad tiene este nombre; elige otro.',
      },
    },
    template: {
      description: 'Qué hace esta habilidad y cuándo un Agent debe usarla.',
      title: 'Nueva habilidad',
      whenToUse: 'Cuándo usar',
      whenToUseHint: 'Describa las tareas que requieren esta habilidad.',
      steps: 'Pasos',
      stepsHint: '1. Lo primero que hay que hacer.\n2. Lo siguiente.',
      examples: 'Ejemplos',
      examplesHint: 'Muestra una entrada y cómo se ve un buen resultado.',
    },
    columns: {
      name: 'Nombre',
      description: 'Descripción',
      files: 'Archivos',
      version: 'Versión',
      agents: 'Agentes',
      updated: 'Actualizado',
      global: 'Global',
    },
    shipped: {
      tag: 'Incluida en la aplicación',
      available: 'Nueva versión disponible',
      follows:
        'Viene con {{app}} {{version}} y se actualiza con la aplicación.',
      changed:
        'Viene con {{app}}. Se modificó aquí, por lo que ya no se actualiza automáticamente.',
      offerTitle:
        '{{app}} {{version}} trae una nueva versión de esta habilidad',
      offerDescription:
        'Esta habilidad se modificó aquí, por lo que no se actualizó automáticamente. Compara ambas y luego actualiza o conserva la tuya.',
      offerRestored:
        'Esta habilidad vuelve a tener la versión incluida en {{app}}, por lo que se actualizará la próxima vez que se inicie {{app}}. Compara ambas para actualizar ahora.',
      nameTaken:
        'Otra habilidad se llama ahora {{name}}, el nombre que recupera esta actualización. Cambia el nombre de esa habilidad o elimínala y vuelve a actualizar, o conserva tu versión.',
      compare: 'Comparar',
      keep: 'Conservar mi versión',
      update: 'Actualizar a {{version}}',
      compareTitle: 'Versión actual → {{app}} {{version}}',
      compareDescription:
        'Las líneas que se eliminan en rojo y las que se añaden en verde. La versión actual permanece en el historial.',
      updated: 'Actualizada a la versión de {{app}} {{version}}.',
      kept: 'Se conservó tu versión. Cuando {{app}} tenga una más reciente, se mostrará aquí.',
      stale:
        'La habilidad o su nueva versión cambió mientras tanto. Vuelve a compararlas.',
      added: 'Añadida con {{app}} {{version}}',
      updatedNote: 'Actualizada con {{app}} {{version}}',
      deleteHint:
        'Viene con {{app}} y las actualizaciones posteriores no la vuelven a añadir.',
    },
    versions: {
      title: 'Versiones',
      description:
        'Cada guardado crea una nueva versión; los agentes siempre reciben la versión más reciente.',
      current: 'Actual',
      compare: 'Comparar',
      compareTitle: 'Versión {{version}} → versión {{current}}',
      compareDescription:
        'Líneas eliminadas desde entonces en rojo, añadidas en verde.',
      unchanged: 'sin cambios',
      restore: 'Restaurar',
      restoreTitle: '¿Restaurar versión {{version}}?',
      restoreDescription:
        'Se guarda nuevamente como la versión más nueva; los agentes la reciben en su próxima ejecución. No se pierde nada: la versión actual permanece en el historial.',
      restored: 'Versión restaurada {{version}} como versión {{current}}.',
      binaryFile: '[binario · {{size}} · {{hash}}]',
      executableFile: '[ejecutable]',
      loadFailed: 'No se pudieron cargar las versiones',
      compareFailed: 'No se pudo cargar esta versión para compararla',
    },
    filters: {
      all: 'Todas las habilidades',
      global: 'Adjuntas globalmente',
      notGlobal: 'No adjuntas globalmente',
      label: 'Adjunto global',
      clear: 'Borrar filtros',
    },
    globalMounted: 'Global',
    newForbidden: 'No puedes crear habilidades',
    newForbiddenHint:
      'Crear una habilidad requiere permiso para gestionar habilidades. Pídeselo a un administrador.',
    noMatch: 'Ninguna habilidad coincide con la búsqueda o los filtros.',
    search: 'Buscar por nombre o descripción',
    globalLoadFailed:
      'No se pudo cargar qué habilidades están adjuntas globalmente',
    globalUnknown: 'Desconocido',
  },
  runWait: {
    capacity:
      'Ranuras utilizadas aquí {{used}}/{{limit}}; {{detail}}; reportado gratis en todas las aplicaciones {{reportedFree}}',
    reasons: {
      updatePending:
        'Ejecutor esperando actualización; el nuevo trabajo está en pausa',
      pruning:
        'Ejecutor limpiando tienda compartida; el nuevo trabajo está en pausa',
      toolNotInstalled:
        'Ningún entorno de ejecución conectado tiene esta herramienta instalada',
      incompatible:
        'Los entornos de ejecución conectados no soportan esta carga de trabajo; actualización requerida',
      restricted:
        'Restricciones de políticas, directorios o variables del entorno de ejecución',
      unknown: 'La elegibilidad de la carga de trabajo no está establecida',
      agentArchived: 'El Agent está archivado',
      delayed: 'Programado para {{until}}',
      noRunnerOnline: 'Sin entorno de ejecución en línea',
      runnersOffline: 'Sus entornos de ejecución están fuera de línea',
      toolQuota: 'Cuota de la herramienta agotada; restablecimiento: {{until}}',
      toolUnavailable:
        'Herramienta no iniciada, deshabilitada o modelo solicitado no disponible ({{tool}})',
      noSharedRunner:
        'Sólo los entornos de ejecución personales de otras personas están en línea',
      missingFeatures: 'Ningún entorno de ejecución admite {{features}}',
      secretsNotAllowed:
        'Necesita un entorno de ejecución en equipo: {{variables}} es solo para entornos de ejecución en equipo',
      sameWorkActive:
        'A la espera de que termine la ejecución en curso de la misma tarea',
      concurrencyFull: 'Simultaneidad completa ({{active}}/{{limit}})',
      runnersBusy: 'Los entornos de ejecución compatibles están llenos',
      toolSlotsFull: 'Ranuras {{tool}} llenas ({{used}}/{{limit}})',
      setupRetrying: 'Falló su preparación; reintentando: {{detail}}',
      next: 'Siguiente para un entorno de ejecución gratuito',
    },
    unknown: 'En cola ({{reason}})',
    quotaResetUnknown: 'desconocido',
    unknownValue: '—',
  },
  access: {
    section: 'IA',
    businessSection: 'IA',
    businesses: {
      agents: {
        title: 'Agentes y habilidades',
        description: 'Los agentes del equipo y las habilidades que utilizan.',
        actions: {
          edit: {
            title: 'Cambiar agentes y habilidades',
            description:
              'Cambiar la configuración, habilidades y variables de un Agent, archivarlo, restaurarlo y eliminarlo, y editar habilidades. Un Agent no tiene ninguna capacidad más allá de la del editor.',
            related: 'Gestionar (propios)',
            relatedDescription:
              'Se aplica a los agentes que posee el usuario y a las habilidades que ha creado. Cambiar la configuración, habilidades y variables de un Agent, archivarlo, restaurarlo y eliminarlo, y editar habilidades. Un Agent no tiene ninguna capacidad más allá de la del editor.',
            relatedLabel: 'Agentes que poseo y habilidades que creé',
            relatedHint:
              'Agentes de los que soy propietario y habilidades que creé',
            all: 'Gestionar (todos)',
          },
        },
      },
      cli: {
        title: 'CLI de la aplicación',
        description:
          'Instalar y usar la CLI de la aplicación desde agentes de programación externos.',
        actions: {
          use: {
            title: 'Usar en agentes externos',
            description:
              'Descargar la CLI de la aplicación e iniciar sesión desde agentes de programación externos.',
            all: 'Usar en agentes externos',
          },
        },
      },
      mcpClient: {
        title: 'Clientes MCP',
        description: 'Conecta clientes de IA externos con una clave de API.',
        actions: {
          use: {
            title: 'Usar MCP',
            description:
              'Conectar clientes de IA externos a la aplicación mediante el acceso MCP, con los límites de los permisos del usuario.',
            all: 'Usar MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agentes',
        runners: 'Entornos de ejecución',
        prices: 'Uso',
        services: 'Servicios de modelos',
        skills: 'Habilidades',
        mcp: 'Acceso MCP',
        cliAccess: 'Acceso CLI',
      },
    },
    mcpSettings: {
      read: 'Ver configuración',
      manage: 'Administrar configuración',
    },
    cliSettings: {
      read: 'Ver configuración',
      manage: 'Administrar configuración',
    },
    actions: { read: 'Ver', manage: 'Administrar' },
    keyScopes: {
      agents: {
        title: 'Agentes',
        description:
          'Ver agentes, habilidades y ejecuciones; cambiar agentes y habilidades, cancelar y reintentar ejecuciones.',
      },
      runners: {
        title: 'Entornos de ejecución',
        description:
          'Ver entornos de ejecución y tokens de registro; gestionar entornos de ejecución.',
      },
      prices: {
        title: 'Uso',
        description:
          'Consultar el uso de todas las ejecuciones, y consultar o cambiar los precios de los modelos con los que se estiman los costes.',
      },
      services: {
        title: 'Servicios de modelos',
        description:
          'Ver los servicios de modelos y los modelos que ofrecen, nunca sus claves.',
      },
    },
  },
  me: {
    navigation: 'Agente',
    title: 'Agente',
    description:
      'Tus ajustes de agentes: el destino de las conversaciones nuevas, los entornos que has añadido y el consumo de tus ejecuciones.',
    refreshFailed: 'No se pudo actualizar. Se muestra lo que se cargó antes.',
    preferences: { title: 'Preferencias' },
    defaultAgent: {
      title: 'Mi agente predeterminado',
      description: 'Las conversaciones nuevas que inicies van a este agente.',
      none: 'Aún no tienes ningún agente disponible. Pide a un administrador que añada uno o que te permita chatear con alguno.',
    },
    effort: {
      title: 'Nivel de razonamiento',
      description:
        'El nivel de razonamiento en las conversaciones que inicies, salvo que elijas otro en la conversación. Si la herramienta de programación no lo admite, el agente usa su valor predeterminado.',
      label: 'Mi nivel de razonamiento',
      default: 'El valor predeterminado de cada agente',
      saved: 'Se ha guardado el nivel de razonamiento',
    },
    runner: {
      label: 'Preferencia de entorno de ejecución',
      description:
        'A qué entornos de ejecución van primero las ejecuciones de tus agentes de programación. Si están ocupados, sin conexión o no pueden ejecutarla, la toma el otro tipo. Se aplica a las ejecuciones que se pongan en cola a partir de ahora.',
      auto: 'Automático',
      personal: 'Primero mis entornos',
      team: 'Primero los entornos del equipo',
      saved: 'Se ha guardado la preferencia de entorno de ejecución',
    },
    runtimes: {
      title: 'Entornos de ejecución que he añadido',
      description:
        'Un entorno personal solo ejecuta tus propios trabajos; uno que compartiste con el equipo también ejecuta los del equipo.',
      askAdmin:
        'Para añadir un entorno de ejecución, consulta con un administrador.',
      add: 'Añadir un entorno de ejecución',
      shared: 'Compartido con el equipo',
      none: 'No has añadido ningún entorno de ejecución',
      noneHint:
        'Añade un entorno de ejecución para que los agentes trabajen en tu propio dispositivo.',
      loadFailed: 'No se pudieron cargar tus entornos de ejecución',
      status: {
        online: 'En línea',
        busy: 'Ocupado',
        low_disk: 'Poco espacio en disco',
        offline: 'Sin conexión',
        revoked: 'Revocado',
        upgrade_required: 'Requiere actualización',
        updatePending: 'Esperando actualización',
        pruning: 'Limpiando',
      },
    },
    usage: {
      title: 'Mi consumo',
      description: 'Consumo de tus ejecuciones durante los últimos 30 días.',
      runs: 'Ejecuciones',
      tokens: 'Fichas',
      cost: 'Costo estimado',
      agent: 'Agente',
      unknownAgent: 'Agente eliminado',
      unpriced:
        'El costo estimado cubre {{priced}} de {{total}} ejecuciones; las demás usaron modelos sin precio.',
      none: 'No tienes ejecuciones en los últimos 30 días',
      noneHint:
        'El uso de tus ejecuciones aparecerá aquí cuando trabajes con un agente.',
      loadFailed: 'No se pudo cargar tu consumo',
    },
  },
  format: {
    accountWindow: 'Cuenta',
    days: '{{count}} d',
    hours: '{{count}} h',
    minutes: '{{count}} min',
    seconds: '{{count}} s',
    hoursMinutes: '{{hours}} h {{minutes}} min',
    minutesSeconds: '{{minutes}} min {{seconds}} s',
  },
  pagination: {
    previous: 'Anterior',
    next: 'Siguiente',
    page: 'Página {{page}} de {{pages}}',
    total: '{{count}} en total',
  },
  cli: {
    menuLabel: 'Usar {{appName}} en un agente',
    dialogTitle: 'Usar {{appName}} en un agente',
    dialogDescription:
      'Instala la CLI {{bin}} para que tu agente de programación local (Claude Code, Codex, T3 Code, etc.) acceda a {{appName}} con tus permisos.',
    readOnlyBadge: 'Solo operaciones de lectura',
    disabledTitle: 'El acceso CLI no está activado',
    disabledDescription:
      'Esta aplicación aún no tiene activado el acceso externo por CLI. Cuando lo esté, los miembros podrán instalar la CLI e iniciar sesión desde agentes de programación externos.',
    later: 'Más tarde',
    enableNow: 'Activar el acceso CLI ahora',
    enabledToast: 'Acceso CLI activado',
    usePermissionHint:
      'Tu rol no incluye «Usar en agentes externos», por lo que no se genera un token de descarga temporal aquí. Solicita ese permiso para iniciar sesión desde el navegador o conéctate con una clave de API abajo.',
    unavailableDescription:
      'Esta instancia aún no tiene un paquete distribuible de la CLI {{bin}}.',
    unavailableTitle:
      'El paquete de la CLI de la aplicación aún no se ha compilado',
    unavailableHint:
      'Ejecuta el siguiente comando de compilación para generar el paquete universal de la CLI {{bin}} en storage/runners/dist (o enlázalo localmente durante el desarrollo). Las compilaciones de producción lo hacen automáticamente.',
    buildUniversalLabel: 'Generar un paquete distribuible de la CLI',
    linkLocalLabel: 'O enlazar la CLI localmente para el desarrollo',
    prerequisites:
      'Requiere Node.js 24 o posterior. El token de descarga temporal es válido durante 30 minutos (hasta {{maxDownloads}} descargas).',
    regenerateToken: 'Regenerar token',
    mintingToken: 'Generando el token de descarga temporal…',
    tokenError: 'No se pudo generar el token de descarga de la CLI.',
    tabs: {
      agent: 'Prompt para el agente',
      manual: 'Configuración manual',
      apiKey: 'Modo clave de API',
    },
    agentTabHint:
      'Pega este prompt en Claude Code, Codex o T3 Code para instalar la CLI, vincular las habilidades e iniciar sesión:',
    apiKeyTabHint:
      'Para servidores sin interfaz, canalizaciones de CI o automatización restringida, autentícate con una clave de API usando {{prefix}}_SERVER y {{prefix}}_API_KEY.',
    manageKeys: 'Administrar claves de API',
    promptIntro:
      'Configura la CLI de {{appName}} (`{{bin}}`) en este equipo para poder trabajar con {{appName}} en {{serverUrl}}.',
    promptSteps: {
      checkNode:
        'Comprueba que Node.js 24 o posterior esté instalado (en Windows, ejecútalo dentro de WSL).',
      install:
        'Instala la CLI con este token de descarga temporal (trátalo como un secreto y no lo repitas en tu respuesta):\n{{installCommand}}',
      skills:
        'Instala las habilidades incluidas en la CLI con `{{bin}} skills install`.',
      login:
        'Ejecuta `{{loginCommand}}` y dame el enlace de verificación y el código para aprobarlo en mi navegador.',
      verify:
        'Termina con `{{bin}} whoami` y `{{bin}} --help` para confirmar la conexión.',
    },
    platforms: { unix: 'macOS / Linux', windows: 'Windows (WSL)' },
    wslNote: 'En Windows, ejecuta estos comandos dentro de WSL Ubuntu.',
    steps: {
      install: 'Instala la CLI',
      login: 'Inicia sesión en el navegador',
      skills: 'Instala las habilidades incluidas para agentes',
      verify: 'Verifica la sesión y consulta los comandos',
    },
  },
  mcp: {
    title: 'Acceso MCP',
    menu: 'MCP',
    description:
      'Expone las API de negocio de esta aplicación a clientes de IA externos mediante el protocolo estándar MCP. Se aplican la autenticación de la cuenta, los permisos del rol y las reglas por fila.',
    status: {
      enabled: 'Activado',
      disabled: 'Desactivado',
      readOnly: 'Solo lectura',
    },
    readOnlyAccess:
      'Tienes el permiso «Ver configuración». Para cambiar la configuración de MCP necesitas «Administrar configuración».',
    storeDisabled:
      'El almacén de configuración está desactivado, por lo que estos ajustes proceden de la configuración del despliegue y no se pueden cambiar aquí.',
    loadFailed: 'No se pudo cargar la configuración del acceso MCP',
    enable: {
      title: 'Activar el acceso MCP',
      description:
        'Mientras está desactivado, el punto de conexión {{path}} responde con 404. Puedes elegir los módulos de abajo antes de activarlo.',
    },
    readOnly: {
      title: 'Solo operaciones de lectura',
      description:
        'Si se activa, los clientes MCP solo pueden leer datos; no pueden escribir ni cambiar estados.',
    },
    endpoint: {
      title: 'Punto de conexión MCP',
      description:
        'Conéctate con una clave de API. Los miembros y las claves restringidas necesitan el permiso de negocio «Usar MCP».',
      copy: 'Copiar punto de conexión',
      copied: 'Punto de conexión copiado',
      guide: 'Guía de configuración',
    },
    metaTools: 'Metaherramientas integradas:',
    excludedNote:
      'Las acciones que no se pueden ejecutar desde la línea de comandos nunca se ofrecen por MCP. Las de alto riesgo solo funcionan con una clave en la que se hayan seleccionado expresamente.',
    modules: {
      title: 'Acceso a módulos',
      description:
        'Define qué módulos están abiertos. Una acción solo está disponible si tanto el usuario como la clave de API tienen permiso.',
      open: 'Módulos abiertos: {{open}} / {{total}}',
      readOnlyBanner:
        '«Solo operaciones de lectura» está activado: el número de acciones de cada módulo no incluye las de escritura.',
      search: 'Buscar módulos por nombre o ID…',
      clearSearch: 'Borrar búsqueda',
      business: 'Módulos de negocio',
      system: 'Módulos de sistema y administración',
      groupOpen: 'Abiertos: {{open}} / {{total}}',
      blocked: 'Bloqueado',
      actionCount: 'Disponibles: {{count}}',
      viewActions: 'Ver acciones',
      hideActions: 'Ocultar acciones',
      noMatch: 'Ningún módulo coincide.',
      empty: 'Ningún módulo ofrece acciones todavía',
      emptyHint:
        'Los módulos aparecen aquí cuando un plugin instalado ofrece acciones.',
      read: 'LECTURA',
      write: 'ESCRITURA',
    },
    securityHint:
      'Consejo de seguridad: para limitar más un cliente externo concreto (por ejemplo, ver tickets, pero no modificarlos), emite para él en «Claves de API» una clave restringida con los permisos mínimos.',
    unsaved: {
      badge: 'Sin guardar',
      message: 'La configuración del acceso MCP tiene cambios sin guardar',
      reset: 'Restablecer',
      save: 'Guardar',
      saved: 'Guardado; el cambio se aplica de inmediato.',
      conflict:
        'Otra persona ha modificado la configuración mientras editabas. Se muestran los ajustes más recientes; vuelve a hacer tu cambio.',
    },
    dialog: {
      menuLabel: 'Usar en un cliente MCP',
      title: 'Usar {{appName}} en un cliente MCP',
      description:
        'Conecta esta aplicación a un cliente de IA externo con tu clave de API; solo accederá a lo que permitan los permisos de tu rol y el alcance de la clave.',
      disabledTitle: 'El acceso MCP no está activado',
      disabledDescription:
        'Esta aplicación aún no tiene activado el acceso MCP. Cuando lo esté, los clientes externos podrán conectarse mediante el punto de conexión estándar Streamable HTTP.',
      later: 'Más tarde',
      enableNow: 'Activar el acceso MCP ahora',
      enabled: 'Acceso MCP activado',
      step1: 'Punto de conexión MCP',
      readOnlyBadge: 'Solo operaciones de lectura',
      step2: 'Prepara una clave de API',
      step2Hint:
        'Crea una clave de API restringida solo con «Usar MCP» y las acciones que necesite el cliente.',
      manageKeys: 'Administrar claves de API',
      step3: 'Configuración del cliente',
      copySnippet: 'Copiar configuración',
      snippetCopied: 'Configuración copiada',
      copyPrompt: 'Copiar prompt',
      promptCopied: 'Prompt copiado',
      tools: 'Herramientas disponibles tras conectarse:',
      tabs: {
        claudeCode: 'Claude Code',
        cursor: 'Cursor',
        codex: 'Codex',
        opencode: 'OpenCode',
        prompt: 'Prompt genérico',
      },
      snippets: {
        claudeCodeCli:
          '# Opción 1: añadirlo desde la línea de comandos (recomendado)',
        claudeCodeFile: '# Opción 2: escribirlo en el .mcp.json del proyecto',
        cursor:
          '// Escríbelo en .cursor/mcp.json (proyecto) o ~/.cursor/mcp.json (global)',
        keyEnv: '# Guarda la clave de API en la variable de entorno {{env}}',
        codexCli: '# Opción 1: añadirlo desde la línea de comandos',
        codexFile: '# Opción 2: escribirlo en ~/.codex/config.toml',
        opencodeFile:
          '# Escríbelo en opencode.json (proyecto) o ~/.config/opencode/opencode.json (global)',
        prompt:
          'Añade esta aplicación NocoBase como servidor MCP en tu configuración personal, a nivel de usuario, para poder usar sus herramientas:\n\n- Nombre: {{name}}\n- Transporte: Streamable HTTP (remoto, sin estado y sin OAuth)\n- URL: {{url}}\n- Autenticación: cada solicitud envía la cabecera "Authorization: Bearer {{key}}"\n\nPasos:\n1. Sigue tu propia documentación para añadir un servidor MCP remoto y escribe la configuración anterior en tu archivo de configuración de usuario, nunca en un archivo de un proyecto o repositorio compartido. Deja {{key}} exactamente como está.\n2. Dime la ruta completa del archivo que has modificado, el campo que contiene la cabecera y que debo sustituir ahí {{key}} por mi propia clave de API.\n3. No me pidas nunca la clave de API en el chat, ni la muestres o repitas.\n4. Espera a que te diga que ya la he puesto. Después, recarga la configuración si tu cliente lo necesita, conéctate y enumera las herramientas del servidor para comprobar que funciona: deberías ver list_modules, list_actions e invoke_action.',
      },
    },
  },
  cliSettings: {
    title: 'Acceso CLI',
    menu: 'CLI',
    description:
      'Permite a los miembros instalar y usar la CLI de la aplicación desde agentes de programación externos y terminales, con autenticación de cuenta, permisos de rol y reglas por fila.',
    status: {
      enabled: 'Activado',
      disabled: 'Desactivado',
      readOnly: 'Solo lectura',
    },
    readOnlyAccess:
      'Puedes ver la configuración del acceso CLI. Para realizar cambios necesitas el permiso «Administrar configuración».',
    storeDisabled:
      'El almacén de configuración está desactivado, por lo que estos ajustes proceden de la configuración del despliegue y no se pueden cambiar aquí.',
    loadFailed: 'No se pudo cargar la configuración del acceso CLI',
    enable: {
      title: 'Activar el acceso externo por CLI',
      description:
        'Mientras está desactivado, se rechazan la instalación externa de la CLI, el descubrimiento del manifiesto y las llamadas directas de CLI; los entornos de ejecución alojados y los agentes en línea no se ven afectados. Puedes configurar el nombre del comando y los módulos abajo antes de activarlo.',
    },
    readOnly: {
      title: 'Solo operaciones de lectura',
      description:
        'Si se activa, los clientes CLI externos solo pueden ejecutar comandos de lectura; los de escritura se ocultan y se rechazan.',
    },
    brand: {
      binLabel: 'Nombre del comando CLI',
      binFormatError:
        'Usa entre 2 y 32 letras minúsculas, dígitos o guiones, empezando por una letra.',
      binReservedError:
        '«{{bin}}» está reservado para evitar conflictos con comandos habituales del sistema. Elige otro nombre.',
      binNotEditable:
        'Esta aplicación distribuye su CLI mediante un paquete npm externo, por lo que el nombre del comando queda fijado por ese paquete.',
      envPrefixHint:
        'Las variables de entorno usan {{prefix}}_SERVER y {{prefix}}_API_KEY.',
      displayNameLabel: 'Nombre visible de la CLI',
      displayNameHint:
        'Se muestra en el diálogo de instalación, la ayuda y las habilidades de agentes. Déjalo vacío para usar «{{fallback}}».',
      renameWarning:
        'Cambiar el nombre del comando de {{from}} a {{to}} surtirá efecto en las nuevas instalaciones y actualizaciones. Los usuarios actuales pueden ejecutar «{{from}} update» para cambiar a «{{to}}».',
    },
    install: {
      title: 'Script de instalación',
      description:
        'Los miembros necesitan el permiso «Usar en agentes externos» en Operaciones de negocio para generar tokens de descarga temporales e iniciar sesión.',
      notBuilt: 'Sin compilar',
      copy: 'Copiar comando',
      copied: 'Comando copiado',
      guide: 'Guía de configuración',
    },
    builtInCommands: 'Comandos integrados:',
    excludedNote:
      'Las rutas excluidas del manifiesto de CLI nunca se exponen; las operaciones de alto riesgo requieren permisos explícitos.',
    modules: {
      title: 'Acceso a módulos',
      description:
        'Define qué módulos pueden descubrir e invocar los clientes CLI externos. Un comando solo funciona si el usuario también tiene permiso.',
      open: 'Módulos abiertos: {{open}} / {{total}}',
      readOnlyBanner:
        '«Solo operaciones de lectura» está activado: el recuento de comandos de cada módulo no incluye los de escritura.',
      search: 'Buscar módulos o comandos…',
      clearSearch: 'Borrar búsqueda',
      business: 'Módulos de negocio',
      system: 'Módulos de sistema y administración',
      groupOpen: 'Abiertos: {{open}} / {{total}}',
      blocked: 'Bloqueado',
      commandCount: 'Comandos: {{count}}',
      viewCommands: 'Ver comandos',
      hideCommands: 'Ocultar comandos',
      noMatch: 'Ningún módulo ni comando coincide.',
      empty: 'Ningún módulo ofrece comandos CLI todavía',
      emptyHint:
        'Los módulos aparecen aquí cuando un plugin instalado ofrece comandos CLI.',
      read: 'LECTURA',
      write: 'ESCRITURA',
    },
    securityHint:
      'Consejo de seguridad: para limitar más un script o agente externo (por ejemplo, leer registros sin modificarlos), emite una clave de API restringida con los permisos mínimos en «Claves de API».',
    unsaved: {
      badge: 'Sin guardar',
      message: 'La configuración del acceso CLI tiene cambios sin guardar',
      reset: 'Restablecer',
      save: 'Guardar',
      saved: 'Guardado; el cambio se aplica de inmediato.',
      conflict:
        'Otra persona ha modificado la configuración mientras editabas. Se muestran los ajustes más recientes; vuelve a hacer tu cambio.',
    },
  },
};

export default esES;
