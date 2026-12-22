import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: 'Crear un conjunto de permisos',
      assignPermissionSet: 'Asignar un conjunto de permisos',
      unassignPermissionSet: 'Quitar la asignación de un conjunto de permisos',
      updatePermissionSet: 'Editar un conjunto de permisos',
      deletePermissionSet: 'Eliminar un conjunto de permisos',
    },
  },
  sections: {
    pages: 'Acceso a páginas',
    page: 'Páginas',
    business: 'Operaciones de negocio',
    administration: 'Sistema y herramientas',
    other: 'Otros',
  },
  options: {
    roles: {
      title: 'Roles y permisos',
      view: 'Ver',
      create: 'Crear',
      edit: 'Editar',
      delete: 'Eliminar',
      assign: 'Asignar miembros',
      humanOnly:
        'Cambiar un rol cambia lo que pueden hacer sus miembros; solo una persona con sesión iniciada puede hacerlo.',
    },
    defaultAndSharing: 'Usar el alcance de datos predeterminado',
    actions: {
      assign: 'Administrar asignaciones',
      configure: 'Configurar',
      read: 'Leer',
      create: 'Crear',
      update: 'Actualizar',
      delete: 'Eliminar',
      access: 'Acceder',
    },
    settingsModules: {
      authorization: 'Autorización',
    },
    pages: {
      all: 'Todas las páginas',
      allDescription:
        'Permite acceder a todas las páginas, incluidas las que se añadan más adelante.',
    },
    settings: {
      'permission-sets': 'Conjuntos de permisos',
      'authentication-settings': 'Autenticación',
    },
    subjectTypes: {
      authenticated: 'Todos los usuarios con sesión iniciada',
      authenticatedDescription:
        'Se aplica a todos los usuarios con una sesión válida.',
      user: 'Usuarios',
    },
    recordAccessPolicies: {
      allRecords: 'Todos los registros',
      recordsIOwn: 'Registros de los que soy responsable',
      recordsICreated: 'Registros que creé',
      customFilter: 'Filtro personalizado',
      customFilterHint:
        'Selecciona registros con una condición de filtro personalizada.',
    },
  },
};

export default esES;
