import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessEsES: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      'Solo tiene efecto con Approvals Pro. Se conserva para que los roles que recibieron este permiso mientras Approvals Pro estaba instalado sigan cargándose; desactívalo si no vas a reinstalar Approvals Pro.',
    businesses: {
      flows: {
        title: 'Flujos de aprobación',
        description:
          'Definiciones de los flujos de aprobación, sus borradores, versiones y configuración.',
        actions: {
          view: {
            title: 'Ver flujos de aprobación',
          },
          manage: {
            title: 'Gestionar flujos de aprobación',
            description:
              'Crear y diseñar flujos, ejecutar pruebas e importar versiones candidatas sin código.',
          },
          code: {
            title: 'Editar código de aprobación',
            description:
              'Escribir o importar páginas personalizadas y hooks con acceso a la base de datos a nivel de sistema.',
          },
          publish: {
            title: 'Publicar flujos de aprobación',
            description:
              'Cambiar de versión, activar o desactivar flujos y permitir la edición directa de la versión activa.',
          },
          configure: {
            title: 'Configurar participantes',
          },
          delete: {
            title: 'Eliminar flujos de aprobación',
          },
        },
      },
      documents: {
        title: 'Solicitudes de aprobación',
        description:
          'Todas las solicitudes enviadas en todos los flujos y las acciones de administración sobre ellas.',
        actions: {
          view: {
            title: 'Ver todas las solicitudes',
          },
          manage: {
            title: 'Gestionar solicitudes',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: 'Traspasar tareas de aprobación' },
        },
      },
    },
  },
};

export default accessEsES;
