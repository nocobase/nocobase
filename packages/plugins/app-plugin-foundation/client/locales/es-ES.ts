import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'Plugins',
    pluginsDescription:
      'Los plugins que usa esta aplicación, sus versiones y cómo habilitar los demás.',
  },
  access: {
    section: 'Sistema',
    settings: { plugins: 'Plugins' },
    actions: { read: 'Ver' },
  },
  page: {
    title: 'Plugins',
    description:
      'Los plugins que usa esta aplicación. Habilitar o deshabilitar uno cambia el código de la aplicación y surte efecto tras reiniciarla, por eso esta página muestra los comandos que hay que ejecutar en lugar de interruptores.',
    deployed:
      'Para habilitar un plugin, regístralo en el proyecto de origen y vuelve a desplegar la aplicación.',
    attention_one: '{{count}} plugin requiere atención y aparece primero.',
    attention_other: '{{count}} plugins requieren atención y aparecen primero.',
    attention_many: '{{count}} plugins requieren atención y aparecen primero.',
    search: 'Buscar por nombre o paquete',
    refresh: 'Actualizar',
    refreshing: 'Actualizando…',
    empty: 'Ningún plugin coincide.',
  },
  filters: {
    label: 'Mostrar',
    all: 'Todos {{count}}',
    enabled: 'Habilitados {{count}}',
    disabled: 'No habilitados {{count}}',
    attention: 'Requieren atención {{count}}',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Versión',
    status: 'Estado',
    actions: 'Acciones',
  },
  groups: {
    enabled: 'Habilitados {{count}}',
    disabled: 'No habilitados {{count}}',
  },
  status: {
    enabled: 'Habilitado',
    skillsOnly: 'Habilitado · Solo Skills',
    enabledAttention: 'Habilitado · Requiere atención',
    disabled: 'No habilitado',
    preinstalled: 'No habilitado · Preinstalado',
    disabledAttention: 'No habilitado · Requiere atención',
    unknown: 'No se puede saber · Recompilar',
    loading: 'Cargando',
    refreshing: 'Actualizando',
  },
  edition: {
    pro: 'Profesional',
    enterprise: 'Empresarial',
  },
  policy: {
    deprecated: 'Obsoleto',
  },
  reasons: {
    partialData:
      'Solo está habilitado en parte: sus datos y su API no están registrados, así que no se carga nada de lo que ofrece. Ejecuta el comando de reparación para corregirlo.',
    partialPages:
      'Solo está habilitado en parte: sus páginas no están registradas, así que no aparecen. Ejecuta el comando de reparación para corregirlo.',
    partialCli:
      'Solo está habilitado en parte: faltan sus comandos de pnpm nocobase. Ejecuta el comando de reparación para corregirlo.',
    devDependency:
      'Está habilitado, pero no se incluye al desplegar la aplicación, así que faltará en la aplicación en producción. Ejecuta el comando de reparación para corregirlo.',
    notDeclared:
      'Está habilitado, pero el package.json de la aplicación no lo declara. Ejecuta el comando de reparación para volver a declararlo.',
    missingRequires_one:
      '«{{title}}» necesita {{names}}, que no está habilitado.',
    missingRequires_other:
      '«{{title}}» necesita {{names}}, que no están habilitados.',
    missingRequires_many:
      '«{{title}}» necesita {{names}}, que no están habilitados.',
    other:
      'No está configurado por completo en esta aplicación. Ejecuta de nuevo el comando de habilitación para corregirlo.',
    requiresFirst_one:
      'Habilita antes: {{names}} (el comando de habilitación lo incluye)',
    requiresFirst_other:
      'Habilita antes: {{names}} (el comando de habilitación los incluye)',
    requiresFirst_many:
      'Habilita antes: {{names}} (el comando de habilitación los incluye)',
    unknown:
      'Esta aplicación se compiló antes de que la compilación registrara qué plugins de línea de comandos registra, así que aquí no se puede saber si este está habilitado. Ejecuta pnpm build de nuevo y vuelve a desplegar para verlo.',
  },
  actions: {
    commands: 'Comandos',
    commandsFor: 'Comandos de {{title}}',
    enable: 'Cómo habilitar',
    enableFor: 'Cómo habilitar {{title}}',
    close: 'Cerrar',
  },
  commands: {
    referencesUnknown:
      'Esta implementación se compiló antes de registrar qué plugins importa el código de la propia aplicación, así que aquí no se puede comprobar. Si plugin unregister se niega en el proyecto de código fuente, indica qué archivos cambiar primero.',
    title: 'Comandos de {{title}}',
    description:
      'Ejecuta cada comando por separado en el directorio del código de la aplicación y luego reiníciala; para la aplicación en producción, vuelve a compilar y desplegar.',
    fixTitle: 'Reparar',
    fix: 'Lo vuelve a registrar en todos los lugares donde corresponde y corrige lo que requiere atención.',
    updateTitle: 'Actualizar',
    update: 'Lo actualiza a la versión más reciente.',
    disableTitle: 'Deshabilitar',
    unregister:
      'Lo deshabilita y lo conserva como dependencia de desarrollo; sus datos se conservan.',
    noDependents:
      'Ningún plugin habilitado depende de él, así que puede deshabilitarse por sí solo.',
    blockedByDependents_one:
      'No se puede deshabilitar por sí solo: {{names}} depende de él. Deshabilítalos en este orden: {{order}}.',
    blockedByDependents_other:
      'No se puede deshabilitar por sí solo: {{names}} dependen de él. Deshabilítalos en este orden: {{order}}.',
    blockedByDependents_many:
      'No se puede deshabilitar por sí solo: {{names}} dependen de él. Deshabilítalos en este orden: {{order}}.',
    blockedByCode_one:
      'Todavía no se puede deshabilitar: el propio código de la aplicación lo importa en {{files}}. Elimina primero esa importación.',
    blockedByCode_other:
      'Todavía no se puede deshabilitar: el propio código de la aplicación lo importa en {{files}}. Elimina primero esas importaciones.',
    blockedByCode_many:
      'Todavía no se puede deshabilitar: el propio código de la aplicación lo importa en {{files}}. Elimina primero esas importaciones.',
    restoreDependency:
      'Falta su declaración en el package.json de la aplicación. Ejecuta el comando de reparación o vuelve a añadir {{packageName}} a dependencies antes de deshabilitarlo.',
    optionalDependents_one:
      '{{names}} lo usa de forma opcional. Sigue funcionando sin él, pero pierde las funciones que lo necesitan.',
    optionalDependents_other:
      '{{names}} lo usan de forma opcional. Siguen funcionando sin él, pero pierden las funciones que lo necesitan.',
    optionalDependents_many:
      '{{names}} lo usan de forma opcional. Siguen funcionando sin él, pero pierden las funciones que lo necesitan.',
  },
  enable: {
    title: 'Habilitar {{title}}',
    description: 'Ejecútalo en el directorio del código de la aplicación:',
    requires_one:
      '{{title}} necesita {{names}}, que tampoco está habilitado todavía; el comando lo habilita primero.',
    requires_other:
      '{{title}} necesita {{names}}, que tampoco están habilitados todavía; el comando los habilita primero.',
    requires_many:
      '{{title}} necesita {{names}}, que tampoco están habilitados todavía; el comando los habilita primero.',
    optional_one:
      '{{names}} es opcional: {{title}} funciona sin él y lo usa para más funciones una vez habilitado. El comando no lo incluye.',
    optional_other:
      '{{names}} son opcionales: {{title}} funciona sin ellos y los usa para más funciones una vez habilitados. El comando no los incluye.',
    optional_many:
      '{{names}} son opcionales: {{title}} funciona sin ellos y los usa para más funciones una vez habilitados. El comando no los incluye.',
    development:
      'Desarrollo local: reinicia pnpm dev después de ejecutarlo y recarga esta página para verlo habilitado.',
    live: 'Aplicación en producción: confirma el cambio, ejecuta pnpm build --tar y actualiza con el instalador.',
    data: 'Su primer arranque crea sus tablas. Si después lo deshabilitas con plugin unregister, sus datos se conservan.',
  },
  dialog: {
    copy: 'Copiar',
    copied: 'Copiado',
    copyLine: 'Copiar {{line}}',
    copiedLine: 'Se copió {{line}}',
    copyFailed: 'No se pudo copiar; selecciona el comando y cópialo.',
    close: 'Entendido',
  },
  listFeedback: {
    clear: 'Borrar filtros',
    loading: 'Cargando plugins',
    refreshFailed:
      'No se pudo actualizar; se muestran los plugins cargados antes',
    retry: 'Reintentar',
    retrying: 'Reintentando…',
    signIn: 'Iniciar sesión',
    empty: 'No hay plugins',
    noResults: 'Ningún plugin coincide',
    forbidden: 'No tienes permiso para ver los plugins',
    unauthenticated: 'Tu sesión ha caducado; vuelve a iniciar sesión',
    failed: 'No se pudieron cargar los plugins',
  },
  pendingFeedback: {
    longWait: 'Esto está tardando más de lo habitual. Puedes seguir esperando.',
    working: 'Procesando…',
  },
};

export default esES;
