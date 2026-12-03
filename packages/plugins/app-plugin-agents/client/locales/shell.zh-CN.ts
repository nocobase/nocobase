import type shellEnUS from './shell.en-US.js';

const shellZhCN: typeof shellEnUS = {
  agents: {
    filters: { disabled: '已停用', enabledOnly: '已启用' },
    columns: { chatRoles: '谁可以对话' },
    chatRoles: {
      label: '谁可以对话',
      everyone: '所有成员',
      roles: '指定角色',
      placeholder: '选择角色',
      hint: '不在这些角色里的成员在会话面板里看不到这个 Agent，也不能和它开始会话。管理 Agent 的权限不改变谁可以对话，只有 root 能和所有 Agent 对话。',
      required: '至少选择一个角色。',
    },
    detail: {
      view: '查看',
      viewFor: '查看 {{name}}',
      readOnly: '你可以查看这个 Agent，只有能管理 Agent 的人可以修改。',
      tabs: {
        settings: '设置',
        actions: '业务操作',
        skills: '默认技能',
        runs: '运行记录',
      },
      actionsHint:
        '所有 Agent 的业务操作都相同，由应用的插件声明。Agent 只在唤起它的人也有权限时执行：要让某人能通过 Agent 做某事，在这里给他的角色授权：',
      actionsRoles: '角色与权限',
      actionsHumanOnly: '只能由人做',
      actionsNone: '这个 Agent 没有业务操作。',
      reachTitle: '按人预览',
      reachPick: '选择一个人',
      reachHint: '选一个人，看他唤起这个 Agent 时能做其中哪些操作。',
      reachUnavailable: '暂时无法预览。',
      reachAll: '{{name}} 唤起这个 Agent 时，这些操作都能做。',
      reachNone: '{{name}} 的角色没有这些权限，这个 Agent 不能替他做任何事。',
      reachSome: '划掉的是 {{name}} 的角色没有的权限，可以去这里授权：',
      skillsHint:
        '每个 Agent 的每次运行都会带上的团队默认技能，在「技能」页修改。',
      skillsNone: '还没有团队默认技能。',
      skillsUnavailable: '需要查看技能的权限才能看到。',
    },
    kinds: {
      all: '全部',
      chat: 'Chat Agent',
      coding: 'Coding Agent',
      filterLabel: '按类型筛选',
      badgeChat: 'Chat',
      badgeCoding: 'Coding',
      chatHint:
        '使用应用已配置的模型服务，可回答问题、查询数据，并按权限执行业务操作，例如配置审批草稿。',
      codingHint:
        '使用已连接运行环境中的 Codex、Claude Code 等工具，可在项目目录里读写文件、执行命令和运行测试。',
    },
    search: '搜索 Agent',
    pageDescription:
      'Chat Agent 通过模型服务商的 API Key 接入，可回答问题、查询数据，并按权限执行业务操作；Coding Agent 接入运行环境上的编码工具，可在项目目录里读写文件、执行命令和运行测试。',
    goodAtHint: '写清适合做什么、不适合做什么，选择 Agent 时会参考这段话。',
    source: {
      label: '来源',
      gone: '模型服务已删除',
      serviceUnavailable: '{{service}} · 不可用',
      modelUnavailable: '{{service}} · 模型不可用',
      coding: '{{tool}} · {{where}}',
      service: '服务商',
      tool: '编码工具',
      keySet: 'API Key 已设置',
      keyMissing: '未设置 API Key',
      test: '测试连接',
      testOk: '连接正常',
      testFailed: '连接失败：{{message}}',
      runners: '运行环境',
      chatSubtitle: '通过 {{service}} API 接入，不需要运行环境',
      codingSubtitle: '由运行环境上的 {{tool}} 提供',
    },
    effortModelDefault: '模型默认',
    settings: {
      name: '名称',
      capabilities: '能力',
      webSearch: '联网搜索',
      webSearchHint: '回答时可以搜索网页',
      webSearchUnsupported: '这个模型不支持联网搜索',
      sandbox: '沙箱',
      sandboxHint: '始终开启：在隔离环境里运行脚本、处理文件，可使用默认技能。',
      permission: '权限',
      permissions: {
        plan: '只读规划',
        acceptEdits: '可改代码',
        bypass: '不受限',
      },
      permissionHints: {
        plan: '「只读规划」：只读代码、做规划，不改文件。',
        acceptEdits:
          '「可改代码」：能改工作目录里的文件，命令按运行环境的本机策略放行。',
        bypass: '「不受限」：在运行环境本机策略之内，执行命令不再询问。',
      },
      actionsNote: '业务操作以对话人在',
      rolesLink: '「角色与权限」',
      skillsNote: '里的权限为准；技能使用全局',
      skillsLink: '「默认技能」',
      delete: '删除',
      deleteTitle: '删除 {{name}}？',
      deleteDescription:
        '删除后不能再选它；它的会话仍可查看，但不能继续。之后可以重新添加。',
      deleted: '已删除 {{name}}',
    },
    teamDefault: {
      label: '团队默认 Agent',
      none: '不设置',
      hint: '成员没有选择自己的默认 Agent 时，新会话交给它。只有已启用、所有成员都能对话的 Agent 可以作为团队默认。',
      saved: '已保存团队默认 Agent',
    },
  },
  usage: { tabs: { usage: '用量', prices: '价格' } },
  me: {
    navigation: 'Agent',
    title: 'Agent',
    description:
      '你自己的 Agent 设置：新会话交给谁、你添加的运行环境，以及你的运行用量。',
    defaultAgent: { title: '我的默认 Agent' },
    effort: {
      title: '思考程度',
      description:
        '你发起的会话里 Agent 的思考程度，会话里另选的除外。编码工具不支持该程度的 Agent 使用它自己的默认值。',
      label: '我的思考程度',
      default: '各 Agent 的默认',
      saved: '已保存思考程度',
    },
    runtimes: {
      title: '我添加的运行环境',
      description:
        '个人运行环境只运行你自己的工作。可在系统设置的「运行环境」页添加，或请管理员添加。',
      none: '你还没有添加运行环境。',
      loadFailed: '无法加载你的运行环境',
      status: { online: '在线', offline: '离线', revoked: '已撤销' },
    },
    usage: {
      title: '我的用量',
      description: '你的运行在最近 30 天的用量。',
      runs: '运行次数',
      tokens: 'Token',
      cost: '估算费用',
      loadFailed: '无法加载你的用量',
    },
  },
};

export default shellZhCN;
