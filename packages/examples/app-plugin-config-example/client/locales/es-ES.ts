import type { ConfigExampleResource } from './en-US.js';

const esES: ConfigExampleResource = {
  navigation: {
    title: 'Ejemplo de configuración',
    description:
      'Ejemplo de configuración de servidor y cliente sin plantillas',
  },
  access: {
    resourceTitle: 'Configuración de ejemplo',
    resourceDescription:
      'Administrar límites de ejemplo, secreto del servidor y proveedores con nombre.',
    actions: {
      read: 'Leer configuración de ejemplo',
      manage: 'Administrar configuración de ejemplo',
    },
  },
  page: {
    title: 'Ejemplo de configuración',
    subtitle:
      'Muestra configuración de plugins sin plantillas, actualizaciones en vivo, secretos sellados, proveedores con nombre y hooks de cliente.',
    loading: 'Cargando configuración...',
    loadError: 'No se pudo cargar la configuración.',
    refresh: 'Actualizar',
    storeBadge: 'Almacén: {{name}}',
    storeDisabledNotice:
      'El almacén de configuración en tiempo de ejecución está deshabilitado ({{name}}). Edite config.yml o las variables de entorno.',
    tabs: {
      basic: 'Ajustes básicos',
      providers: 'Proveedores con nombre',
    },
  },
  server: {
    title: 'Configuración del servidor',
    revision: 'Rev {{rev}}',
    timeoutLabel: 'Tiempo de espera de solicitud (ms)',
    restartRequired: 'Requiere reinicio',
    enabledLabel: 'Habilitar función de ejemplo',
    publicLive: 'Público, en vivo',
    pageSizeLabel: 'Elementos por página (1 a 100)',
    apiSecretLabel: 'Secreto de API',
    serverSecret: 'Secreto del servidor',
    apiSecretRedacted: '[redacted] Ingrese un nuevo secreto para rotarlo',
    apiSecretPlaceholder: 'Ingrese el secreto de API',
    reset: 'Restablecer',
    defaultProviderLabel: 'Proveedor predeterminado',
    defaultProviderNone: 'Ninguno (en memoria)',
    save: 'Guardar configuración',
    saving: 'Guardando...',
    sourceBadge: 'Origen: {{source}}',
  },
  client: {
    title: 'Configuración del cliente',
    customFormatter: 'Formato personalizado',
    defaultFormatter: 'Formato predeterminado',
    publicSection: 'Valores públicos del servidor',
    clientSection: 'Valores de configuración del cliente',
    queryLabel: 'Consulta de vista previa',
    previewButton: 'Vista previa',
    running: 'Ejecutando...',
    minLengthError: 'Ingrese al menos {{count}} carácter(es).',
    resultSummary:
      'Proveedor: {{provider}}, coincidencias {{total}}, mostrados {{shown}}',
  },
  providers: {
    title: 'Proveedores con nombre',
    activeCount: 'Activos: {{count}}',
    empty: 'Aún no hay proveedores configurados.',
    secretBadge: 'Secreto configurado',
    delete: 'Eliminar',
    nameLabel: 'Nombre del proveedor',
    typeLabel: 'Tipo de proveedor',
    prefixLabel: 'Prefijo de clave',
    endpointLabel: 'URL del punto final',
    apiKeyLabel: 'Clave de API (opcional)',
    enabledLabel: 'Habilitado',
    saveProvider: 'Guardar proveedor',
  },
  toasts: {
    saved: 'Configuración guardada',
    savedDescription: 'Aplicado de inmediato ({{mode}}).',
    secretCleared: 'Secreto de API borrado',
    invalidPageSize:
      'Los elementos por página deben ser un entero entre 1 y 100.',
    missingProviderName: 'Ingrese primero un nombre de proveedor.',
    providerSaved: 'Proveedor "{{name}}" guardado',
    providerDeleted: 'Proveedor "{{name}}" eliminado',
    saveFailed: 'Error al guardar la configuración.',
    clearFailed: 'Error al borrar el secreto.',
    providerSaveFailed: 'Error al guardar el proveedor "{{name}}".',
    providerDeleteFailed: 'Error al eliminar el proveedor "{{name}}".',
    previewFailed: 'Error al ejecutar la vista previa.',
  },
};

export default esES;
