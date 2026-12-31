import type { SchedulerResource } from './en-US.js';

const esES: SchedulerResource = {
  // Titles the server registers with the authorization catalog, which resolve in this plugin's namespace.
  authorization: { title: 'Programaciones', read: 'Leer', manage: 'Gestionar' },
  nav: { automation: 'Automatización', schedules: 'Programaciones' },
  page: {
    title: 'Programaciones',
    description:
      'Supervisa y controla las tareas de negocio y de mantenimiento del sistema registradas en @nocobase/jobs.',
    loadFailed: 'No se pudieron cargar las programaciones',
    loading: 'Cargando…',
    retry: 'Reintentar',
    reset: 'Restablecer',
    refresh: 'Actualizar',
    filters: 'Filtros',
    newTask: 'Nueva tarea (fase 2)',
    newTaskHint:
      'Crear tareas en esta página llegará en una versión posterior.',
    close: 'Cerrar',
    done: 'Listo',
    copied: 'Copiado',
    loadMore: 'Cargar más',
    none: '—',
    tabs: { tasks: 'Tareas', runs: 'Ejecuciones', config: 'Configuración' },
  },
  visibility: { business: 'Negocio', system: 'Mantenimiento del sistema' },
  scheduleStatus: {
    active: 'Activa',
    paused: 'En pausa',
    inactive: 'Eliminada del código',
  },
  tasks: {
    attention: {
      title_one: '{{count}} tarea falló en su última ejecución:',
      title_other: '{{count}} tareas fallaron en su última ejecución:',
      title_many: '{{count}} tareas fallaron en su última ejecución:',
      first: '{{title}} ({{reason}})',
      open: 'Ver detalles y reintentar',
    },
    kpi: {
      all: 'Todas las tareas',
      allSub: 'Negocio {{business}} · Sistema {{system}}',
      enabled: 'Activas',
      enabledSub: 'En pausa {{paused}}',
      attention: 'Requieren atención',
      attentionSub: 'Última ejecución fallida',
      healthy: 'Todo funciona correctamente',
      next: 'Próxima ejecución',
      nextNone: 'Nada previsto',
    },
    segments: {
      label: 'Tipo de tarea',
      all: 'Todas',
      business: 'Negocio',
      system: 'Mantenimiento del sistema',
    },
    state: {
      label: 'Estado',
      all: 'Todos los estados',
      enabled: 'Activa',
      paused: 'En pausa',
      attention: 'Requiere atención',
      inactive: 'Eliminada del código',
    },
    search: 'Buscar por nombre, scope o job',
    columns: {
      task: 'Tarea y ámbito',
      rule: 'Regla',
      next: 'Próxima ejecución',
      last: 'Última ejecución',
      actions: 'Acciones',
    },
    noMatch: 'Ninguna tarea coincide con estos filtros',
    neverRan: 'Nunca se ha ejecutado',
    readOnly: {
      active: 'Solo lectura · Activa',
      paused: 'Solo lectura · En pausa',
      inactive: 'Eliminada del código',
    },
    readOnlyHint:
      'Su código no permite pausarla ni ejecutarla desde esta página.',
    note: 'Las tareas son de solo lectura salvo que su código defina `pausable` o `manualTrigger`. Los trabajos internos en segundo plano que se ejecutan cada pocos segundos no se muestran.',
  },
  empty: {
    title: 'Aún no hay tareas programadas',
    description:
      'Las tareas aparecen aquí cuando un plugin o la aplicación las registra con `scheduleExecutor.addJob()` de `@nocobase/jobs` y define `meta.visibility`. Reinicia la aplicación después de añadir una.',
  },
  actions: {
    cancel: 'Cancelar',
    enable: 'Reanudar «{{title}}»',
    disable: 'Pausar «{{title}}»',
    paused: '«{{title}}» pausada.',
    resumed: '«{{title}}» reanudada.',
    toggleFailed: 'No se pudo cambiar la tarea.',
    pause: {
      title: '¿Pausar «{{title}}»?',
      description:
        'Deja de ejecutarse según la programación hasta que alguien la reanude. Una ejecución en curso no se cancela. La pausa se mantiene tras reinicios y nuevos despliegues.',
      confirm: 'Pausar',
    },
    run: {
      label: 'Ejecutar ahora',
      aria: 'Ejecutar «{{title}}» ahora',
      title: '¿Ejecutar esta tarea ahora?',
      description:
        'Ejecuta «{{title}}» ({{scope}} · {{jobName}}) una vez ahora. La ejecución se registra como manual y se audita; la programación no cambia.',
      confirm: 'Ejecutar ahora',
      started: 'Se inició una ejecución de «{{title}}».',
      failed: 'No se pudo ejecutar la tarea.',
    },
    retry: {
      label: 'Reintentar',
      again: 'Ejecutar de nuevo',
      title: '¿Ejecutar de nuevo esta tarea?',
      description:
        'Inicia una nueva ejecución manual de «{{title}}». La ejecución fallida permanece tal cual en el historial.',
      confirm: 'Ejecutar de nuevo',
      started: 'Se inició una nueva ejecución de «{{title}}».',
      failed: 'No se pudo reintentar la ejecución.',
    },
    errors: {
      alreadyRunning:
        'La tarea sigue en ejecución y no permite ejecuciones superpuestas; inténtalo de nuevo cuando termine.',
      operationDisabled: 'El código de la tarea no permite esta acción.',
      notRetryable:
        'Solo se puede volver a ejecutar una ejecución fallida o interrumpida.',
      inactive: 'El código ya no registra esta tarea.',
      unavailable:
        'El ejecutor de la tarea no está disponible en esta instancia ahora mismo.',
    },
  },
  detail: {
    back: 'Volver a las tareas',
    notFound: 'No se pudo cargar esta tarea',
    readOnly: 'Solo lectura',
    running: 'En ejecución',
    inactive:
      'Su código ya no registra esta tarea, por lo que no se ejecuta. Su historial se conserva.',
    facts: 'Regla e información de ejecución',
    syncedFromCode: 'Sincronizada desde el código al iniciar',
    scope: 'Scope / nombre del job',
    rule: 'Regla',
    timezone: 'Zona horaria',
    backend: 'Backend',
    policy: 'Lo que puede hacer esta página',
    policyReadOnly: 'Solo lectura (no se puede pausar ni ejecutar manualmente)',
    pausable: 'Se puede pausar',
    notPausable: 'No se puede pausar',
    manual: 'Se puede ejecutar manualmente',
    notManual: 'No se puede ejecutar manualmente',
    overlap: 'Si la ejecución anterior sigue en curso',
    overlaps: {
      skip: 'Omitir esta ejecución',
      allow: 'Ejecutar de todos modos',
    },
    totals: 'Ejecuciones / correctas',
    totalsValue: '{{runs}} / {{succeeded}}',
    upcoming: 'Próximas 3 ejecuciones previstas',
    noUpcoming:
      'Nada previsto: la tarea está en pausa o el código ya no la registra.',
    runs: 'Ejecuciones de esta tarea',
    runsHint:
      'Abre una ejecución para ver su cronología y su resumen censurado.',
  },
  runs: {
    task: 'Tarea',
    status: 'Estado',
    trigger: 'Disparador',
    range: 'Periodo',
    allTasks: 'Todas las tareas',
    allStatuses: 'Todos los estados',
    allTriggers: 'Todos los disparadores',
    ranges: {
      day: 'Últimas 24 horas',
      week: 'Últimos 7 días',
      month: 'Últimos 30 días',
      quarter: 'Últimos 90 días',
      all: 'Todo el periodo',
    },
    columns: {
      time: 'Hora prevista',
      task: 'Tarea',
      trigger: 'Disparador',
      status: 'Estado',
      duration: 'Duración',
      summary: 'Resumen / motivo',
      actions: 'Acciones',
    },
    details: 'Detalles',
    detailsOf: 'Detalles de la ejecución de {{title}} a las {{time}}',
    noRuns: 'Ninguna ejecución coincide con estos filtros',
    kept_one: 'El historial se conserva {{count}} día',
    kept_other: 'El historial se conserva {{count}} días',
    kept_many: 'El historial se conserva {{count}} días',
    loadFailed: 'No se pudieron cargar las ejecuciones',
    empty: 'Aún no hay ejecuciones',
    emptyHint: 'Cada ejecución aparece aquí con su resultado.',
    emptyInRange: 'No hay ejecuciones en este intervalo',
    emptyInRangeHint:
      'Elija un intervalo más largo para ver ejecuciones anteriores.',
  },
  trigger: {
    scheduled: 'Programada',
    manual: 'Manual',
    manualBy: 'Manual · usuario {{user}}',
  },
  status: {
    pending: 'En cola',
    running: 'En ejecución',
    succeeded: 'Correcta',
    failed: 'Fallida',
    skipped: 'Omitida',
    interrupted: 'Interrumpida',
    waiting: 'Esperando el resultado',
    cancelled: 'Cancelada',
    timed_out: 'Tiempo agotado',
    triggered: 'Disparada (registro antiguo)',
  },
  errors: {
    SCHEDULE_ACCESS_REQUIRED: 'No tienes permiso para ver las programaciones.',
    SCHEDULE_MANAGE_REQUIRED:
      'No tienes permiso para gestionar las programaciones.',
    SCHEDULE_NOT_FOUND: 'No se encontró la tarea.',
    OCCURRENCE_NOT_FOUND: 'No se encontró la ejecución.',
    SCHEDULER_CONFIG_READ_ONLY:
      'La configuración de esta aplicación no se puede cambiar mientras está en funcionamiento.',
  },
  reason: {
    paused: 'Omitida: la tarea estaba en pausa',
    overlap: 'Omitida: la ejecución anterior seguía en curso',
    'lease-expired':
      'Interrumpida: su instancia dejó de responder y otra tomó el relevo',
    interrupted: 'Interrumpida: la aplicación se detuvo',
    'handler-not-registered': 'Ninguna instancia tenía el código de esta tarea',
    'execute-failed': 'La tarea falló; consulta el registro del servidor',
    'never-started': 'Ninguna instancia recogió esta ejecución',
  },
  run: {
    timeline: 'Cronología',
    planned: 'Prevista',
    started: 'Iniciada',
    end: {
      succeeded: 'Correcta',
      failed: 'Fallida',
      skipped: 'Omitida',
      interrupted: 'Interrumpida',
      unfinished: 'Aún no ha terminado',
      finished: 'Terminada',
    },
    notYet: 'Aún en curso',
    duration: 'Tardó {{duration}}',
    reason: 'Motivo (censurado)',
    summary: 'Lo que devolvió la tarea (censurado)',
    noSummary: 'No devolvió nada',
    copyJson: 'Copiar JSON',
    executions_one: 'Entregada {{count}} vez.',
    executions_other:
      'Entregada {{count}} veces: otra instancia la retomó o la reintentó.',
    executions_many:
      'Entregada {{count}} veces: otra instancia la retomó o la reintentó.',
  },
  config: {
    backend: {
      title: 'Backend de programación (@nocobase/jobs)',
      reachable: 'Backend compartido · accesible',
      unreachable: 'Backend compartido · no accesible',
      unverified: 'Backend compartido · sin verificar',
      single: 'Solo una instancia',
      configuration: 'Configuración de Jobs',
      builtIn: 'memory (valor integrado por defecto)',
      adapter: 'Adaptador',
      multiInstance: 'Varias instancias',
      supported:
        'Compatible (cola compartida, cada ejecución en una instancia)',
      unsupported: 'No compatible (memoria de un solo proceso)',
      stateDirectory: 'Directorio de estado',
      connection: 'Conexión',
      namespace: 'Espacio de nombres',
      concurrency: 'Concurrencia / intentos',
      clusterNote:
        'Las reglas y las ejecuciones manuales se comparten entre todas las instancias, y cada ejecución ocurre en una de ellas.',
      memoryNote:
        'El modo memory es adecuado para desarrollo y despliegues de una sola instancia. Para ejecutar varias instancias, instala `@nocobase/app-plugin-jobs-redis` y cambia el backend en `config.yml`:',
    },
    queues: {
      title: 'Estado de las colas',
      empty: 'No hay ninguna cola de trabajos activa en esta instancia.',
      noCounts: 'Este backend no informa recuentos.',
      unreachable:
        'Esta instancia no pudo leer las colas de trabajos ahora mismo; consulta el registro del servidor.',
      waiting: 'En espera {{count}}',
      active: 'Activos {{count}}',
      delayed: 'Retrasados {{count}}',
      failed: 'Fallidos {{count}}',
    },
    retention: {
      title: 'Conservación del historial',
      description:
        'Se define con `scheduler.retentionDays` y `scheduler.maxOccurrencesPerSchedule`. La tarea de sistema integrada «Limpiar el historial de programaciones» elimina cada día las ejecuciones antiguas.',
      label: 'Conservar ejecuciones durante',
      days_one: '{{count}} día',
      days_other: '{{count}} días',
      days_many: '{{count}} días',
      custom: 'Días',
      maxLabel: 'Máximo de ejecuciones conservadas por tarea',
      maxHint:
        '100–50.000; las ejecuciones fallidas dentro del periodo de conservación se conservan primero.',
      invalid:
        'Introduce números enteros: de 1 a 3.650 días y de 100 a 50.000 ejecuciones por tarea.',
      save: 'Guardar',
      saved: 'Conservación guardada.',
      saveFailed: 'No se pudo guardar la conservación.',
      conflict:
        'Otra persona cambió la configuración antes; se ha vuelto a cargar. Inténtalo de nuevo.',
      shadowed:
        'Guardado, pero una variable de entorno sigue fijando el valor en uso.',
      restore: 'Restablecer valores por defecto',
      restored: 'Conservación restablecida a los valores del despliegue.',
      source: 'Origen: {{source}}',
    },
    sources: {
      default: 'Por defecto',
      config: 'config.yml',
      environment: 'Variable de entorno',
      environmentNamed: 'Variable de entorno {{env}}',
      store: 'Guardado en esta página',
      code: 'Código',
    },
    readonly: {
      permission: 'Necesitas el permiso Gestionar para cambiarlo.',
      storeDisabled:
        'Esta aplicación no guarda ajustes en tiempo de ejecución; cámbialo en config.yml.',
      locked: 'El despliegue bloquea este ajuste.',
      shadowedByEnv: 'Lo define una variable de entorno.',
      notWritable:
        'La configuración de la aplicación no permite que esta página lo cambie; defínelo en config.yml.',
    },
    safety: {
      title: 'Valores seguros por defecto y sincronización automática',
      declare:
        'Las tareas se declaran en el código con `scheduleExecutor.addJob()` de `@nocobase/jobs`; `meta.visibility` las añade a esta página.',
      readOnly:
        '**Solo lectura por defecto** (`pausable: false`, `manualTrigger: false`): solo una tarea cuyo código lo permita muestra un interruptor o «Ejecutar ahora», y solo a administradores con Gestionar.',
      sync: 'Cada inicio sincroniza las tareas añadidas, modificadas y eliminadas y limpia sus reglas. No hace falta ejecutar ningún comando.',
      idempotent:
        'Una tarea con efectos fuera de la aplicación debería ser idempotente: en casos poco frecuentes una ejecución puede ocurrir dos veces.',
      autoPrune:
        'archiva las tareas de plugins que ya no se cargan: {{value}} ({{source}}).',
      on: 'activado',
      off: 'desactivado',
    },
  },
  every: {
    milliseconds_one: 'Cada {{count}} milisegundo',
    milliseconds_other: 'Cada {{count}} milisegundos',
    milliseconds_many: 'Cada {{count}} milisegundos',
    seconds_one: 'Cada segundo',
    seconds_other: 'Cada {{count}} segundos',
    seconds_many: 'Cada {{count}} segundos',
    minutes_one: 'Cada minuto',
    minutes_other: 'Cada {{count}} minutos',
    minutes_many: 'Cada {{count}} minutos',
    hours_one: 'Cada hora',
    hours_other: 'Cada {{count}} horas',
    hours_many: 'Cada {{count}} horas',
    days_one: 'Cada día',
    days_other: 'Cada {{count}} días',
    days_many: 'Cada {{count}} días',
  },
  cron: {
    everyMinute: 'Cada minuto',
    everyMinutes: 'Cada {{count}} minutos',
    everyHour: 'Cada hora en el minuto {{minute}}',
    everyHours: 'Cada {{count}} horas',
    daily: 'Todos los días a las {{time}}',
    weekdays: 'De lunes a viernes a las {{time}}',
    weekly: 'Cada {{day}} a las {{time}}',
    monthly: 'El día {{day}} de cada mes a las {{time}}',
  },
};

export default esES;
