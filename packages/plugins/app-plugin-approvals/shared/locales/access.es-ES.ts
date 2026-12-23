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
              'Crear y diseñar flujos de aprobación, escribir su código, ejecutar pruebas, importar versiones y elegir qué versión se usa. El titular, o un agente que actúe en su nombre, puede escribir hooks que se ejecutan dentro de la transacción de aprobación con privilegios de base de datos de nivel de sistema y pueden leer y escribir cualquier tabla excepto las propias tablas de aprobaciones. Equivale a un administrador del sistema: concédelo solo a administradores del sistema.',
          },
          configure: {
            title: 'Configurar participantes',
          },
          delete: {
            title: 'Eliminar flujos de aprobación',
            humanOnly: 'Eliminar un flujo de aprobación no se puede deshacer.',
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
            humanOnly:
              'Finalizar una solicitud y otras acciones de administración afectan al trabajo de otras personas y debe realizarlas una persona.',
          },
        },
      },
    },
  },
};

export default accessEsES;
