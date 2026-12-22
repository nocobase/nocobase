import auditLabels from '../../locales/es-ES.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import components from './components-en-US.js';
import settings from './settings-en-US.js';

const esES: LocaleResource<typeof enUS> = {
  audit: auditLabels.audit,
  // The Roles and permissions pages are not translated into this language yet and show in English.
  ...components,
  formFeedback: {
    ...components.formFeedback,
    required: 'Rellene este campo.',
    invalidValue: 'Compruebe este valor.',
  },
  settings: {
    ...settings,
    members: {
      ...settings.members,
      onlyTypes: 'Este rol solo se puede asignar a: {{types}}.',
      typeNotAllowed: 'Este rol no se puede asignar a: {{type}}.',
    },
    review: {
      ...settings.review,
      description_many: settings.review.description_other,
      highRisk_many: settings.review.highRisk_other,
    },
    permissionEditor: {
      ...settings.permissionEditor,
      confirmDisable_many: settings.permissionEditor.confirmDisable_other,
      noticeScopeReset_many: settings.permissionEditor.noticeScopeReset_other,
      noticeStaysOff_many: settings.permissionEditor.noticeStaysOff_other,
      noticeTurnOnFirst_many: settings.permissionEditor.noticeTurnOnFirst_other,
      noticeManagedRequirement_many:
        settings.permissionEditor.noticeManagedRequirement_other,
      noticeManagedDependent_many:
        settings.permissionEditor.noticeManagedDependent_other,
    },
  },
  permissionSets: {
    builtIn: {
      root: 'Administrador del sistema',
      member: 'Miembro',
    },
  },
  sections: {
    pages: 'Permisos de página',
    page: 'Páginas',
    business: 'Permisos comerciales',
    administration: 'Administración',
    other: 'Otro',
  },
  options: {
    roles: auditLabels.options.roles,
    defaultAndSharing: 'Usar alcance de datos predeterminado',
    actions: {
      assign: 'Administrar asignaciones',
      configure: 'Configurar',
      read: 'Leer',
      create: 'Crear',
      update: 'Actualizar',
      delete: 'Eliminar',
      access: 'Acceso',
    },
    settingsModules: {
      authorization: 'Autorización',
    },
    pages: {
      all: 'Todas las páginas',
      allDescription:
        'Permitir el acceso a todas las páginas, incluidas las páginas agregadas posteriormente.',
    },
    settings: {
      'permission-sets': 'Conjuntos de permisos',
      'authentication-settings': 'Inicio de sesión y autenticación',
    },
    subjectTypes: {
      authenticated: 'Todos los usuarios registrados',
      authenticatedDescription:
        'Se aplica a todos los usuarios con una sesión iniciada válida.',
      user: 'Usuarios',
    },
    recordAccessPolicies: {
      allRecords: 'Todos los registros',
      recordsIOwn: 'Registros que poseo',
      recordsICreated: 'Registros que creé',
      customFilter: 'Filtro personalizado',
      customFilterHint:
        'Seleccionar registros con una condición de filtro personalizada.',
    },
  },
};

export default esES;
