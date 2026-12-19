import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ruRU: LocaleResource<typeof enUS> = {
  access: {
    section: 'Управление Agent',
    businessSection: 'Управление Agent',
    businesses: {
      agents: {
        title: 'Agent и навыки',
        description: 'Agent и навыки, которые они используют.',
        actions: {
          edit: {
            title: 'Управлять Agent и навыками',
            description:
              'Изменять настройки, навыки и переменные Agent, архивировать, восстанавливать и удалять его, редактировать навыки. Agent не получает возможностей сверх прав редактора',
            related:
              'Управлять Agent и навыками (своими Agent и созданными навыками)',
            relatedLabel: 'Мои Agent и созданные мной навыки',
            relatedHint:
              'Agent, владельцем которых я являюсь, и навыки, которые я создал',
            all: 'Управлять Agent и навыками (всеми)',
          },
        },
      },
      cli: {
        title: 'CLI приложения',
        description:
          'Установка и использование CLI приложения во внешних coding-агентах.',
        actions: {
          use: {
            title: 'Использовать во внешних агентах',
            description:
              'Скачать CLI приложения и войти из внешних coding-агентов.',
            all: 'Использовать CLI приложения',
          },
        },
      },
      mcpClient: {
        title: 'Клиенты MCP',
        description: 'Подключайте внешние ИИ-клиенты с помощью ключа API.',
        actions: {
          use: {
            title: 'Использовать MCP',
            description:
              'Подключать внешние ИИ-клиенты к приложению через его MCP-сервер в пределах прав вызывающего.',
            all: 'Использовать MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agent',
        runners: 'Среды выполнения',
        prices: 'Цены моделей',
        services: 'Сервисы моделей',
        skills: 'Навыки',
        mcp: 'MCP-сервер',
      },
    },
    mcpSettings: {
      read: 'Просмотр настроек',
      manage: 'Управление настройками',
    },
    actions: {
      read: 'Просмотр',
      manage: 'Управление',
    },
    humanOnly: {
      servicesManage:
        'Управление сервисами моделей записывает ключи поставщиков; это может сделать только человек.',
      cliUse:
        'Для установки CLI приложения требуется вошедший пользователь; API-ключи не могут выдавать токены загрузки.',
      mcpManage:
        'Изменять то, что открывает MCP-сервер, может только вошедший пользователь; API-ключи этого не могут.',
    },
    keyScopes: {
      agents: {
        title: 'Agent',
        description:
          'Просмотр Agent, навыков и запусков; изменение Agent и навыков, отмена и повтор запусков.',
      },
      runners: {
        title: 'Среды выполнения',
        description:
          'Просмотр сред выполнения и токенов регистрации; управление средами выполнения.',
      },
      prices: {
        title: 'Цены моделей',
        description:
          'Просмотр цен моделей, по которым оцениваются затраты; их изменение.',
      },
      services: {
        title: 'Сервисы моделей',
        description:
          'Просмотр сервисов моделей и предлагаемых ими моделей, без их ключей.',
      },
    },
  },
  runnerConversation: {
    title: 'Разговор: {{title}}',
    other: 'Чужой разговор',
    untitled: 'Новый разговор',
  },
};

export default ruRU;
