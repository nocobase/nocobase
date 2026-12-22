import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: 'Limpiar archivos de habilidades',
      description:
        'Eliminar archivos sin referencias tras el período de gracia.',
    },
    runs: {
      title: 'Limpiar datos de ejecución',
      description:
        'Eliminar datos de proceso caducados de ejecuciones de agentes finalizadas.',
    },
    archived: {
      title: 'Eliminar conversaciones archivadas',
      description:
        'Eliminar conversaciones archivadas al vencer el plazo de conservación.',
    },
  },
  access: {
    section: 'IA',
    businessSection: 'IA',
    businesses: {
      agents: {
        title: 'Agentes y habilidades',
        description: 'Los agentes del equipo y las habilidades que utilizan.',
        actions: {
          edit: {
            title: 'Cambiar agentes y habilidades',
            description:
              'Cambiar la configuración, habilidades y variables de un Agent, archivarlo, restaurarlo y eliminarlo, y editar habilidades. Un Agent no tiene ninguna capacidad más allá de la del editor.',
            related:
              'Cambiar agentes y habilidades (agentes propios y habilidades creadas por ellos)',
            relatedLabel: 'Agentes que poseo y habilidades que creé',
            relatedHint:
              'Agentes de los que soy propietario y habilidades que creé',
            all: 'Cambiar agentes y habilidades (todos)',
          },
        },
      },
      cli: {
        title: 'CLI de la aplicación',
        description:
          'Instalar y usar la CLI de la aplicación desde agentes de programación externos.',
        actions: {
          use: {
            title: 'Usar en agentes externos',
            description:
              'Descargar la CLI de la aplicación e iniciar sesión desde agentes de programación externos.',
            all: 'Usar la CLI de la aplicación',
          },
        },
      },
      mcpClient: {
        title: 'Clientes MCP',
        description: 'Conecta clientes de IA externos con una clave de API.',
        actions: {
          use: {
            title: 'Usar MCP',
            description:
              'Conectar clientes de IA externos a la aplicación mediante el acceso MCP, con los límites de los permisos del usuario.',
            all: 'Usar MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agentes',
        runners: 'Entornos de ejecución',
        prices: 'Uso',
        services: 'Servicios de modelos',
        skills: 'Habilidades',
        mcp: 'Acceso MCP',
      },
    },
    mcpSettings: {
      read: 'Ver configuración',
      manage: 'Administrar configuración',
    },
    actions: { read: 'Ver', manage: 'Administrar' },
    humanOnly: {
      servicesManage:
        'Gestionar los servicios de modelos escribe claves de proveedores; solo una persona puede hacerlo.',
      cliUse:
        'Instalar la CLI de la aplicación requiere una persona con sesión iniciada; las claves API no pueden emitir tokens de descarga.',
      mcpManage:
        'Cambiar lo que expone el servidor MCP requiere una persona con sesión iniciada; las claves de API no pueden hacerlo.',
    },
    keyScopes: {
      agents: {
        title: 'Agentes',
        description:
          'Ver agentes, habilidades y ejecuciones; cambiar agentes y habilidades, cancelar y reintentar ejecuciones.',
      },
      runners: {
        title: 'Entornos de ejecución',
        description:
          'Ver entornos de ejecución y tokens de registro; gestionar entornos de ejecución.',
      },
      prices: {
        title: 'Uso',
        description:
          'Consultar el uso de todas las ejecuciones, y consultar o cambiar los precios de los modelos con los que se estiman los costes.',
      },
      services: {
        title: 'Servicios de modelos',
        description:
          'Ver los servicios de modelos y los modelos que ofrecen, nunca sus claves.',
      },
    },
  },
  runnerConversation: {
    title: 'Conversación: {{title}}',
    other: 'Conversación de otra persona',
    untitled: 'Nueva conversación',
  },
};

export default esES;
