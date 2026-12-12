import type { IntegrationsResource } from './en-US.js';

const esES: IntegrationsResource = {
  navigation: {
    integrations: 'Integraciones',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: 'Otras',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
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
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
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
    configured: 'Configured',
    notEnabled: 'Not enabled',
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
    saved: 'Saved.',
    savedConnected: 'Guardada y conectada.',
    savedTestFailed: 'Guardada, pero la prueba de conexión falló.',
    savedCapabilitiesMissing:
      'Guardado y conectado, pero a algunas funciones les faltan permisos.',
    saveBeforeTest: 'Hay cambios sin guardar. Guárdalos para probarlos.',
    saveFailed: 'No se ha podido guardar la conexión.',
    enabledSaved: 'Activada.',
    disabledSaved: 'Desactivada.',
    enableFailed: 'No se ha podido activar.',
    disableFailed: 'No se ha podido desactivar.',
    forbidden: 'No tienes permiso para cambiar conexiones.',
    invalidSettings: 'Algunos ajustes no son válidos.',
    secretsNotConfigured:
      'El servidor no tiene claves secretas configuradas (SECRETS_KEYS), así que no se pueden guardar credenciales.',
    secretUnavailable:
      'Las credenciales guardadas no se pueden abrir con las claves configuradas. Vuelve a introducirlas.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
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
    mail: 'Mail',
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
    tabFailures_many: '{{count}} fallidos',
    pausedUntil: 'En pausa hasta',
    runs: 'Ejecuciones',
    notFound: 'Esta conexión ya no existe.',
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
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
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: '¿Desconectar {{name}}?',
    description:
      'Se eliminan las credenciales guardadas, las ejecuciones y la bandeja de webhooks, y la plataforma vuelve a mostrarse sin conectar. No se puede deshacer.',
    done: 'Desconectado.',
    failed: 'No se pudo desconectar.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    entriesCount_many: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
    connectionsCount_many: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

export default esES;
