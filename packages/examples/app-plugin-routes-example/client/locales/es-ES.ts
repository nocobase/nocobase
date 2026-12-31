import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  providerDescription:
    'Esta página utiliza un proveedor aportado por el mismo complemento del cliente.',
  loadError: 'No se puede cargar la ruta del servidor.',
  clientExample: 'Ejemplo de ruta del cliente',
  title: 'Ejemplo de rutas',
  pageDescription:
    'Se cargó de forma diferida y lee una respuesta de la ruta del servidor del mismo complemento.',
  loading: 'Cargando datos del servidor…',
  retry: 'Reintentar la solicitud',
  plugin: 'Complemento',
  scope: 'Ámbito',
  message: 'Mensaje',
  settingsTitle: 'Ajustes del ejemplo de rutas',
  settingsDescription:
    'Declarado por el plugin de ejemplo de rutas con defineSystemSettingsRoutes().',
  settingsBody:
    'Esta página de ajustes procede de un plugin. Se declara con defineSystemSettingsRoutes(), se une a la categoría Sistema y se monta bajo /settings.',
  workspaceTitle: 'Mesa de solicitudes',
  workspaceSections: 'Secciones de la mesa de solicitudes',
  workspaceGroup: 'Solicitudes',
  workspaceInbox: 'Bandeja de entrada',
  workspaceMine: 'Mías',
  workspaceDone: 'Completadas',
  workspaceListDescription:
    'Solicitudes de ejemplo de esta bandeja. Abre una y la bandeja seguirá seleccionada en la barra lateral.',
  workspaceRequest: 'Solicitud n.º {{id}}',
  workspaceRequestTitle: 'Solicitud',
  workspaceRequestDescription:
    'Esta página de detalle no tiene entrada de menú propia; mantiene seleccionada la bandeja desde la que se abrió.',
  workspaceRequestMissing: 'Esta solicitud no existe.',
  workspaceNew: 'Nueva solicitud',
  workspaceNewDescription:
    'La acción principal de la barra lateral de la mesa de solicitudes abre esta página.',
  libraryTitle: 'Biblioteca de documentos',
  libraryNavigation: 'Carpetas y etiquetas de la biblioteca',
  libraryFolders: 'Carpetas',
  libraryLabels: 'Etiquetas',
  libraryFolderProjects: 'Proyectos',
  libraryFolderWebsite: 'Sitio web',
  libraryFolderMobile: 'Aplicación móvil',
  libraryFolderContracts: 'Contratos',
  libraryFolderArchive: 'Archivo',
  libraryLabelUrgent: 'Urgente',
  libraryLabelReview: 'En revisión',
  libraryLabelFinance: 'Finanzas',
  libraryFolder: 'Carpeta',
  libraryLabel: 'Etiqueta',
  libraryDescription:
    'Documentos de ejemplo. Las carpetas y etiquetas de la barra lateral provienen de los datos de la biblioteca, no de las rutas.',
  libraryDocument: 'Documento #{{id}}',
  libraryEmpty: 'Todavía no hay documentos aquí.',
  libraryMissing: 'Esta carpeta o etiqueta no existe.',
  libraryNew: 'Nuevo documento',
  libraryNewDescription:
    'La acción principal de la barra lateral de la biblioteca de documentos abre esta página.',
};

export default esES;
