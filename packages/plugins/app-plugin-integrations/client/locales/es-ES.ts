import type { IntegrationsResource } from './en-US.js';

const esES: IntegrationsResource = {
  navigation: {
    integrations: 'Integraciones',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connections: 'Conexiones',
    connectionsDescription:
      'Credenciales, estado y ejecuciones de cada conexión con una plataforma externa',
    connectionDetail: 'Conexión',
    connectIntegration: 'Conectar una plataforma',
  },
  page: {
    connectHint: 'Introduce sus credenciales para conectar esta plataforma.',
    title: 'Conexiones',
    description:
      'Cada conexión con una plataforma externa: si funciona, el último error y lo que ha ejecutado.',
    loading: 'Cargando conexiones…',
    loadFailed: 'No se han podido cargar las conexiones.',
    empty:
      'Todavía no hay plataformas que conectar. Cuando se registre en la aplicación un plugin de plataforma, como Slack o GitHub, aparecerá aquí.',
    otherGroup: 'Otras',
    purposeSeparator: ' · ',
    integrationMissing: 'Plugin de la plataforma no registrado',
  },
  actions: {
    connect: 'Conectar',
    retry: 'Reintentar',
    testConnection: 'Probar conexión',
    runs: 'Ejecuciones',
    delete: 'Desconectar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    manage: 'Gestionar',
    view: 'Ver',
    saveConnection: 'Guardar conexión',
  },
  columns: {
    name: 'Nombre',
    account: 'Cuenta',
    integration: 'Plataforma',
    state: 'Estado',
    lastError: 'Último error',
    checkedAt: 'Última comprobación',
    actions: 'Acciones',
  },
  state: {
    notConnected: 'Sin conectar',
    disabled: 'Desactivada',
    ok: 'Conectada',
    error: 'Error',
    off: 'Sin comprobar',
    unchecked: 'Sin comprobar',
    failures: '{{count}} fallos seguidos',
    pausedUntil: 'En pausa hasta {{time}}',
  },
  test: {
    succeeded: 'La conexión funciona.',
    failed: 'La prueba de conexión ha fallado.',
    skipped: 'Hay otra ejecución en curso; inténtalo de nuevo en un momento.',
    capabilitiesMissing:
      'Conectado, pero a algunas funciones les faltan permisos.',
  },
  form: {
    setupSteps: 'Pasos de configuración',
    integration: 'Plataforma',
    enabled: 'Activada',
    noForm:
      'El plugin de esta plataforma no añade aquí un formulario de ajustes, así que solo se puede cambiar si está activada.',
    saved: 'Conexión guardada.',
    savedConnected: 'Guardada y conectada.',
    savedTestFailed: 'Guardada, pero la prueba de conexión falló.',
    savedCapabilitiesMissing:
      'Guardado y conectado, pero a algunas funciones les faltan permisos.',
    saveBeforeTest: 'Hay cambios sin guardar. Guárdalos para probarlos.',
    saveFailed: 'No se ha podido guardar la conexión.',
    forbidden: 'No tienes permiso para cambiar conexiones.',
    invalidSettings: 'Algunos ajustes no son válidos.',
    secretsNotConfigured:
      'El servidor no tiene claves secretas configuradas (SECRETS_KEYS), así que no se pueden guardar credenciales.',
    secretUnavailable:
      'Las credenciales guardadas no se pueden abrir con las claves configuradas. Vuelve a introducirlas.',
  },
  secret: {
    cleared: 'Se borrará',
    keepPlaceholder: 'Guardado. Déjalo vacío para conservarlo.',
    clear: 'Borrar',
    undoClear: 'Conservar',
    required: 'Obligatorio.',
    generate: 'Generar',
    generated:
      'Cópialo en la plataforma antes de guardar: una vez guardado, no se vuelve a mostrar.',
  },
  runs: {
    title: 'Ejecuciones de {{name}}',
    description:
      'Las sincronizaciones y extracciones más recientes, conservadas 30 días.',
    loadFailed: 'No se han podido cargar las ejecuciones.',
    empty: 'Todavía no se ha ejecutado nada.',
    total: '{{total}} ejecuciones',
    pageOf: 'Página {{page}} de {{pageCount}}',
    previousPage: 'Página anterior',
    nextPage: 'Página siguiente',
    kind: 'Tipo',
    state: 'Estado',
    startedAt: 'Inicio',
    detail: 'Resultado',
    states: {
      running: 'En curso',
      succeeded: 'Correcta',
      failed: 'Fallida',
      skipped: 'Omitida',
    },
    kinds: {
      test: 'Prueba',
      sync: 'Sincronización',
      pull: 'Descarga',
      templates: 'Plantillas',
      gateway: 'Conexión persistente',
    },
    counts: {
      read: 'Vínculos leídos: {{value}}',
      lost: 'Vínculos perdidos: {{value}}, ya no se siguen',
      templates: 'Plantillas: {{value}}',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: 'Chat',
    issues: 'Incidencias',
    pullRequests: 'Pull requests',
    code: 'Código',
    notifications: 'Notificaciones',
  },
  capabilities: {
    title: 'Funciones',
    ok: 'Permisos correctos',
    missing: 'Faltan permisos: {{permissions}}',
    missingUnnamed: 'A las credenciales les falta un permiso necesario.',
    unverified: 'No se pudo verificar',
    none: 'No hay nada activado.',
    missingTag: 'Faltan permisos',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}}: {{account}}',
    connection: 'Conexión',
    failures: 'Fallos seguidos',
    tabFailures_one: '{{count}} fallido',
    tabFailures_other: '{{count}} fallidos',
    pausedUntil: 'En pausa hasta',
    runs: 'Ejecuciones',
    notFound: 'Esta conexión ya no existe.',
    unknownIntegration: 'No hay ningún plugin activado para esta plataforma.',
  },
  copyField: {
    copy: 'Copiar',
    copied: 'Copiado.',
    open: 'Abrir',
  },
  webhook: {
    title: 'Webhook',
    addressLater: 'La dirección aparece al guardar la conexión.',
    description:
      'La dirección a la que la plataforma envía sus eventos. Cada evento firmado se guarda y se procesa unos segundos después, con reintentos.',
    loadFailed: 'No se pudo cargar el webhook.',
    address: 'Dirección del webhook',
    lastReceivedAt: 'Última recepción',
    never: 'Nunca',
    pending: 'En espera',
    failed: 'Fallidos',
    lastError: 'Último fallo',
  },
  delete: {
    title: '¿Desconectar {{name}}?',
    description:
      'Se eliminan las credenciales guardadas, las ejecuciones y la bandeja de webhooks, y la plataforma vuelve a mostrarse sin conectar. No se puede deshacer.',
    done: 'Desconectado.',
    failed: 'No se pudo desconectar.',
  },
};

export default esES;
