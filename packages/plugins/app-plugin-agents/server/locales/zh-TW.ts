import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhTW: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: '清理技能檔案',
      description: '刪除超過寬限期且未被引用的技能檔案。',
    },
    runs: {
      title: '清理執行資料',
      description: '刪除 Agent 已結束執行的過期過程資料。',
    },
    archived: {
      title: '刪除已封存對話',
      description: '刪除超過保留期的已封存對話。',
    },
  },
  access: {
    section: 'AI',
    businessSection: 'AI',
    businesses: {
      agents: {
        title: 'Agent 與技能',
        description: '團隊的 Agent 及其所使用的技能。',
        actions: {
          edit: {
            title: '改變Agents和技能',
            description:
              '更改Agent的設定、技能和變數、存檔、恢復和刪除以及編輯技能。Agent沒有被賦予編輯者自己以外的任何能力',
            related: '變更 Agent 和技能（本人擁有的 Agent 和本人建立的技能）',
            relatedLabel: '我擁有的 Agent 和我建立的技能',
            relatedHint: '我擁有的 Agent，以及我建立的技能',
            all: '變更Agents與技能（全部）',
          },
        },
      },
      cli: {
        title: '應用程式 CLI',
        description: '透過目前應用程式 CLI 連線並使用外部 Coding Agent。',
        actions: {
          use: {
            title: '在外部 Agent 中使用',
            description:
              '下載目前應用程式 CLI 並在外部 Coding Agent 中登入使用。',
            all: '使用應用程式 CLI',
          },
        },
      },
      mcpClient: {
        title: 'MCP 用戶端',
        description: '使用 API 金鑰連接外部 AI 用戶端。',
        actions: {
          use: {
            title: '使用 MCP',
            description:
              '透過 MCP 存取將外部 AI 用戶端連接至目前應用程式，可用範圍不超過呼叫者本人的權限。',
            all: '使用 MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agent',
        runners: '執行環境',
        prices: '用量',
        services: '模型服務',
        skills: '技能',
        mcp: 'MCP 存取',
      },
    },
    mcpSettings: { read: '檢視設定', manage: '管理設定' },
    actions: { read: '檢視', manage: '管理' },
    humanOnly: {
      servicesManage: '管理模型服務會寫入服務商金鑰，只能由人操作。',
      cliUse:
        '安裝應用程式 CLI 需要登入使用者本人操作，API 金鑰無法簽發下載憑證。',
      mcpManage:
        '修改 MCP 存取的開放範圍需要登入使用者本人操作，API 金鑰無法執行。',
    },
    keyScopes: {
      agents: {
        title: 'Agent',
        description:
          '檢視 Agent、技能和執行；變更 Agent 和技能，取消和重試執行。',
      },
      runners: {
        title: '執行環境',
        description: '檢視執行環境和註冊令牌；管理執行環境。',
      },
      prices: {
        title: '用量',
        description:
          '檢視所有執行的用量與用來估算費用的模型價格，並可修改價格。',
      },
      services: {
        title: '模型服務',
        description: '檢視模型服務和他們提供的模型，而不是他們的金鑰。',
      },
    },
  },
  runnerConversation: {
    title: '對話：{{title}}',
    other: '他人對話',
    untitled: '新對話',
  },
};

export default zhTW;
