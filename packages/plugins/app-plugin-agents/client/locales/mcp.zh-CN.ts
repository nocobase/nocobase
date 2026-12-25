import type mcpEnUS from './mcp.en-US.js';

/** 系统设置 › AI › MCP 与账号菜单「在 MCP 客户端中使用」弹窗。 */
const mcpZhCN: typeof mcpEnUS = {
  mcp: {
    title: 'MCP 访问',
    menu: 'MCP',
    description:
      '将当前应用的业务接口以标准 MCP 协议安全开放给外部 AI 客户端，统一受账号认证、角色权限与行级规则约束。',
    status: { enabled: '已启用', disabled: '未启用', readOnly: '仅只读模式' },
    readOnlyAccess:
      '你有「查看配置」权限。如需修改 MCP 配置，请申请「管理配置」权限。',
    storeDisabled: '配置存储未开启，这些设置来自部署配置，无法在此修改。',
    loadFailed: '无法加载 MCP 访问设置',
    enable: {
      title: '启用 MCP 访问',
      description:
        '关闭时 {{path}} 端点不对外提供服务（返回 404）；你可以先在下方勾选好开放模块后再开启。',
    },
    readOnly: {
      title: '仅允许只读操作',
      description: '开启后，MCP 客户端只能读取数据，无法写入或变更状态。',
    },
    endpoint: {
      title: 'MCP 端点地址',
      description:
        '使用 API 密钥连接。成员和受限密钥都需要「业务操作」中的「使用 MCP」。',
      copy: '复制端点地址',
      copied: '已复制 MCP 端点地址',
      guide: '接入指引',
    },
    metaTools: '内置元工具：',
    excludedNote:
      '禁止命令行调用的操作不会通过 MCP 开放；高危操作仅在密钥中逐项勾选后可用。',
    modules: {
      title: '模块开放范围',
      description:
        '按模块设置开放范围。调用者和 API 密钥均有权限的操作才可用。',
      open: '已开放 {{open}} / {{total}} 个模块',
      readOnlyBanner:
        '当前已开启「仅允许只读操作」，下方每个模块的可用动作数已自动过滤掉写操作。',
      search: '搜索模块名称或标识…',
      clearSearch: '清空搜索',
      business: '业务模块',
      system: '系统与管理模块',
      groupOpen: '已开放 {{open}} / {{total}}',
      blocked: '已屏蔽',
      actionCount: '{{count}} 个可用动作',
      viewActions: '查看动作',
      hideActions: '收起动作',
      noMatch: '未找到匹配的模块',
      empty: '暂无提供动作的模块',
      emptyHint: '安装的插件提供动作后，对应模块会显示在这里。',
      read: '读取',
      write: '写入',
    },
    securityHint:
      '安全提示：若需针对某外部客户端做更细粒度的动作限制（如仅允许查看工单、不允许修改），请在「API 密钥」中签发最小权限 Scoped API Key。',
    unsaved: {
      badge: '未保存',
      message: 'MCP 访问配置有未保存的更改',
      reset: '重置',
      save: '保存配置',
      saved: '配置已保存并即时生效',
      conflict: '其他人刚修改了配置，已显示最新设置，请重新修改。',
    },
    dialog: {
      menuLabel: '在 MCP 客户端中使用',
      title: '在 MCP 客户端中使用 {{appName}}',
      description:
        '使用你的账号 API Key 将当前应用接入外部 AI 客户端，可访问范围受本人角色权限与密钥作用域约束。',
      disabledTitle: 'MCP 访问尚未启用',
      disabledDescription:
        '当前应用还未开启 MCP 访问，开启后外部客户端即可通过标准 Streamable HTTP 端点接入。',
      later: '稍后再说',
      enableNow: '立即开启 MCP 访问',
      enabled: '已启用 MCP 访问',
      step1: 'MCP 端点地址',
      readOnlyBadge: '仅允许只读调用',
      step2: '准备 API Key',
      step2Hint: '创建受限 API 密钥，勾选「使用 MCP」和客户端所需的操作即可。',
      manageKeys: '去管理 API 密钥',
      step3: '客户端配置示例',
      copySnippet: '复制配置',
      snippetCopied: '已复制客户端配置片段',
      copyPrompt: '复制提示词',
      promptCopied: '已复制提示词',
      tools: '连接后可用工具：',
      tabs: {
        claudeCode: 'Claude Code',
        cursor: 'Cursor',
        codex: 'Codex',
        opencode: 'OpenCode',
        prompt: '通用提示词',
      },
      snippets: {
        claudeCodeCli: '# 方式一：命令行直接添加（推荐）',
        claudeCodeFile: '# 方式二：写入项目 .mcp.json',
        cursor:
          '// 写入 .cursor/mcp.json（项目级）或 ~/.cursor/mcp.json（全局）',
        keyEnv: '# 把 API Key 放在环境变量 {{env}} 中',
        codexCli: '# 方式一：命令行直接添加',
        codexFile: '# 方式二：写入 ~/.codex/config.toml',
        opencodeFile:
          '# 写入 opencode.json（项目级）或 ~/.config/opencode/opencode.json（全局）',
        prompt:
          '请把这个 NocoBase 应用作为 MCP Server 添加到你的用户级（个人）配置中，以便使用它的工具：\n\n- 名称：{{name}}\n- 传输方式：Streamable HTTP（远程、无状态，不使用 OAuth）\n- 地址：{{url}}\n- 认证：每个请求都带上请求头 "Authorization: Bearer {{key}}"\n\n步骤：\n1. 按你自己的文档添加远程 MCP Server，把上面的配置写入你的用户级配置文件，不要写进共享项目或代码仓库里的文件。{{key}} 原样保留。\n2. 告诉我你修改的配置文件的完整路径、放请求头的字段，以及需要我在那里把 {{key}} 替换成自己的 API Key。\n3. 不要在聊天中向我索要 API Key，也不要显示或复述它。\n4. 等我告诉你已经填好后，如果客户端需要就重新加载配置，再连接并列出它的工具确认可用：应能看到 list_modules、list_actions 和 invoke_action。',
      },
    },
  },
};

export default mcpZhCN;
