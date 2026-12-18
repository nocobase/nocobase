import type { AccessLocale } from './access.en-US.js';

const accessZhCN: AccessLocale = {
  access: {
    section: 'AI',
    businessSection: 'AI',
    businesses: {
      agents: {
        title: 'Agent 和技能',
        description: 'Agents 以及它们使用的技能。',
        actions: {
          edit: {
            title: '管理 Agent 和技能',
            description:
              '修改 Agent 的设置、技能和环境变量，归档、恢复和删除 Agent，编辑技能。授予 Agent 的能力不能超出自己的权限',
            related: '管理 Agent 和技能（自己负责的 Agent 和自己创建的技能）',
            relatedLabel: '我负责的 Agent 和我创建的技能',
            relatedHint: '我是负责人的 Agent，以及我创建的技能',
            all: '管理 Agent 和技能（全部）',
          },
        },
      },
      cli: {
        title: '应用 CLI',
        description: '通过当前应用 CLI 连接和使用外部 Coding Agent。',
        actions: {
          use: {
            title: '在外部 Agent 中使用',
            description: '下载当前应用 CLI 并在外部 Coding Agent 中登录使用。',
            all: '使用应用 CLI',
          },
        },
      },
      mcpClient: {
        title: 'MCP 客户端',
        description: '使用 API 密钥接入外部 AI 客户端。',
        actions: {
          use: {
            title: '使用 MCP',
            description:
              '通过 MCP 访问将外部 AI 客户端接入当前应用，可用范围不超过调用者本人的权限。',
            all: '使用 MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agent',
        services: '模型服务',
        runners: '运行环境',
        skills: '技能',
        prices: '用量',
        mcp: 'MCP 访问',
      },
    },
    mcpSettings: { read: '查看配置', manage: '管理配置' },
    actions: { read: '查看', manage: '管理' },
    humanOnly: {
      servicesManage: '管理模型服务会写入服务商密钥，只能由人操作。',
      cliUse: '安装应用 CLI 需要登录用户本人操作，API 密钥无法签发下载凭证。',
      mcpManage:
        '修改 MCP 访问的开放范围需要登录用户本人操作，API 密钥无法执行。',
    },
    keyScopes: {
      agents: {
        title: 'Agent',
        description:
          '查看 Agent、技能和运行；管理 Agent 和技能，取消和重试运行。',
      },
      runners: {
        title: '运行环境',
        description: '查看运行环境和注册令牌；管理运行环境。',
      },
      prices: {
        title: '用量',
        description: '查看所有运行的用量和用于估算成本的模型价格；修改价格。',
      },
      services: {
        title: '模型服务',
        description: '查看模型服务及其提供的模型，不含密钥。',
      },
    },
  },
};

export default accessZhCN;
